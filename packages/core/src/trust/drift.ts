// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// TRUST-03 / SEM-07: has the official text behind a source changed? Pure: the caller fetches the page, this module
// extracts the statute text, checks the recorded excerpt the way check:zitate does, compares dated snapshots and
// drafts drift observations for a person to review. Nothing here changes a source, a claim or law text.
import { sha256Hex } from './hash.js';
import type { DriftObservation } from './records.js';

// A name outside this list stays as written in the page, so the lookup admits a miss.
const ENTITIES: Partial<Record<string, string>> = {
  auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', sect: '§', bdquo: '„', ldquo: '“', rdquo: '”',
  ndash: '–', mdash: '—', quot: '"', amp: '&', hellip: '…', nbsp: ' ', lt: '<', gt: '>', apos: "'", shy: '',
};

/** A reference beyond U+10FFFF is no character; it stays as written like an unknown name. */
const codePoint = (code: number, written: string) => (code <= 0x10ffff ? String.fromCodePoint(code) : written);

const decode = (html: string) => html
  .replace(/<br\s*\/?>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (match: string, hex: string) => codePoint(parseInt(hex, 16), match))
  .replace(/&#(\d+);/g, (match: string, dec: string) => codePoint(Number(dec), match))
  .replace(/&(\w+);/g, (match: string, name: string) => (Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : undefined) ?? match);

/** Whitespace collapsed, quotation marks unified, NFC: two renderings of the same text compare equal. */
export const normalizeLegalText = (text: string) => text.normalize('NFC').replace(/[„“”"]/g, '"').replace(/\s+/g, ' ').trim();

/** The inner HTML of every outermost `div` with this class, nested `div`s (numbered lists) included. */
function divContents(html: string, className: string): string[] {
  const open = new RegExp(`<div[^>]*class="[^"]*\\b${className}\\b[^"]*"[^>]*>`, 'g');
  const tag = /<(\/?)div\b[^>]*>/gi;
  const found: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = open.exec(html))) {
    const start = match.index + match[0].length;
    tag.lastIndex = start;
    let depth = 1;
    let inner: RegExpExecArray | null;
    while (depth > 0 && (inner = tag.exec(html))) depth += inner[1] ? -1 : 1;
    if (depth > 0) break; // unbalanced: the rest of the page is not trusted
    found.push(html.slice(start, tag.lastIndex).replace(/<\/div>$/i, ''));
    open.lastIndex = tag.lastIndex;
  }
  return found;
}

/**
 * The statute text of a gesetze-im-internet.de single-norm page: its heading and every `jurAbsatz`, without page
 * furniture (navigation, logos, footer), so a redesign of the page is not a change of law. Undefined when the page
 * has no such paragraphs (an error page, a changed layout): that is "unreadable", never "unchanged".
 */
export function statuteText(html: string): string | undefined {
  const paragraphs = divContents(html, 'jurAbsatz').map(inner => normalizeLegalText(decode(inner))).filter(Boolean);
  if (!paragraphs.length) return undefined;
  const heading = [...html.matchAll(/<span[^>]*class="(?:jnenbez|jnentitel)"[^>]*>([\s\S]*?)<\/span>/g)].map(match => normalizeLegalText(decode(match[1]))).filter(Boolean);
  return [...heading, ...paragraphs].join('\n');
}

/** The verbatim pieces of a quote: split at omissions ("[…]", "…") and editorial insertions ("[…text…]"). */
export function excerptFragments(quote: string): string[] {
  return quote.split(/\[…\]|…|\[[^\]]*\]/).map(normalizeLegalText).map(piece => piece.replace(/^[,.;: ]+|[,.;: ]+$/g, '')).filter(piece => piece.length > 8);
}

/** Which verbatim pieces of the quote the statute text no longer contains (empty = still verbatim). */
export function missingFragments(quote: string, text: string): string[] {
  const flat = normalizeLegalText(text).replace(/\n/g, ' ');
  return excerptFragments(quote).filter(piece => !flat.includes(piece));
}

export interface SnapshotSource {
  sourceId: string;
  url: string;
  /** ok: statute text read; unreadable: page fetched but no statute text in it; unreachable: no page. */
  retrieval: 'ok' | 'unreadable' | 'unreachable';
  excerpt: 'match' | 'mismatch' | 'no_quote' | 'not_checked';
  /** SHA-256 of the normalized statute text; null unless retrieval is ok. */
  textDigest: string | null;
  missing: string[];
}

export interface DriftSnapshot {
  format: 'trust-drift-snapshot-v1';
  takenAt: string;
  sources: SnapshotSource[];
}

