// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Ported from knowledge without its corpus baseline test, which checks knowledge's data and stays there.
// SEM-08A: the untyped relation audit, and the one resolution rule shared with the impact report.
import { describe, expect, it } from 'vitest';
import { auditSemanticRelations, relationIndex, type RelationConcept } from '../src/index.js';

const c = (id: string, rawConceptId: string, relatedConcepts: string[] = [], effectiveUntil: string | null = null): RelationConcept => ({ id, rawConceptId, relatedConcepts, temporalValidity: { effectiveFrom: null, effectiveUntil } });

describe('SEM-08 relation audit', () => {

  it('prefers the canonical id and never guesses among duplicate raw ids', () => {
    const index = relationIndex([c('a', 'source-a'), c('b1', 'amb'), c('b2', 'amb'), c('amb', 'x')]);
    expect(index.resolve('amb')).toEqual({ kind: 'resolved', id: 'amb' });
    expect(index.resolve('source-a')).toEqual({ kind: 'resolved', id: 'a' });
    const result = auditSemanticRelations([c('a', 'source-a', ['b1', 'amb', 'lost']), c('b1', 'amb', ['a']), c('b2', 'amb')], '2026-10-21');
    expect(result.counts).toMatchObject({ resolved: 2, ambiguous: 1, unresolved: 1, reciprocalPairs: 1 });
    expect(result.anomalies.ambiguous).toEqual([{ from: 'a', rawTarget: 'amb', candidateIds: ['b1', 'b2'] }]);
    expect(result.anomalies.unresolved).toEqual([{ from: 'a', rawTarget: 'lost' }]);
  });

  it('reports self-links and ended concepts (effectiveUntil inclusive) without changing a concept', () => {
    const items = [c('x', 'x', ['x'], '2024-01-01')];
    const original = JSON.stringify(items);
    expect(auditSemanticRelations(items, '2026-10-21').counts).toMatchObject({ selfLinks: 1, endedBeforeAsOf: 1 });
    expect(auditSemanticRelations(items, '2024-01-01').counts.endedBeforeAsOf).toBe(0);
    expect(JSON.stringify(items)).toBe(original);
  });

  it('gives the same result for any order of concepts and references', () => {
    const items = [c('x', 'x', ['y', 'z']), c('y', 'y', ['x']), c('z', 'z', ['no'])];
    const reversed = [...items].reverse().map(entry => ({ ...entry, relatedConcepts: [...entry.relatedConcepts].reverse() }));
    expect(auditSemanticRelations(items, '2026-10-21')).toEqual(auditSemanticRelations(reversed, '2026-10-21'));
  });

  it('rejects duplicate stable ids and malformed dates', () => {
    expect(() => auditSemanticRelations([c('a', 'a'), c('a', 'a')], '2026-10-21')).toThrow('Duplicate canonical concept ID');
    expect(() => auditSemanticRelations([], '2026-02-30')).toThrow('Invalid asOf calendar date');
  });
});
