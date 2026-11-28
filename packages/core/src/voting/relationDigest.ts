// SPDX-License-Identifier: Apache-2.0
import { jcsJson, sha256Hex } from '../trust/hash.js';

export interface VoteCitation {
  normKey?: string;
  fundstelle: string;
  quellenstand: string;
  note?: string;
}

export interface VoteRelation {
  id: string;
  s: string;
  p: string;
  o: string;
  applicability: {
    mode: string;
    from?: string | null;
    until?: string | null;
  };
  scope?: string;
  evidence: readonly VoteCitation[];
}

/** Text as an expert reads it: Unicode NFC, any run of white space (incl. NBSP) as one space, trimmed. */
const text = (value: string) => value.normalize('NFC').replace(/\s+/g, ' ').trim();

/** Code-point order, independent of locale, so the digest is the same everywhere. */
const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Fingerprint the proposition and the exact source references that an expert
 * sees. It changes with every change of substance (relation, period, scope,
 * cited location, source date) and with none of presentation: order or
 * repetition of citations, white space, Unicode form, a null or an empty value
 * where nothing is stated.
 */
export function relationDigest(relation: VoteRelation): string {
  const { s, p, o, applicability: { mode, from, until }, scope, evidence } = relation;
  const citations = new Map<string, { fundstelle: string; quellenstand: string }>();
  for (const { fundstelle, quellenstand } of evidence) {
    const entry = { fundstelle: text(fundstelle), quellenstand: text(quellenstand) };
    citations.set(jcsJson(entry), entry);
  }
  const normalizedScope = scope === undefined ? '' : text(scope);
  const canonical = jcsJson({
    s,
    p,
    o,
    applicability: {
      mode,
      ...(from === undefined || from === null ? {} : { from }),
      ...(until === undefined || until === null ? {} : { until }),
    },
    ...(normalizedScope === '' ? {} : { scope: normalizedScope }),
    evidence: [...citations.keys()].sort(byCodePoint).map((key) => citations.get(key)!),
  });
  return 'sha256:' + sha256Hex(canonical);
}

/**
 * The content-based id of a statement in a release: SHA-256 over the
 * canonical JSON of subject, type and object as release endpoints
 * ("concept:…" or "norm:…"). Release builder and vote form use this one rule.
 */
export function releaseRelationId(s: string, p: string, o: string): string {
  return 'rel:sha256:' + sha256Hex(jcsJson({ s, p, o }));
}
