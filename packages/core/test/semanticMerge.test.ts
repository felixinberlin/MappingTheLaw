// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
import { describe, expect, it } from 'vitest';
import { applyMerges, mergeSurvivors, validateMerges, type ConceptMerge } from '../src/index.js';

const c = (id: string) => ({ kind: 'concept', id });
const edge = (taskKey: string, s: string, predicate: string, o: { kind: string; id: string }) => ({ taskKey, subject: c(s), predicate, object: o });
const merge: ConceptMerge = { retired: 'B', into: 'A', decision: '0'.repeat(64), mergedAt: '2026-10-23', by: 'rev-x' };

describe('merging duplicate concepts as a redirect', () => {
  it('moves, combines and absorbs connections, keeping the survivor\'s own edge visible', () => {
    const edges = [edge('b-norm', 'B', 'governed_by', { kind: 'norm', id: 'n1' }), edge('a-norm', 'A', 'governed_by', { kind: 'norm', id: 'n1' }),
      edge('b-c', 'B', 'part_of', c('C')), edge('same', 'A', 'exact_match', c('B')), edge('c-b', 'C', 'related_to', c('B')), edge('a-c', 'A', 'related_to', c('C'))];
    const { edges: out, trace } = applyMerges(edges, [merge], id => c(id));
    expect(out.map(e => e.taskKey)).toEqual(['a-norm', 'b-c', 'a-c']);
    expect(out[0]).toMatchObject({ via: [{ from: 'B', to: 'A' }], combined: [{ taskKey: 'b-norm' }] });
    expect(out[1]).toMatchObject({ subject: { id: 'A' }, object: { id: 'C' }, via: [{ from: 'B', to: 'A' }], combined: [] });
    // A symmetric edge reversed is the same connection.
    expect(out[2].combined.map(e => e.taskKey)).toEqual(['c-b']);
    expect(trace.map(t => [t.kind, t.edge.taskKey])).toEqual([['combined', 'b-norm'], ['moved', 'b-c'], ['absorbed', 'same'], ['combined', 'c-b']]);
  });
  it('folds a model edge moved onto a pair a person decided into that decision', () => {
    const edges = [{ ...edge('human', 'A', 'exact_match', c('D')), human: true }, { ...edge('model', 'B', 'close_match', c('D')), human: false }];
    const { edges: out, trace } = applyMerges(edges, [merge], id => c(id), e => e.human);
    expect(out.map(e => e.taskKey)).toEqual(['human']);
    expect(out[0]).toMatchObject({ via: [{ from: 'B', to: 'A' }], combined: [{ taskKey: 'model', subject: { id: 'B' } }] });
    expect(trace).toMatchObject([{ kind: 'combined', into: 'human' }]);
  });
  it('leaves the graph untouched without merges', () => {
    const edges = [edge('a-c', 'A', 'related_to', c('C'))];
    expect(applyMerges(edges, [], id => c(id)).edges).toEqual([{ ...edges[0], via: [], combined: [] }]);
  });
  it('follows a chain of merges to the last survivor', () => {
    const chain = [{ ...merge, retired: 'C', into: 'B' }, merge];
    expect(validateMerges(chain, new Set(['A', 'B', 'C']))).toEqual([]);
    expect([...mergeSurvivors(chain)]).toEqual([['C', 'A'], ['B', 'A']]);
    const { edges } = applyMerges([edge('c-n', 'C', 'governed_by', { kind: 'norm', id: 'n1' })], chain, id => c(id));
    expect(edges[0]).toMatchObject({ subject: { id: 'A' }, via: [{ from: 'C', to: 'A' }] });
  });
  it('refuses self-merges, cycles, double merges and unknown ids', () => {
    const known = new Set(['A', 'B', 'C']);
    expect(validateMerges([merge], known)).toEqual([]);
    expect(validateMerges([{ ...merge, into: 'B' }], known)).toEqual(['B cannot merge into itself']);
    expect(validateMerges([merge, { ...merge, retired: 'A', into: 'B' }], known)).toEqual(['B is part of a merge cycle', 'A is part of a merge cycle']);
    expect(validateMerges([merge, merge], known)).toContain('B is merged twice');
    expect(validateMerges([{ ...merge, retired: 'X' }], known)).toEqual(['unknown concept X']);
  });
});
