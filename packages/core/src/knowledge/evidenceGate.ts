// SPDX-License-Identifier: Apache-2.0
/**
 * Fail-closed evidence diagnostics for semantic *research* concepts.
 *
 * A verified statutory source is evidence of the source's origin, NOT a legal
 * review of the concept's interpretation. This module never approves a claim,
 * decides an entitlement, or automatically changes any legal rule.
 *
 * Deliberately pure: no clock, file I/O, network, UI or personal case data.
 */
export type EvidenceStatus = 'BLOCKED' | 'REVIEW_REQUIRED';

export type EvidenceIssueCode =
  | 'NO_CLAIM_MAPPING'
  | 'MISSING_SOURCE'
  | 'SOURCE_STATUS_MISMATCH'
  | 'SOURCE_OUTSIDE_EFFECTIVE_WINDOW'
  | 'CONCEPT_OUTSIDE_EFFECTIVE_WINDOW'
  | 'NO_VERIFIED_OFFICIAL_SOURCE'
  | 'OPEN_EVIDENCE_DISPUTE'
  | 'SOURCE_FETCHED_AFTER_AS_OF'
  | 'SOURCE_RECHECK_DUE'
  | 'LEGAL_REVIEW_REQUIRED'
  | 'AMBIGUOUS_CONCEPT_RELATION'
  | 'UNRESOLVED_CONCEPT_RELATION';

export interface EvidenceSource {
  sourceId: string;
  authority: string;
  verificationStatus: 'VERIFIED_OFFICIAL' | 'NEEDS_HUMAN_REVIEW' | 'UNKNOWN';
  stableUrl?: string | null;
  contentDigest: string;
  retrievalDate: string;
  effectiveWindow: {
    effectiveFrom: string | null;
    effectiveUntil: string | null;
    isCurrentFassung: boolean;
  };
}

export interface ClaimMapping {
  conceptId: string;
  sourceId: string;
  verificationStatus: 'VERIFIED_OFFICIAL' | 'NEEDS_HUMAN_REVIEW' | 'UNKNOWN';
  evidenceNature: string;
  humanDecision: string | null;
}

export interface SemanticConceptEvidenceInput {
  id: string;
  legalReviewStatus: string;
  temporalValidity: {
    effectiveFrom: string | null;
    effectiveUntil: string | null;
  };
}

export interface SemanticReferenceHygiene {
  ambiguousRawIdMappings: readonly { referencedFrom: readonly string[]; rawId: string; reviewStatus: string; humanDecision?: string | null }[];
  unresolvedReferenceMappings: readonly { referencedFrom: readonly string[]; rawId?: string; target?: string; reviewStatus: string; humanDecision?: string | null }[];
}

/**
 * A SEM-02 record stops blocking only once a person reviewed it and wrote down the decision, the same rule the
 * impact report applies; any other status, including one without a decision, still blocks.
 */
export function isReferenceAdjudicated(record: { reviewStatus: string; humanDecision?: string | null }): boolean {
  return record.reviewStatus === 'HUMAN_REVIEWED' && !!record.humanDecision?.trim();
}

export interface EvidenceDispute {
  conceptId: string;
  sourceIds: readonly string[];
  /** Open disputes are blocking; resolved disputes are not. */
  status: 'OPEN' | 'RESOLVED';
}

export interface EvidenceIssue {
  code: EvidenceIssueCode;
  sourceId?: string;
}

export interface TraceableSource {
  sourceId: string;
  authority: string;
  stableUrl: string | null;
  contentDigest: string;
  retrievalDate: string;
}

export interface EvidenceAssessment {
  conceptId: string;
  asOf: string;
  status: EvidenceStatus;
  officialSources: TraceableSource[];
  provisionalSourceIds: string[];
  issues: EvidenceIssue[];
}

