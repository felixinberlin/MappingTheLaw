// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
import { describe, expect, it } from 'vitest';
import { assessAgentConsensus, consensusConceptSnapshot, createGraphView, foldLedger, sealRecord, type AgentOpinion, type ConsensusTask, type PredicateDefinition, type TrustRecord } from '../src/index.js';
import registry from './fixtures/predicates.json' with { type: 'json' };
import reviewerRegistry from './fixtures/predicates-reviewer.json' with { type: 'json' };
const predicates = [...registry.predicates, ...reviewerRegistry.predicates] as PredicateDefinition[];
const requiredReviewers = ['claude', 'codex', 'luna', 'gemini'];
const a = consensusConceptSnapshot({ id: 'A', labelDe: 'A', definitionDe: 'Definition A' });
const b = consensusConceptSnapshot({ id: 'B', labelDe: 'B', definitionDe: 'Definition B' });
const task: ConsensusTask = { key: 'edge-1', subject: a, object: b, predicate: 'related_to' };
const opinion = (reviewer: string, entscheidung = 'ja', gilt = 'immer'): AgentOpinion => ({ reviewer, decisions: [{ key: task.key, entscheidung, gilt, sicherheit: 'hoch', notiz: 'Beide Begriffe gehören zum selben konkreten Verfahren.' }] });
const currentNode = (n: { id: string }) => n.id === 'A' ? a : n.id === 'B' ? b : undefined;
const assess = (opinions = requiredReviewers.map(r => opinion(r)), extra = {}) => assessAgentConsensus({ tasks: [task], opinions, requiredReviewers, predicates, currentNode, ...extra });
const refs = { concepts: new Set(['A', 'B']), norms: new Set<string>(), sources: new Set<string>() };
const graph = (consensus = assess(), records: TrustRecord[] = [], validAt?: string, currentDigest: (id: string) => string | undefined = () => undefined) => createGraphView({ concepts: [{ id: 'A', rawConceptId: 'A' }, { id: 'B', rawConceptId: 'B' }],
  predicates, references: refs, currentDigest, state: foldLedger(records, '2026-10-22'), consensus, validAt });