/** One source's entry in a snapshot, from the fetched page (or none) and the quote recorded for it. */
export function snapshotSource(sourceId: string, url: string, html: string | undefined, quote: string | undefined): SnapshotSource {
  if (html === undefined) return { sourceId, url, retrieval: 'unreachable', excerpt: 'not_checked', textDigest: null, missing: [] };
  const text = statuteText(html);
  if (text === undefined) return { sourceId, url, retrieval: 'unreadable', excerpt: 'not_checked', textDigest: null, missing: [] };
  const missing = quote ? missingFragments(quote, text) : [];
  return { sourceId, url, retrieval: 'ok', excerpt: !quote || !excerptFragments(quote).length ? 'no_quote' : missing.length ? 'mismatch' : 'match', textDigest: sha256Hex(text), missing };
}

export interface DriftFinding {
  sourceId: string;
  observation: DriftObservation['observation'];
  observedTextDigest: string;
  /** The digest of this source's text in the previous snapshot, for text changes. */
  previousTextDigest: string | null;
  missing: string[];
}

/**
 * What a person must look at: every source whose recorded excerpt is no longer verbatim, and every source whose
 * statute text differs from the previous snapshot. A source that could not be read is not a finding in either
 * direction; it stays "not checked" until a later snapshot reads it.
 */
export function driftFindings(next: DriftSnapshot, previous?: DriftSnapshot): DriftFinding[] {
  const before = new Map((previous?.sources ?? []).filter(source => source.retrieval === 'ok').map(source => [source.sourceId, source.textDigest]));
  const findings: DriftFinding[] = [];
  for (const source of next.sources) {
    if (source.retrieval !== 'ok' || !source.textDigest) continue;
    if (source.excerpt === 'mismatch') findings.push({ sourceId: source.sourceId, observation: 'excerpt_mismatch', observedTextDigest: source.textDigest, previousTextDigest: before.get(source.sourceId) ?? null, missing: source.missing });
    else if (before.has(source.sourceId) && before.get(source.sourceId) !== source.textDigest) findings.push({ sourceId: source.sourceId, observation: 'text_changed', observedTextDigest: source.textDigest, previousTextDigest: before.get(source.sourceId)!, missing: [] });
  }
  return findings.sort((a, b) => a.sourceId.localeCompare(b.sourceId));
}

/** Drafts (without id) of the observations not already in the ledger for the same source and the same text. */
export function driftObservationDrafts(
  findings: readonly DriftFinding[],
  recordedDigest: (sourceId: string) => string | undefined,
  existing: readonly Pick<DriftObservation, 'sourceId' | 'observedTextDigest' | 'observation'>[],
  takenAt: string,
): DriftObservation[] {
  return findings.flatMap(finding => {
    const digest = recordedDigest(finding.sourceId);
    if (!digest) return [];
    if (existing.some(record => record.sourceId === finding.sourceId && record.observedTextDigest === finding.observedTextDigest && record.observation === finding.observation)) return [];
    return [{
      format: 'trust-record-v1' as const, kind: 'drift_observation' as const, recordedAt: takenAt, actor: { role: 'automation' as const, ref: 'drift-monitor' },
      sourceId: finding.sourceId, recordedDigest: digest, observation: finding.observation, snapshot: `drift/${takenAt}.json`, observedTextDigest: finding.observedTextDigest,
    }];
  });
}

/** What the app may show (TRUST-05): when the official texts were last compared, and which norms are being re-checked. */
export interface PublicTrustStatus {
  format: 'trust-status-v1';
  /** Day of the latest snapshot, or null before the first one. */
  abgeglichenAm: string | null;
  gelesen: number;
  quellen: number;
  /** Source pages with an open drift observation, with the day it was observed. */
  inPruefung: { url: string; seit: string }[];
}

/**
 * Derived, never edited: open drift is any observation not yet answered (see openDrift), shown by the source URL a
 * law card links to. A norm without a finding says nothing more than before; nothing here marks law as approved.
 */
export function publicTrustStatus(
  latest: DriftSnapshot | undefined,
  openObservations: readonly Pick<DriftObservation, 'sourceId' | 'recordedAt'>[],
  urlOf: (sourceId: string) => string | undefined,
): PublicTrustStatus {
  const seit = new Map<string, string>();
  for (const observation of openObservations) {
    const url = urlOf(observation.sourceId);
    if (url && (!seit.has(url) || observation.recordedAt < seit.get(url)!)) seit.set(url, observation.recordedAt);
  }
  return {
    format: 'trust-status-v1',
    abgeglichenAm: latest?.takenAt ?? null,
    gelesen: latest?.sources.filter(source => source.retrieval === 'ok').length ?? 0,
    quellen: latest?.sources.length ?? 0,
    inPruefung: [...seit].map(([url, day]) => ({ url, seit: day })).sort((a, b) => a.url.localeCompare(b.url)),
  };
}
