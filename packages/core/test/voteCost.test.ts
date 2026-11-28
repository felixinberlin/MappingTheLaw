// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// GW-04: the vote-cost preview must agree with the consensus STALE rule (agentConsensus.ts).
import { describe, expect, it } from 'vitest';
import { assessAgentConsensus, consensusConceptSnapshot, type ConsensusState, type ConsensusTask, type PredicateDefinition } from '../src/index.js';
import { voteCost, changedNormEntryKeys } from '../src/knowledge/voteCost.js';
import registry from './fixtures/predicates.json' with { type: 'json' };

const phrases = ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
const concept = { id: 'A', labelDe: 'A', definitionDe: 'Definition A', category: 'FACT', legalReferences: ['§ 1 SGB II'], recognitionPhrasesDe: phrases };
const other = (id: string) => consensusConceptSnapshot({ id, labelDe: id, definitionDe: `Definition ${id}` });
const tasks: ConsensusTask[] = [
  { key: 'a-b', predicate: 'related_to', subject: consensusConceptSnapshot(concept), object: other('B') },
  { key: 'c-a', predicate: 'requires', subject: other('C'), object: consensusConceptSnapshot(concept) },
  { key: 'b-c', predicate: 'related_to', subject: other('B'), object: other('C') },
];
const BASIS = ['content/normen.json', 'content/semantic/provenance-registry.json', 'content/semantic/relations/predicates.json'];
const cost = (after: typeof concept | Record<string, unknown>, currentStates?: Map<string, ConsensusState>) =>
  voteCost({ tasks, basisFiles: BASIS, currentStates, change: { concept: { before: concept, after: { ...concept, ...after } } } });

describe('vote cost of an edit', () => {
  it('costs nothing for fields the reviewers never saw: validity, norm keys, the sixth phrase', () => {
    expect(cost({ temporalValidity: { from: '2023-07-01' }, normKeys: ['x'] })).toMatchObject({ blocked: false, changedFields: [], staleTasks: [] });
    expect(cost({ recognitionPhrasesDe: [...phrases.slice(0, 5), 'anders'] }).staleTasks).toEqual([]);
  });
  it('stales every task on the concept, and only those, when a shown field changes', () => {
    expect(cost({ recognitionPhrasesDe: ['neu', ...phrases.slice(1)] })).toMatchObject({ changedFields: ['phrases'], staleTasks: [{ key: 'a-b' }, { key: 'c-a' }] });
    const definition = cost({ definitionDe: 'Neue Definition', labelDe: 'A2' });
    expect(definition.changedFields).toEqual(['label', 'definition']);
    expect(definition.staleTasks.map(task => task.key)).toEqual(['a-b', 'c-a']);
  });
  it('does not count tasks that are STALE already', () => {
    const result = cost({ definitionDe: 'Neu' }, new Map([['c-a', 'STALE']]));
    expect(result).toMatchObject({ staleTasks: [{ key: 'a-b', reason: 'concept' }], alreadyStale: 1 });
  });
  it('blocks a write to a round basis file and names the cost: every live task', () => {
    const result = voteCost({ tasks, basisFiles: BASIS, change: { files: ['content/normen.json', 'content/semantic/modules/fact-01.json'] } });
    expect(result).toMatchObject({ blocked: true, basisFilesTouched: ['content/normen.json'], totalTasks: 3 });
    expect(result.staleTasks).toHaveLength(3);
    expect(voteCost({ tasks, basisFiles: BASIS, change: { files: ['content/semantic/modules/fact-01.json'] } })).toMatchObject({ blocked: false, staleTasks: [] });
  });
  it('agrees with the consensus rebuild: the tasks it names are exactly the ones that turn STALE', () => {
    const edited = { ...concept, definitionDe: 'Neue Definition' };
    const snapshots = new Map([['A', consensusConceptSnapshot(edited)], ['B', other('B')], ['C', other('C')]]);
    const votes = ['claude', 'codex', 'luna', 'gemini'].map(reviewer => ({ reviewer, decisions: tasks.map(task => ({ key: task.key, entscheidung: 'ja', gilt: 'immer', sicherheit: 'hoch' as const, notiz: 'passt' })) }));
    const rebuilt = assessAgentConsensus({ tasks, opinions: votes, requiredReviewers: votes.map(v => v.reviewer), predicates: registry.predicates as PredicateDefinition[], currentNode: node => snapshots.get(node.id) });
    const staleAfterRebuild = rebuilt.filter(a => a.state === 'STALE').map(a => a.taskKey);
    expect(cost({ definitionDe: 'Neue Definition' }).staleTasks.map(task => task.key)).toEqual(staleAfterRebuild);
  });
});

describe('verified full norm-entry changes', () => {
  const normTasks: ConsensusTask[] = [
    ...tasks,
    { key: 'a-norm', predicate: 'governed_by', subject: other('A'), object: { kind: 'norm', id: 'n1' } },
    { key: 'b-other-norm', predicate: 'governed_by', subject: other('B'), object: { kind: 'norm', id: 'n2' } },
  ];
  const basis = { n1: 'original', n2: 'unchanged' };
  const normCost = (after: Record<string, string>, files = ['content/normen.json']) => voteCost({
    tasks: normTasks, basisFiles: BASIS, change: { files, normDigests: { before: basis, after } },
  });
  it('exposes deterministic changed-original keys for the file adapter, including removals', () => {
    const before = Object.freeze({ z: 'old-z', a: 'old-a', keep: 'same' });
    const after = Object.freeze({ z: 'new-z', keep: 'same', addition: 'new' });
    expect(changedNormEntryKeys({ before, after })).toEqual(['a', 'z']);
  });
  it('preserves old votes for additions and names only tasks on an edited/deleted norm', () => {
    expect(normCost({ ...basis, new_norm: 'new' })).toMatchObject({ blocked: false, staleTasks: [] });
    expect(normCost({ ...basis, n1: 'changed' })).toMatchObject({ blocked: false, staleTasks: [{ key: 'a-norm', reason: 'norm' }] });
    expect(normCost({ n2: basis.n2 }).staleTasks).toEqual([{ key: 'a-norm', reason: 'norm' }]);
    expect(normCost({ ...basis }, ['content/semantic/provenance-registry.json']).blocked).toBe(true);
    expect(normCost({ ...basis }, ['content/semantic/relations/predicates.json']).blocked).toBe(true);
  });
  it('unions overlapping concept/norm changes once and excludes already stale tasks', () => {
    const input = { tasks: normTasks, basisFiles: BASIS, change: {
      files: ['content/normen.json'], normDigests: { before: basis, after: { ...basis, n1: 'changed' } },
      concept: { before: concept, after: { ...concept, definitionDe: 'Changed' } },
    } };
    const changed = voteCost(input);
    expect(changed.staleTasks.map(task => task.key).sort()).toEqual(['a-b', 'a-norm', 'c-a']);
    const stale = voteCost({ ...input, currentStates: new Map([['a-norm', 'STALE' as const]]) });
    expect(stale.staleTasks.map(task => task.key).sort()).toEqual(['a-b', 'c-a']);
    expect(stale.alreadyStale).toBe(1);
  });
});