const BLOCKERS = new Set<EvidenceIssueCode>([
  'NO_CLAIM_MAPPING',
  'MISSING_SOURCE',
  'SOURCE_STATUS_MISMATCH',
  'SOURCE_OUTSIDE_EFFECTIVE_WINDOW',
  'CONCEPT_OUTSIDE_EFFECTIVE_WINDOW',
  'NO_VERIFIED_OFFICIAL_SOURCE',
  'OPEN_EVIDENCE_DISPUTE',
  'AMBIGUOUS_CONCEPT_RELATION',
  'UNRESOLVED_CONCEPT_RELATION',
]);

/** Calendar-valid ISO dates only. Parse UTC to avoid local date drift. */
function utcDay(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid ISO date: ' + value);
  const day = Date.parse(value + 'T00:00:00.000Z');
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== value) {
    throw new Error('Invalid calendar date: ' + value);
  }
  return day;
}

function outside(day: number, from: string | null, until: string | null): boolean {
  if (from !== null && day < utcDay(from)) return true;
  return until !== null && day > utcDay(until);
}

function compareIssue(a: EvidenceIssue, b: EvidenceIssue): number {
  const left = a.code + ':' + (a.sourceId ?? '');
  const right = b.code + ':' + (b.sourceId ?? '');
  return left < right ? -1 : left > right ? 1 : 0;
}

function evaluateSources(
  relevant: readonly ClaimMapping[],
  sources: readonly EvidenceSource[],
  day: number,
  recheckAfterDays: number,
  add: (code: EvidenceIssueCode, sourceId?: string) => void,
): { official: Map<string, TraceableSource>; provisional: Set<string> } {
  const sourceIndex = new Map(sources.map(source => [source.sourceId, source]));
  const official = new Map<string, TraceableSource>();
  const provisional = new Set<string>();

  for (const mapping of relevant) {
    const source = sourceIndex.get(mapping.sourceId);
    if (!source) {
      add('MISSING_SOURCE', mapping.sourceId);
      continue;
    }
    if (mapping.verificationStatus === 'VERIFIED_OFFICIAL' &&
      (source.verificationStatus !== 'VERIFIED_OFFICIAL' || source.authority === 'PROVISIONAL_RESEARCH')) {
      add('SOURCE_STATUS_MISMATCH', source.sourceId);
    }
    const retrieved = utcDay(source.retrievalDate);
    const validity = source.effectiveWindow;
    const notApplicable = outside(day, validity.effectiveFrom, validity.effectiveUntil);
    if (notApplicable) add('SOURCE_OUTSIDE_EFFECTIVE_WINDOW', source.sourceId);
    if (retrieved > day) add('SOURCE_FETCHED_AFTER_AS_OF', source.sourceId);
    if (day > retrieved && (day - retrieved) / 86400000 > recheckAfterDays) {
      add('SOURCE_RECHECK_DUE', source.sourceId);
    }
    const verified = mapping.verificationStatus === 'VERIFIED_OFFICIAL' &&
      source.verificationStatus === 'VERIFIED_OFFICIAL' &&
      source.authority !== 'PROVISIONAL_RESEARCH';
    if (verified && !notApplicable) {
      official.set(source.sourceId, {
        sourceId: source.sourceId,
        authority: source.authority,
        stableUrl: source.stableUrl ?? null,
        contentDigest: source.contentDigest,
        retrievalDate: source.retrievalDate,
      });
    } else {
      provisional.add(source.sourceId);
    }
  }

  return { official, provisional };
}

