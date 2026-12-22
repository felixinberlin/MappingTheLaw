// SPDX-License-Identifier: Apache-2.0
// A whole graph as an edition (21 November 2026): the snapshot decides which statements are the graph, our votes still
// give their values, a structure review stays visible, and a foreign graph is matched only onto statements we hold.
import { describe, expect, it } from 'vitest';
import { editionOf, type EditionStatement } from '../src/knowledge/graphEdition.js';
import { checkLayer, matchSnapshot, readSnapshot, SNAPSHOT_FORMAT } from '../src/knowledge/graphSnapshot.js';
import { baseTuning, tunedEdition, type ProfilesFile } from '../src/knowledge/graphTuning.js';
import type { GraphProfile, TruthScoring } from '../src/knowledge/weightedTruth.js';

const scoring: TruthScoring = {
  strength: { '2': 2 }, recency: { oldest: 1, newest: 1 }, sharedProvider: 1,
  confidence: { hoch: 1, mittel: 0.8, niedrig: 0.5 }, priorK: 1, modelCap: 0.9,
  bands: { verified: 0.85, supported: 0.6, uncertain: 0.3 },
  reviewers: ['a', 'b', 'c'].map(id => ({ id, model: id, strength: '2', votedAt: '2026-11-01' })),
  people: { editor: { role: 'structure' } },
};
const profile: GraphProfile = { accept: 'snapshot', snapshot: 'ext', people: 'by-role', structureReviews: 'keep' };
const votes = (...answers: string[]) => answers.map((entscheidung, n) => ({ reviewer: ['a', 'b', 'c'][n], entscheidung, sicherheit: 'hoch' }));
const st = (id: string, extra: Partial<EditionStatement>): EditionStatement => ({ id, s: 'concept:A', p: 'requires', o: `concept:${id}`, votes: [], basis: 'candidate', ...extra });

describe('a snapshot edition', () => {
  const statements = [
    st('four', { basis: 'four-agree', votes: votes('ja', 'ja', 'ja') }),
    st('kept', { basis: 'reviewed', reviewedBy: ['editor'], votes: votes('nein', 'nein', 'nein') }),
    st('weak', { votes: votes('nein', 'nein', 'ja') }),
    st('strong', { votes: votes('ja', 'ja', 'ja') }),
  ];
  const out = editionOf(statements, { profile, scoring, symmetric: new Set(), snapshot: new Set(['kept', 'weak']) });

  it('holds exactly the listed statements, the projection first, whatever the votes say', () => {
    expect(out.accepted.map(r => r.id)).toEqual(['kept', 'weak']);
    expect(out.candidates.map(r => r.id)).toEqual(['four', 'strong']);
  });
  it('keeps our values and marks a structure review and a taken candidate', () => {
    expect(out.accepted[0]).toMatchObject({ rank: 'reviewed', kept: 'structure', promoted: false });
    expect(out.accepted[1]).toMatchObject({ rank: 'supported', promoted: true });
    expect(out.accepted[1].t).toBeLessThan(0.6);
    expect(out.candidates[0]).toMatchObject({ id: 'four', back: true, rank: 'candidate' });
  });
  it('requires a statement list for a snapshot edition', () => {
    expect(() => editionOf(statements, { profile, scoring, symmetric: new Set() })).toThrow('statement list');
  });

  it('tunes model scores without changing the snapshot membership', () => {
    const file: ProfilesFile = { active: 'ext', profiles: { ext: profile }, scoring };
    const base = baseTuning(file);
    const tuned = tunedEdition(file, { ...base, modelCap: 0.25 });
    expect(tuned.profile).toMatchObject({ accept: 'snapshot', snapshot: 'ext' });
    const changed = editionOf(statements, {
      ...tuned, symmetric: new Set(), snapshot: new Set(['kept', 'weak']),
    });
    expect(changed.accepted.map(row => row.id)).toEqual(out.accepted.map(row => row.id));
    expect(changed.accepted[1].t).toBeLessThan(out.accepted[1].t!);
  });
});

describe('our layer on top of a snapshot', () => {
  const ours = [
    { id: 'r1', s: 'concept:A', p: 'requires', o: 'concept:B' },
    { id: 'l1', s: 'concept:FORM', p: 'asks_for', o: 'concept:A' },
    { id: 'l2', s: 'concept:A', p: 'triggers', o: 'concept:B' },
  ];
  it('takes statements that touch a node outside the snapshot and refuses the others with a reason', () => {
    expect(checkLayer(['l1', 'l2', 'r1', 'nope'], ours, new Set(['r1']))).toEqual({
      statements: ['l1'],
      refused: [{ id: 'l2', reason: 'between-snapshot-nodes' }, { id: 'r1', reason: 'in-snapshot' }, { id: 'nope', reason: 'unknown' }],
    });
  });
  it('holds layer statements in the edition and says where each held row comes from', () => {
    const statements = [st('released', { votes: votes('ja', 'ja', 'ja') }), st('extra', {}), st('out', {})];
    const out = editionOf(statements, { profile, scoring, symmetric: new Set(), snapshot: new Set(['released']), layer: new Set(['extra']) });
    expect(out.accepted.map(r => [r.id, r.from, r.rank])).toEqual([['released', 'release', 'supported'], ['extra', 'layer', 'supported']]);
    expect(out.candidates.map(r => [r.id, r.from])).toEqual([['out', undefined]]);
  });
});

describe('matching a foreign graph', () => {
  const ours = [
    { id: 'ledger:1', s: 'concept:A', p: 'requires', o: 'concept:B' },
    { id: 'ledger:2', s: 'concept:B', p: 'related_to', o: 'concept:C' },
  ];
  const nodes = new Set(['concept:A', 'concept:B', 'concept:C']);
  it('matches by id, by triple after merges and either way round for a symmetric predicate, and counts the rest', () => {
    const { statements, notHeld } = matchSnapshot([
      { id: 'ledger:1', s: 'concept:A', p: 'requires', o: 'concept:B' },
      { id: 'x1', s: 'concept:C', p: 'related_to', o: 'concept:OLD_B' },
      { id: 'x2', s: 'concept:A', p: 'triggers', o: 'concept:B' },
      { id: 'x3', s: 'concept:A', p: 'requires', o: 'concept:C' },
      { id: 'x4', s: 'concept:A', p: 'governed_by', o: 'norm:missing' },
    ], ours, { survivor: id => (id === 'OLD_B' ? 'B' : id), symmetric: new Set(['related_to']), nodes });
    expect(statements).toEqual(['ledger:1', 'ledger:2']);
    expect(notHeld).toEqual({ unknownStatement: 1, unknownNode: 1, otherPredicate: 1 });
  });
  it('reads a snapshot file as untrusted input', () => {
    const good = { format: SNAPSHOT_FORMAT, id: 'v1', source: { file: 'r.json', sha256: 'a'.repeat(64), madeAt: '2026-11-20' }, statements: ['ledger:1'], notHeld: { unknownStatement: 0, unknownNode: 0, otherPredicate: 0 } };
    expect(readSnapshot(good).statements).toEqual(['ledger:1']);
    expect(() => readSnapshot({ ...good, id: '../x' })).toThrow('lower case');
    expect(() => readSnapshot({ ...good, statements: [1] })).toThrow('statement list');
  });
});
