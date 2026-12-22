// SPDX-License-Identifier: Apache-2.0
// GW-10: the support filter shows statements by how many models chose them, by one model, or by one person's
// decisions; rejected and replaced statements stay visible with their mark.
import { describe, expect, it } from 'vitest';
import { EMPTY_SUPPORT, graphEdges, isDefaultSupport, nodeResolver, supportView, type RelationRow, type SupportSelection } from '../src/knowledge/graphTables.js';

const reviewers = ['claude-agent', 'codex-agent', 'luna-agent', 'gemini-agent'];
const node = nodeResolver({ knownAt: '2026-11-08', concepts: { A: { label: 'A', definition: null }, B: { label: 'B', definition: null }, C: { label: 'C', definition: null } } }, {});
const row = (id: string, models: (string | null)[], extra: Partial<RelationRow> = {}): RelationRow =>
  ({ id, s: 'concept:A', p: 'related_to', o: 'concept:B', rank: 'candidate', validity: 'unknown', applicability: { mode: 'unspecified' }, models, ...extra });
const accepted = graphEdges([row('four', ['ja', 'ja', 'ja', 'ja'], { rank: 'supported', validity: 'agreed' }), row('mine', [null, null, null, null], { rank: 'reviewed', endorsedBy: ['rev-editor'], o: 'concept:C' })], node);
const candidates = graphEdges([
  row('three', ['ja', 'ja', 'ja', 'nein']),
  row('two-other', ['anders: requires', 'anders: requires', 'ja', null]),
  row('one', ['nein', 'nein', 'nein', 'ja']),
  row('rejected', ['ja', 'ja', 'ja', 'ja'], { state: 'ALMOST_TRUE', humanDecision: { verdict: 'rejected', by: ['rev-editor'] } }),
  row('proposal', [null, null, null, null], { state: 'PROPOSED', p: 'identifies', proposedBy: 'claude-agent' }),
  row('proposal-two', [null, null, null, null], { state: 'PROPOSED', p: 'part_of', proposedBy: 'argon-agent' }),
], node);
const keys = (filter: Parameters<typeof supportView>[0]) => supportView(filter, accepted, candidates, reviewers).map(e => e.taskKey);
const pick = (patch: Partial<SupportSelection>): SupportSelection => ({ ...EMPTY_SUPPORT, ...patch });

describe('support filter', () => {
  it('keeps the published graph as the default', () => {
    expect(isDefaultSupport('default')).toBe(true);
    expect(isDefaultSupport(EMPTY_SUPPORT)).toBe(true);
    expect(keys('default')).toEqual(['four', 'mine']);
    expect(keys(EMPTY_SUPPORT)).toEqual(['four', 'mine']);
  });
  it('counts models per chosen predicate and shows the statement under that predicate', () => {
    expect(keys('models:4')).toEqual(['four', 'rejected']);
    expect(keys('models:3')).toEqual(['four', 'three', 'rejected']);
    expect(keys('models:2')).toEqual(['four', 'three', 'two-other', 'rejected']);
    const other = supportView('models:2', accepted, candidates, reviewers).find(e => e.taskKey === 'two-other')!;
    expect(other).toMatchObject({ predicate: 'requires', support: { count: 2, total: 4, models: ['claude-agent', 'codex-agent'] } });
    expect(keys('models:1')).toContain('one');
  });
  it('shows what one model chose', () => {
    expect(keys('model:gemini-agent')).toEqual(['four', 'one', 'rejected']);
    expect(supportView('model:luna-agent', accepted, candidates, reviewers).find(e => e.taskKey === 'two-other')).toMatchObject({ predicate: 'related_to', support: { count: 1 } });
  });
  it('combines multiple checked models by OR (default) or AND (agreement)', () => {
    expect(keys(pick({ models: ['claude-agent', 'gemini-agent'], mode: 'or' }))).toEqual(['four', 'three', 'two-other', 'one', 'rejected']);
    expect(keys(pick({ models: ['claude-agent', 'gemini-agent'], mode: 'and' }))).toEqual(['four', 'rejected']);
    expect(keys(pick({ models: ['claude-agent', 'codex-agent'], mode: 'and' }))).toEqual(['four', 'three', 'two-other', 'rejected']);
    // When claude and luna disagree on 'two-other', AND excludes it while OR picks the stronger predicate ('requires').
    expect(keys(pick({ models: ['claude-agent', 'luna-agent'], mode: 'and' }))).toEqual(['four', 'three', 'rejected']);
    expect(supportView(pick({ models: ['claude-agent', 'luna-agent'], mode: 'or' }), accepted, candidates, reviewers).find(e => e.taskKey === 'two-other')).toMatchObject({ predicate: 'requires' });
  });
  it('shows what a proposer suggested and nobody reviewed yet (GW-12)', () => {
    const open = supportView('proposal:claude-agent', accepted, candidates, reviewers);
    expect(open.map(e => e.taskKey)).toEqual(['proposal']);
    expect(open[0]).toMatchObject({ predicate: 'identifies', proposedBy: 'claude-agent', support: { count: 0 } });
    expect(keys('models:1')).not.toContain('proposal');
  });
  it('combines multiple proposers, people, models, and thresholds without duplicating statements', () => {
    expect(keys(pick({ proposals: ['claude-agent', 'argon-agent'] }))).toEqual(['proposal', 'proposal-two']);
    expect(keys(pick({ people: ['rev-editor'], proposals: ['argon-agent'], thresholds: [4] }))).toEqual(['four', 'mine', 'rejected', 'proposal-two']);
  });
  it('shows what one person decided, rejections included and marked', () => {
    const mine = supportView('person:rev-editor', accepted, candidates, reviewers);
    expect(mine.map(e => e.taskKey)).toEqual(['mine', 'rejected']);
    expect(mine[1].humanDecision).toEqual({ verdict: 'rejected', by: ['rev-editor'] });
  });
});

describe('a structure review', () => {
  const bands = { verified: 0.85, supported: 0.6, uncertain: 0.3 };
  it('keeps the statement reviewed but takes its band from the models', () => {
    const [kept, legal] = graphEdges([
      row('kept', ['ja', null, null, null], { rank: 'reviewed', endorsedBy: ['rev-editor'], kept: 'structure', t: 0.42 }),
      row('legal', [null, null, null, null], { rank: 'reviewed', endorsedBy: ['lawyer'], t: 1 }),
    ], node, bands);
    expect(kept).toMatchObject({ rank: 'reviewed', humanReviewed: true, kept: 'structure', truth: 0.42, band: 'uncertain' });
    expect(legal).toMatchObject({ band: 'reviewed', truth: 1 });
    expect(legal.kept).toBeUndefined();
  });
});

describe('where a statement of a snapshot edition comes from', () => {
  it('keeps release or layer, and the layer id only for a layer row', () => {
    const [released, layered, plain] = graphEdges([
      row('r', ['ja', null, null, null], { rank: 'supported', from: 'release', layer: 'ignored' }),
      row('l', [null, null, null, null], { rank: 'supported', state: 'PROPOSED', from: 'layer', layer: 'forms', proposedBy: 'form-extract' }),
      row('p', ['ja', 'ja', 'ja', 'ja'], { rank: 'supported' }),
    ], node);
    expect(released).toMatchObject({ from: 'release' });
    expect(released.layer).toBeUndefined();
    expect(layered).toMatchObject({ from: 'layer', layer: 'forms', proposedBy: 'form-extract' });
    expect(plain.from).toBeUndefined();
  });
});