function evaluateDisputesAndHygiene(
  conceptId: string,
  options: { openDisputes?: readonly EvidenceDispute[]; referenceHygiene?: SemanticReferenceHygiene },
  add: (code: EvidenceIssueCode, sourceId?: string) => void,
): void {
  for (const dispute of options.openDisputes ?? []) {
    if (dispute.conceptId === conceptId && dispute.status === 'OPEN') add('OPEN_EVIDENCE_DISPUTE');
  }
  // SEM-02 reports aliases, not approved graph edges. Affected concepts are
  // blocked until the ambiguous/unresolved relationship is adjudicated.
  // A matching source ID is never silently guessed from an alias.
  for (const ref of options.referenceHygiene?.ambiguousRawIdMappings ?? []) {
    if (ref.referencedFrom.includes(conceptId) && !isReferenceAdjudicated(ref)) {
      add('AMBIGUOUS_CONCEPT_RELATION', ref.rawId);
    }
  }
  for (const ref of options.referenceHygiene?.unresolvedReferenceMappings ?? []) {
    if (ref.referencedFrom.includes(conceptId) && !isReferenceAdjudicated(ref)) {
      add('UNRESOLVED_CONCEPT_RELATION', ref.rawId ?? ref.target ?? 'unknown');
    }
  }
}

/**
 * Evaluates whether the provenance available for a specific semantic concept
 * has blocking defects or needs human legal review. No APPROVED state exists:
 * the existing SEM-03 registry does not contain a qualified review decision.
 *
 * @param asOf Explicit legal application date (not the current machine time).
 * @param recheckAfterDays Editorial reminder only, NOT a claim of legal expiry.
 */
export function assessSemanticEvidence(
  concept: SemanticConceptEvidenceInput,
  registry: { sources: readonly EvidenceSource[]; claimMappings: readonly ClaimMapping[] },
  asOf: string,
  options: { openDisputes?: readonly EvidenceDispute[]; referenceHygiene?: SemanticReferenceHygiene; recheckAfterDays?: number } = {},
): EvidenceAssessment {
  const day = utcDay(asOf);
  const recheckAfterDays = options.recheckAfterDays ?? 180;
  if (!Number.isInteger(recheckAfterDays) || recheckAfterDays < 0) {
    throw new Error('recheckAfterDays must be a non-negative integer');
  }
  const issues: EvidenceIssue[] = [];
  const add = (code: EvidenceIssueCode, sourceId?: string) => {
    if (!issues.some(issue => issue.code === code && issue.sourceId === sourceId)) {
      issues.push(sourceId ? { code, sourceId } : { code });
    }
  };
  const relevant = registry.claimMappings.filter(mapping => mapping.conceptId === concept.id);
  if (relevant.length === 0) add('NO_CLAIM_MAPPING');
  if (outside(day, concept.temporalValidity.effectiveFrom, concept.temporalValidity.effectiveUntil)) {
    add('CONCEPT_OUTSIDE_EFFECTIVE_WINDOW');
  }

  const { official, provisional } = evaluateSources(relevant, registry.sources, day, recheckAfterDays, add);
  if (official.size === 0) add('NO_VERIFIED_OFFICIAL_SOURCE');

  evaluateDisputesAndHygiene(concept.id, options, add);
  // Even VERIFIED_OFFICIAL crosswalks are NOT an approval of a legal assertion.
  add('LEGAL_REVIEW_REQUIRED');

  return {
    conceptId: concept.id,
    asOf,
    status: issues.some(issue => BLOCKERS.has(issue.code)) ? 'BLOCKED' : 'REVIEW_REQUIRED',
    officialSources: [...official.values()].sort((a, b) => a.sourceId < b.sourceId ? -1 : a.sourceId > b.sourceId ? 1 : 0),
    provisionalSourceIds: [...provisional].sort(),
    issues: issues.sort(compareIssue),
  };
}

/** Stable, local-only assessment of the existing 343-concept research inventory. */
export function assessSemanticInventory(
  concepts: readonly SemanticConceptEvidenceInput[],
  registry: { sources: readonly EvidenceSource[]; claimMappings: readonly ClaimMapping[] },
  asOf: string,
  options: { openDisputes?: readonly EvidenceDispute[]; referenceHygiene?: SemanticReferenceHygiene; recheckAfterDays?: number } = {},
): EvidenceAssessment[] {
  return [...concepts]
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    .map(concept => assessSemanticEvidence(concept, registry, asOf, options));
}