describe('four-model relation support', () => {
  it('keeps conventional 0.8 separate from human review and never creates an inferred edge', () => {
    const result = assess();
    expect(result[0]).toMatchObject({ state: 'ALMOST_TRUE', supportScore: 0.8, humanReviewed: false });
    expect(graph(result).supported('A')).toMatchObject([{ predicate: 'related_to', other: { id: 'B' }, supportScore: 0.8, humanReviewed: false }]);
    expect(graph(result).typed('A')).toEqual([]);
    expect(graph(result).supported('C')).toEqual([]);
    expect(graph(result).supported('B')).toMatchObject([{ direction: 'incoming', other: { id: 'A' } }]);
  });
  it('requires all four distinct models and rejects duplicate voices or malformed decisions', () => {
    expect(assess(requiredReviewers.slice(0, 3).map(r => opinion(r)))[0]).toMatchObject({ state: 'INCOMPLETE', supportScore: null, missingReviewers: ['gemini'] });
    expect(() => assess([opinion('claude'), opinion('claude')])).toThrow(/duplicate model reviewer/);
    expect(() => assess([opinion('claude', 'related_to')])).toThrow(/Invalid model answer/);
    expect(() => assess([opinion('claude', 'ja', '2026-02-30')])).toThrow(/validity/);
    const duplicate = opinion('claude'); duplicate.decisions = [...duplicate.decisions, ...duplicate.decisions];
    expect(() => assess([duplicate])).toThrow(/duplicate decision key/);
  });
  it('does not turn unanimous rejection, a majority or low confidence into a supported positive edge', () => {
    const rejected = assess(requiredReviewers.map(r => opinion(r, 'nein', '')));
    expect(rejected[0]).toMatchObject({ state: 'AGENT_REJECTED', supportScore: null });
    expect(graph(rejected).supported('A')).toEqual([]);
    expect(assess(requiredReviewers.map((r, i) => opinion(r, i ? 'ja' : 'nein', i ? 'immer' : '')))[0].state).toBe('DISPUTED');
    const opinions = requiredReviewers.map(r => opinion(r)); opinions[0].decisions[0].sicherheit = 'niedrig';
    expect(assess(opinions)[0]).toMatchObject({ state: 'UNCERTAIN', supportScore: null });
  });
  it('records unanimous replacement under its actual predicate', () => {
    expect(assess(requiredReviewers.map(r => opinion(r, 'anders: broader_than')))[0]).toMatchObject({ state: 'ALMOST_TRUE', proposedPredicate: 'related_to', supportedPredicate: 'broader_than' });
  });
  it('keeps date disagreement visible and excludes it from dated traversal', () => {
    const result = assess(requiredReviewers.map((r, i) => opinion(r, 'ja', i ? 'immer' : '2026-07-01')));
    expect(result[0]).toMatchObject({ state: 'ALMOST_TRUE', validity: 'disputed', applicability: { mode: 'unspecified' } });
    expect(graph(result).supported('A')).toHaveLength(1);
    expect(graph(result, [], '2026-10-22').supported('A')).toEqual([]);
    const dated = assess(requiredReviewers.map(r => opinion(r, 'ja', '2026-07-01')));
    expect(graph(dated, [], '2026-06-30').supported('A')).toEqual([]);
    expect(graph(dated, [], '2026-10-22').supported('A')).toHaveLength(1);
  });
  it('invalidates support when even one definition changes', () => {
    const result = assess(undefined, { currentNode: (n: { id: string }) => n.id === 'A' ? { ...a, definition: 'Changed wording' } : b });
    expect(result[0].state).toBe('STALE');
    expect(graph(result).supported('A')).toEqual([]);
  });
  it('keeps a two-edge path as two independently supported edges', () => {
    const c = consensusConceptSnapshot({ id: 'C', definitionDe: 'Definition C' });
    const second: ConsensusTask = { ...task, key: 'edge-2', subject: b, object: c };
    const opinions = requiredReviewers.map(reviewer => ({ reviewer, decisions: [
      ...opinion(reviewer).decisions, { ...opinion(reviewer).decisions[0], key: second.key },
    ] }));
    const consensus = assessAgentConsensus({ tasks: [task, second], opinions, requiredReviewers, predicates,
      currentNode: n => n.id === 'C' ? c : currentNode(n) });
    const view = createGraphView({ concepts: ['A', 'B', 'C'].map(id => ({ id, rawConceptId: id })), predicates,
      references: { ...refs, concepts: new Set(['A', 'B', 'C']) }, currentDigest: () => undefined,
      state: foldLedger([], '2026-10-22'), consensus });
    expect(view.supported('A').map(edge => edge.other.id)).toEqual(['B']);
    expect(view.supported('B').map(edge => edge.other.id)).toEqual(['A', 'C']);
    expect(view.supported('C').map(edge => edge.other.id)).toEqual(['B']);
  });
  it('suppresses model support while a source drift observation is unresolved', () => {
    const drift = sealRecord({ format: 'trust-record-v1', kind: 'drift_observation', recordedAt: '2026-10-22',
      actor: { role: 'automation', ref: 'drift-monitor' }, sourceId: 'SRC_X', recordedDigest: '1'.repeat(64),
      observation: 'text_changed', snapshot: 'drift/2026-10-22.json', observedTextDigest: '2'.repeat(64) });
    expect(graph(assess(), [drift], undefined, () => '1'.repeat(64)).supported('A')).toEqual([]);
  });
  it('does not bypass an admitted human rejection', () => {
    const admission = sealRecord({ format: 'trust-record-v1', kind: 'reviewer_admission', recordedAt: '2026-10-01', actor: { role: 'maintainer', ref: 'maintainer' }, reviewerId: 'rev-human', qualification: 'Synthetische Prüfung', scopes: ['relations'], validFrom: '2026-10-01', validUntil: null });
    const edge = sealRecord({ format: 'trust-record-v1', kind: 'relation_assertion', recordedAt: '2026-10-02', actor: { role: 'automation', ref: 'research-agent' }, subject: { kind: 'concept', id: 'A' }, object: { kind: 'concept', id: 'B' }, predicate: 'related_to', applicability: { mode: 'atemporal', from: null, until: null }, jurisdiction: 'DE', sources: [], rationale: 'Synthetische Beziehung.', supersedes: [] });
    const rejection = sealRecord({ format: 'trust-record-v1', kind: 'relation_review', recordedAt: '2026-10-03', actor: { role: 'reviewer', ref: 'rev-human' }, assertion: edge.id, verdict: 'reject', rationale: 'Falsch verbunden.', supersedes: [] });
    expect(graph(assess(), [admission, edge, rejection]).supported('A')).toEqual([]);
  });
  it('lets a reviewed human edge of another type replace model support for the same pair, but not a proposal', () => {
    const admission = sealRecord({ format: 'trust-record-v1', kind: 'reviewer_admission', recordedAt: '2026-10-01', actor: { role: 'maintainer', ref: 'maintainer' }, reviewerId: 'rev-human', qualification: 'Synthetische Prüfung', scopes: ['relations'], validFrom: '2026-10-01', validUntil: null });
    const same = sealRecord({ format: 'trust-record-v1', kind: 'relation_assertion', recordedAt: '2026-10-02', actor: { role: 'reviewer', ref: 'rev-human' }, subject: { kind: 'concept', id: 'B' }, object: { kind: 'concept', id: 'A' }, predicate: 'exact_match', applicability: { mode: 'atemporal', from: null, until: null }, jurisdiction: 'DE', sources: [], rationale: 'Dublette.', supersedes: [] });
    const endorse = sealRecord({ format: 'trust-record-v1', kind: 'relation_review', recordedAt: '2026-10-02', actor: { role: 'reviewer', ref: 'rev-human' }, assertion: same.id, verdict: 'endorse', rationale: 'Derselbe Begriff.', supersedes: [] });
    expect(graph(assess(), [admission, same]).supported('A')).toHaveLength(1);
    expect(graph(assess(), [admission, same, endorse]).supported('A')).toEqual([]);
    expect(graph(assess(), [admission, same, endorse]).typed('A')).toMatchObject([{ predicate: 'exact_match', status: 'REVIEWED', other: { id: 'B' } }]);
  });
});

