// SPDX-License-Identifier: Apache-2.0
// Pure offline citation grounding and temporal check against a loaded release.
// Reuses findNormCitations, parseNormTitle and relationsAt without duplicating regexes.

import { relationsAt } from '../knowledge/relationsAt.js';
import { isIsoDate } from '../trust/records.js';
import {
  UNIT_LEVELS,
  findNormCitations,
  formatAddress,
  parseNormTitle,
  type FindCitationsOptions,
  type NormAddress,
} from './normParser.js';

/**
 * Conservative upper section bounds verified against the official federal statute XMLs
 * referenced by Release 0.6.0 (2026-12-02; BEEG and VwVG 2026-12-22). Indexed release norms always take precedence.
 */
export const DEFAULT_KNOWN_BOOK_MAX_SECTION: Readonly<Record<string, number>> = {
  'SGB I': 72,
  'SGB II': 86,
  'SGB III': 460,
  'SGB IV': 135,
  'SGB V': 430,
  'SGB VI': 322,
  'SGB IX': 241,
  'SGB X': 120,
  'SGB XI': 154,
  'SGB XII': 146,
  SGG: 219,
  BGB: 2385,
  EStG: 122,
  VwZG: 10,
  BEEG: 28,
  VwVG: 22,
  'Alg II-V': 10,
  GrusiGV: 10,
  AufenthG: 107,
  AsylbLG: 20,
  AsylG: 90,
};

export const CITATION_GROUND_NOTICE_DE =
  'Technischer Abgleich mit dem geladenen Release — keine Rechtsprüfung und keine fachliche Freigabe.';

export type CitationGroundStatus =
  | 'in_release'
  | 'superseded_at_date'
  | 'out_of_statutory_bounds'
  | 'external_unindexed';

export type CitationMatchGranularity =
  | 'exact'
  | 'buchstabe'
  | 'nummer'
  | 'satz'
  | 'absatz'
  | 'paragraph';

export interface ReleaseNormInput {
  readonly key: string;
  readonly fundstelle: string;
  readonly title?: string;
  readonly url?: string;
}

export interface ReleaseRelationInput {
  readonly s: string;
  readonly o: string;
  readonly applicability?: {
    readonly mode: string;
    readonly from?: string | null;
    readonly until?: string | null;
  } | null;
  readonly evidenceStatus?: string;
}

export interface CitationGroundRelease {
  readonly norms: readonly ReleaseNormInput[];
  readonly relations?: readonly ReleaseRelationInput[];
}

export interface CheckCitationsOptions extends FindCitationsOptions {
  /** Optional ISO calendar date (YYYY-MM-DD) for temporal applicability checks via relationsAt(). */
  readonly asOfDate?: string;
  /** Optional statutory max-section bounds overrides merged onto DEFAULT_KNOWN_BOOK_MAX_SECTION. */
  readonly knownBookMaxSection?: Readonly<Record<string, number>>;
}

export interface CitationApplicabilitySummary {
  readonly applies: number;
  readonly doesNotApply: number;
  readonly unknown: number;
}

export interface CheckedCitationAddress {
  readonly citationIndex: number;
  readonly start: number;
  readonly end: number;
  readonly quote: string;
  readonly following: boolean;
  readonly address: NormAddress;
  readonly formatted: string;
  readonly status: CitationGroundStatus;
  readonly matchGranularity: CitationMatchGranularity | null;
  readonly matchedNormKeys: readonly string[];
  readonly linkedRelationCount: number;
  readonly checkedEvidenceCount: number;
  readonly applicabilitySummary: CitationApplicabilitySummary | null;
}

export interface CitationGroundCheckReport {
  readonly asOfDate: string | null;
  readonly noticeDe: string;
  readonly citationCount: number;
  readonly addresses: readonly CheckedCitationAddress[];
  readonly counts: Readonly<Record<CitationGroundStatus, number>>;
}

