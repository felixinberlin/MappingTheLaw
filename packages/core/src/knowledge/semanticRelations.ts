// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// SEM-08: the untyped research relations (`relatedConcepts`) as they are. One rule resolves a reference everywhere
// (the impact report, the audit): a canonical id first, else a raw id only when exactly one concept has it; several
// candidates are ambiguous and none is chosen. A resolved link is a research hint, never a legal relation.
import { isIsoDate } from '../trust/records.js';

export interface RelationConcept {
  id: string;
  rawConceptId: string;
  relatedConcepts: readonly string[];
  temporalValidity?: { effectiveFrom?: string | null; effectiveUntil?: string | null };
}

export type ResolvedReference =
  | { kind: 'resolved'; id: string }
  | { kind: 'ambiguous'; candidates: string[] }
  | { kind: 'unresolved' };

export interface RelationIndex { resolve(reference: string): ResolvedReference }

const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function isReferenceList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

/** Indexes concepts by canonical and raw id; a duplicate canonical id is an error, never a merge. */
export function relationIndex(concepts: readonly Pick<RelationConcept, 'id' | 'rawConceptId'>[]): RelationIndex {
  const ids = new Set<string>();
  const byRaw = new Map<string, string[]>();
  for (const concept of concepts) {
    if (ids.has(concept.id)) throw new Error(`Duplicate canonical concept ID: ${concept.id}`);
    ids.add(concept.id);
    byRaw.set(concept.rawConceptId, [...(byRaw.get(concept.rawConceptId) ?? []), concept.id]);
  }
  return {
    resolve(reference) {
      if (ids.has(reference)) return { kind: 'resolved', id: reference };
      const candidates = byRaw.get(reference) ?? [];
      if (candidates.length === 1) return { kind: 'resolved', id: candidates[0] };
      return candidates.length ? { kind: 'ambiguous', candidates: [...candidates].sort(order) } : { kind: 'unresolved' };
    },
  };
}

export interface RelationAudit {
  format: 'semantic-relation-audit-v1';
  asOf: string;
  counts: {
    concepts: number;
    relationshipOccurrences: number;
    /** Occurrences that resolve to exactly one concept (not distinct targets). */
    resolved: number;
    ambiguous: number;
    unresolved: number;
    reciprocalPairs: number;
    selfLinks: number;
    missingEffectiveFrom: number;
    endedBeforeAsOf: number;
  };
  anomalies: {
    selfLinks: { from: string; to: string }[];
    reciprocalPairs: { left: string; right: string }[];
    ambiguous: { from: string; rawTarget: string; candidateIds: string[] }[];
    unresolved: { from: string; rawTarget: string }[];
    endedConceptIds: string[];
  };
  warning: string;
}

/**
 * Read-only diagnostics of the untyped graph as of a date: how each reference resolves, self-links, reciprocal pairs
 * (counted once per pair) and concepts without a start date or already ended. Changes nothing; deterministic for any
 * order of concepts and references. Untyped links are not SKOS equivalences, causal dependencies or legal exceptions.
 */
export function auditSemanticRelations(concepts: readonly RelationConcept[], asOf: string): RelationAudit {
  if (!isIsoDate(asOf)) throw new Error(`Invalid asOf calendar date: ${asOf}`);
  const index = relationIndex(concepts);
  // Each edge is kept as its pair, so the pair is not read back out of a string.
  const edges = new Map<string, [string, string]>();
  const anomalies: RelationAudit['anomalies'] = { selfLinks: [], reciprocalPairs: [], ambiguous: [], unresolved: [], endedConceptIds: [] };
  let total = 0;
  let resolved = 0;
  for (const concept of concepts) {
    // Relations come from the research data: the list and each reference are checked, not trusted.
    const related: unknown = concept.relatedConcepts;
    if (!isReferenceList(related)) throw new Error(`Missing relatedConcepts for ${concept.id}`);
    for (const reference of related) {
      total++;
      const result = index.resolve(reference);
      if (result.kind === 'resolved') {
        resolved++;
        edges.set(JSON.stringify([concept.id, result.id]), [concept.id, result.id]);
        if (result.id === concept.id) anomalies.selfLinks.push({ from: concept.id, to: concept.id });
      } else if (result.kind === 'ambiguous') anomalies.ambiguous.push({ from: concept.id, rawTarget: reference, candidateIds: result.candidates });
      else anomalies.unresolved.push({ from: concept.id, rawTarget: reference });
    }
  }
  const pairs = new Map<string, { left: string; right: string }>();
  for (const [from, to] of edges.values()) {
    if (from !== to && edges.has(JSON.stringify([to, from]))) {
      const [left, right] = [from, to].sort(order);
      pairs.set(`${left}\u0000${right}`, { left, right });
    }
  }
  anomalies.reciprocalPairs = [...pairs.values()].sort((a, b) => order(`${a.left}:${a.right}`, `${b.left}:${b.right}`));
  anomalies.selfLinks.sort((a, b) => order(a.from, b.from));
  anomalies.ambiguous.sort((a, b) => order(`${a.from}:${a.rawTarget}`, `${b.from}:${b.rawTarget}`));
  anomalies.unresolved.sort((a, b) => order(`${a.from}:${a.rawTarget}`, `${b.from}:${b.rawTarget}`));
  // effectiveUntil is inclusive in the concept model: a concept ending on asOf still applies that day.
  anomalies.endedConceptIds = concepts.filter(concept => concept.temporalValidity?.effectiveUntil && concept.temporalValidity.effectiveUntil < asOf).map(concept => concept.id).sort(order);
  if (resolved + anomalies.ambiguous.length + anomalies.unresolved.length !== total) throw new Error('Relation classification lost occurrences');
  return {
    format: 'semantic-relation-audit-v1',
    asOf,
    counts: {
      concepts: concepts.length,
      relationshipOccurrences: total,
      resolved,
      ambiguous: anomalies.ambiguous.length,
      unresolved: anomalies.unresolved.length,
      reciprocalPairs: anomalies.reciprocalPairs.length,
      selfLinks: anomalies.selfLinks.length,
      missingEffectiveFrom: concepts.filter(concept => !concept.temporalValidity?.effectiveFrom).length,
      endedBeforeAsOf: anomalies.endedConceptIds.length,
    },
    anomalies,
    warning: 'Diagnostics only: a resolved untyped edge is not an approved relationship; review states come from the trust ledger (npm run trust:report). Nothing was changed.',
  };
}