// Félix, 10 November 2026: the fifth opinion counts. Four matching answers decide; one reviewer may differ or be missing.
describe('five reviewers, four matching answers', () => {
  const five = [...requiredReviewers, 'fable'];
  const assessFive = (opinions: AgentOpinion[]) => assessAgentConsensus({ tasks: [task], opinions, requiredReviewers: five, predicates, currentNode });
  const low = (reviewer: string, entscheidung = 'ja'): AgentOpinion => ({ reviewer, decisions: [{ ...opinion(reviewer, entscheidung, entscheidung === 'nein' ? '' : 'immer').decisions[0], sicherheit: 'niedrig' }] });

  it('supports an edge four reviewers agree on while the fifth differs, and keeps the differing vote visible', () => {
    const [result] = assessFive([...five.slice(0, 4).map(r => opinion(r)), opinion('fable', 'nein', '')]);
    expect(result).toMatchObject({ state: 'ALMOST_TRUE', supportScore: 0.8, supportedPredicate: 'related_to', agreeing: requiredReviewers, missingReviewers: [], validity: 'agreed' });
    expect(result.votes.map(v => v.reviewer)).toEqual(five);
    expect(graph([result]).supported('A')).toMatchObject([{ reviewers: requiredReviewers }]);
  });
  it('lets the fifth reviewer stand in for a missing one, and leaves three matching answers open', () => {
    expect(assessFive(['claude', 'codex', 'luna', 'fable'].map(r => opinion(r)))[0]).toMatchObject({ state: 'ALMOST_TRUE', missingReviewers: ['gemini'], agreeing: ['claude', 'codex', 'luna', 'fable'] });
    expect(assessFive(['claude', 'codex', 'luna'].map(r => opinion(r)))[0]).toMatchObject({ state: 'INCOMPLETE', supportScore: null, agreeing: [] });
    expect(assessFive([opinion('claude'), opinion('codex'), opinion('luna'), opinion('gemini', 'nein', ''), opinion('fable', 'nein', '')])[0]).toMatchObject({ state: 'DISPUTED', supportScore: null });
  });
  it('rejects with four matching refusals and counts another predicate as a different answer', () => {
    expect(assessFive([...five.slice(0, 4).map(r => opinion(r, 'nein', '')), opinion('fable')])[0]).toMatchObject({ state: 'AGENT_REJECTED', supportedPredicate: null, supportScore: null });
    expect(assessFive([opinion('claude'), opinion('codex'), opinion('luna'), opinion('gemini', 'anders: close_match'), opinion('fable', 'anders: close_match')])[0].state).toBe('DISPUTED');
  });
  it('reads confidence and dates from the agreeing reviewers only', () => {
    expect(assessFive([...five.slice(0, 4).map(r => opinion(r)), low('fable', 'nein')])[0].state).toBe('ALMOST_TRUE');
    expect(assessFive([low('claude'), ...five.slice(1).map(r => opinion(r))])[0].state).toBe('UNCERTAIN');
    expect(assessFive([...five.slice(0, 4).map(r => opinion(r)), opinion('fable', 'ja', '2026-07-01')])[0]).toMatchObject({ state: 'ALMOST_TRUE', validity: 'disputed', applicability: { mode: 'unspecified' } });
  });
  it('refuses fewer than four or more than seven reviewers', () => {
    expect(() => assessAgentConsensus({ tasks: [task], opinions: [], requiredReviewers: five.slice(0, 3), predicates, currentNode })).toThrow(/Four to seven/);
    expect(() => assessAgentConsensus({ tasks: [task], opinions: [], requiredReviewers: [...five, 'sixth', 'seventh', 'eighth'], predicates, currentNode })).toThrow(/Four to seven/);
    expect(assessAgentConsensus({ tasks: [task], opinions: [...five.slice(0, 4).map(r => opinion(r)), opinion('sixth', 'nein', '')], requiredReviewers: [...five, 'sixth'], predicates, currentNode })[0].state).toBe('ALMOST_TRUE');
  });
});