interface IndexedNormEntry {
  readonly key: string;
  readonly address: NormAddress;
  readonly specificity: number;
  readonly deepestRank: number;
}

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const hasOwn = (obj: Readonly<Record<string, number>>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(obj, key);

function indexNorms(norms: readonly ReleaseNormInput[]): Map<string, IndexedNormEntry[]> {
  const byPara = new Map<string, IndexedNormEntry[]>();
  for (const norm of norms) {
    for (const address of parseNormTitle(norm.fundstelle)) {
      if (address.law === null) continue;
      let specificity = 0;
      let deepestRank = -1;
      for (let i = 0; i < UNIT_LEVELS.length; i++) {
        const level = UNIT_LEVELS[i];
        if (address[level] !== undefined) {
          specificity += 1;
          deepestRank = i;
        }
      }
      const bucketKey = `${address.law}\u0000${address.paragraph}`;
      let list = byPara.get(bucketKey);
      if (!list) {
        list = [];
        byPara.set(bucketKey, list);
      }
      list.push({ key: norm.key, address, specificity, deepestRank });
    }
  }
  return byPara;
}

function indexRelationsByNormKey(
  relations: readonly ReleaseRelationInput[] | undefined,
): Map<string, number[]> {
  const index = new Map<string, number[]>();
  if (!relations) return index;
  const add = (endpoint: string, relIdx: number) => {
    if (!endpoint.startsWith('norm:')) return;
    const key = endpoint.slice('norm:'.length);
    let list = index.get(key);
    if (!list) {
      list = [];
      index.set(key, list);
    }
    if (list.at(-1) !== relIdx) list.push(relIdx);
  };
  for (let i = 0; i < relations.length; i++) {
    add(relations[i].s, i);
    add(relations[i].o, i);
  }
  return index;
}

function encloses(normAddr: NormAddress, cited: NormAddress): boolean {
  if (normAddr.law !== cited.law || normAddr.paragraph !== cited.paragraph) return false;
  for (const level of UNIT_LEVELS) {
    if (normAddr[level] !== undefined && cited[level] !== normAddr[level]) return false;
  }
  return true;
}

function isExactMatch(normAddr: NormAddress, cited: NormAddress): boolean {
  return UNIT_LEVELS.every(level => normAddr[level] === cited[level]);
}

function granularityFromRank(rank: number): Exclude<CitationMatchGranularity, 'exact'> {
  if (rank < 0) return 'paragraph';
  return UNIT_LEVELS[rank];
}

function matchNorms(
  cited: NormAddress,
  normIndex: Map<string, IndexedNormEntry[]>,
): { keys: string[]; granularity: CitationMatchGranularity | null } {
  if (cited.law === null) return { keys: [], granularity: null };
  const candidates = normIndex.get(`${cited.law}\u0000${cited.paragraph}`);
  if (!candidates) return { keys: [], granularity: null };

  let bestSpecificity = -1;
  let bestExact = false;
  let winners: IndexedNormEntry[] = [];

  for (const entry of candidates) {
    if (!encloses(entry.address, cited)) continue;
    const exact = isExactMatch(entry.address, cited);
    if (
      entry.specificity > bestSpecificity ||
      (entry.specificity === bestSpecificity && exact && !bestExact)
    ) {
      bestSpecificity = entry.specificity;
      bestExact = exact;
      winners = [entry];
    } else if (entry.specificity === bestSpecificity && exact === bestExact) {
      winners.push(entry);
    }
  }

  if (winners.length === 0) return { keys: [], granularity: null };

  const keys = [...new Set(winners.map(w => w.key))].sort(compareText);
  const maxRank = winners.reduce((acc, w) => Math.max(acc, w.deepestRank), -1);
  const granularity: CitationMatchGranularity = bestExact ? 'exact' : granularityFromRank(maxRank);
  return { keys, granularity };
}

function isOutOfStatutoryBounds(
  address: NormAddress,
  bounds: Readonly<Record<string, number>>,
): boolean {
  if (address.law === null || !hasOwn(bounds, address.law)) return false;
  const match = /^(\d+)/.exec(address.paragraph);
  if (!match) return false;
  const num = Number(match[1]);
  return num <= 0 || num > bounds[address.law];
}

/**
 * Check statutory citations in plain German text against a loaded release.
 * Pure, deterministic, offline: never fetches law texts and never implies legal review.
 */
export function checkCitationsAgainstRelease(
  text: string,
  release: CitationGroundRelease,
  options: CheckCitationsOptions = {},
): CitationGroundCheckReport {
  const asOfDate = options.asOfDate;
  if (asOfDate !== undefined && !isIsoDate(asOfDate)) {
    throw new RangeError('Expected asOfDate in YYYY-MM-DD format');
  }

  const bounds: Record<string, number> = {
    ...DEFAULT_KNOWN_BOOK_MAX_SECTION,
    ...options.knownBookMaxSection,
  };
  const normIndex = indexNorms(release.norms);
  const relationsByNorm = indexRelationsByNormKey(release.relations);
  const citations = findNormCitations(
    [{ page: 1, text }],
    { maxFacts: options.maxFacts, maxQuoteChars: options.maxQuoteChars },
  );

  const counts: Record<CitationGroundStatus, number> = {
    in_release: 0,
    superseded_at_date: 0,
    out_of_statutory_bounds: 0,
    external_unindexed: 0,
  };
  const addresses: CheckedCitationAddress[] = [];

  for (let citationIndex = 0; citationIndex < citations.length; citationIndex++) {
    const citation = citations[citationIndex];
    for (const address of citation.addresses) {
      const { keys: matchedNormKeys, granularity: matchGranularity } = matchNorms(address, normIndex);

      let linkedRelationCount = 0;
      let checkedEvidenceCount = 0;
      let applicabilitySummary: CitationApplicabilitySummary | null = null;
      let status: CitationGroundStatus;

      if (matchedNormKeys.length > 0) {
        const linkedIndices = new Set<number>();
        for (const key of matchedNormKeys) {
          for (const relIdx of relationsByNorm.get(key) ?? []) linkedIndices.add(relIdx);
        }
        const linked = release.relations
          ? [...linkedIndices].sort((a, b) => a - b).map(i => release.relations![i])
          : [];
        linkedRelationCount = linked.length;
        checkedEvidenceCount = linked.filter(r => r.evidenceStatus === 'geprueft').length;

        if (asOfDate !== undefined && release.relations !== undefined) {
          let applies = 0;
          let doesNotApply = 0;
          let unknown = 0;
          for (const entry of relationsAt({ relations: linked }, asOfDate)) {
            if (entry.status === 'applies') applies += 1;
            else if (entry.status === 'does_not_apply') doesNotApply += 1;
            else unknown += 1;
          }
          applicabilitySummary = { applies, doesNotApply, unknown };
          status =
            linked.length > 0 && doesNotApply > 0 && applies === 0 && unknown === 0
              ? 'superseded_at_date'
              : 'in_release';
        } else {
          status = 'in_release';
        }
      } else {
        status = isOutOfStatutoryBounds(address, bounds)
          ? 'out_of_statutory_bounds'
          : 'external_unindexed';
      }

      counts[status] += 1;
      addresses.push({
        citationIndex,
        start: citation.start,
        end: citation.end,
        quote: citation.quote,
        following: citation.following,
        address,
        formatted: formatAddress(address),
        status,
        matchGranularity,
        matchedNormKeys,
        linkedRelationCount,
        checkedEvidenceCount,
        applicabilitySummary,
      });
    }
  }

  return {
    asOfDate: asOfDate ?? null,
    noticeDe: CITATION_GROUND_NOTICE_DE,
    citationCount: citations.length,
    addresses,
    counts,
  };
}
