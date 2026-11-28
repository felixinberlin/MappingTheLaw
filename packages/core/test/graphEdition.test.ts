// SPDX-License-Identifier: Apache-2.0
// WG-02: one decision for the generator and the Explorer's what-if panel. Four-model agreement stays, a structure
// review keeps a statement until enough models settle against it, a legal review decides, and a candidate the weight
// accepts enters once per subject, predicate and object. The parity with the shipped tables is
// scripts/semantic-graph-tables.test.mjs.
import { describe, expect, it } from 'vitest';
import { carryOtherPredicate, editionOf, type EditionStatement } from '../src/knowledge/graphEdition.js';
import type { GraphProfile, TruthScoring } from '../src/knowledge/weightedTruth.js';

const scoring: TruthScoring = {
  strength: { '2': 2 }, recency: { oldest: 1, newest: 1 }, sharedProvider: 1,
  confidence: { hoch: 1, mittel: 0.8, niedrig: 0.5 }, priorK: 1, modelCap: 0.9,
  bands: { verified: 0.85, supported: 0.6, uncertain: 0.3 },
  reviewers: ['a', 'b', 'c'].map(id => ({ id, model: id, strength: '2', votedAt: '2026-11-01' })),
  people: { lawyer: { role: 'legal' }, editor: { role: 'structure' } },
};
const profile: GraphProfile = { accept: 'weighted', threshold: 0.6, minAnsweredWeight: 3, minVoters: 3, people: 'by-role', structureReviews: 'keep' };
const settings = (p: Partial<GraphProfile> = {}) => ({ profile: { ...profile, ...p } as GraphProfile, scoring, symmetric: new Set(['related_to']) });
const votes = (...answers: string[]) => answers.map((entscheidung, n) => ({ reviewer: ['a', 'b', 'c'][n], entscheidung, sicherheit: 'hoch' }));
const st = (id: string, extra: Partial<EditionStatement>): EditionStatement => ({ id, s: 'concept:A', p: 'requires', o: 'concept:B', votes: [], basis: 'candidate', ...extra });
const ids = (rows: { id: string }[]) => rows.map(r => r.id);

describe('editionOf', () => {
  it('keeps four-model statements and promotes a candidate the weight accepts', () => {
    const out = editionOf([st('four', { basis: 'four-agree', o: 'concept:C' }), st('cand', { votes: votes('ja', 'ja', 'ja') }), st('weak', { o: 'concept:D', votes: votes('ja', 'nein', 'nein') })], settings());
    expect(ids(out.accepted)).toEqual(['four', 'cand']);
    expect(out.accepted[1]).toMatchObject({ rank: 'supported', promoted: true, t: 0.86 });
    expect(ids(out.candidates)).toEqual(['weak']);
  });
  it('keeps a structure review until the models settle against it, and sends it back in to-models', () => {
    const kept = st('k', { basis: 'reviewed', reviewedBy: ['editor'], votes: votes('ja', 'ja') });
    const down = st('d', { basis: 'reviewed', reviewedBy: ['editor'], o: 'concept:C', votes: votes('nein', 'nein', 'ja'), state: 'ALMOST_TRUE' });
    const out = editionOf([kept, down], settings());
    expect(out.accepted).toMatchObject([{ id: 'k', rank: 'reviewed', kept: 'structure' }]);
    expect(out.candidates).toMatchObject([{ id: 'd', rank: 'candidate', back: true, state: 'ALMOST_TRUE' }]);
    expect(ids(editionOf([kept], settings({ structureReviews: 'to-models' })).candidates)).toEqual(['k']);
  });
  it('lets a legal review decide, and all-decide restores every person', () => {
    const legal = st('l', { basis: 'reviewed', reviewedBy: ['lawyer'], votes: votes('nein', 'nein', 'nein') });
    expect(editionOf([legal], settings()).accepted).toMatchObject([{ id: 'l', rank: 'reviewed', t: 1 }]);
    const rejected = st('r', { votes: votes('ja', 'ja', 'ja'), decision: { verdict: 'rejected', by: ['editor'] } });
    expect(ids(editionOf([rejected], settings()).accepted)).toEqual(['r']);
    expect(ids(editionOf([rejected], settings({ people: 'all-decide' })).accepted)).toEqual([]);
  });
  it('accepts one statement per triple, either way round for a symmetric predicate', () => {
    const one = st('x', { p: 'related_to', votes: votes('ja', 'ja', 'ja') });
    const twin = st('y', { p: 'related_to', s: 'concept:B', o: 'concept:A', votes: votes('ja', 'ja', 'ja') });
    expect(ids(editionOf([one, twin], settings()).accepted)).toEqual(['x']);
  });
  it('never accepts stale votes unless the edition weighs them', () => {
    const old = st('s', { votes: votes('ja', 'ja', 'ja'), state: 'STALE' });
    expect(editionOf([old], settings()).accepted).toEqual([]);
    expect(editionOf([old], settings({ staleWeight: 1 })).accepted).toHaveLength(1);
  });
  it('carries a vote for a sharper type to that statement only when the edition asks for it (21 November 2026)', () => {
    const vague = st('vague', { p: 'related_to', votes: votes('anders: requires', 'anders: requires', 'anders: requires') });
    const sharp = st('sharp', { votes: votes('ja') });
    const stale = st('old', { p: 'related_to', o: 'concept:C', votes: votes('anders: requires'), state: 'STALE' });
    const carried = carryOtherPredicate([vague, sharp, stale], new Set(['related_to']));
    expect(carried[1].votes.map(v => `${v.reviewer}=${v.entscheidung}`)).toEqual(['a=ja', 'b=ja', 'c=ja']);
    expect(carried[0]).toBe(vague);
    expect(ids(editionOf([vague, sharp], settings()).accepted)).toEqual([]);
    expect(ids(editionOf([vague, sharp], settings({ carryOtherPredicate: true })).accepted)).toEqual(['sharp']);
  });
});
