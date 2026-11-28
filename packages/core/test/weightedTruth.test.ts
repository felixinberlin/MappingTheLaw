// SPDX-License-Identifier: Apache-2.0
// WG-01: the weighted value orders statements by model support; people decide first and thin or old evidence never
// puts a statement into the graph.
import { describe, expect, it } from 'vitest';
import { acceptedByWeight, conceptTruth, peopleDecide, reviewerWeights, staleWeights, votesSettle, statementTruth, tunedScoring, type GraphProfile, type ReviewerTuning, type TruthScoring } from '../src/knowledge/weightedTruth.js';

const scoring: TruthScoring = {
  strength: { '1': 1, '2': 2 }, recency: { oldest: 0.5, newest: 1 }, sharedProvider: 0.5,
  confidence: { hoch: 1, mittel: 0.8, niedrig: 0.5 }, priorK: 1, modelCap: 0.9,
  bands: { verified: 0.85, supported: 0.6, uncertain: 0.3 },
  reviewers: [
    { id: 'old', model: 'm1', strength: '1', votedAt: '2026-10-01' },
    { id: 'twin', model: 'm1b', strength: '1', votedAt: '2026-10-01', sharesProviderWith: 'old' },
    { id: 'mid', model: 'm2', strength: '2', votedAt: '2026-10-16' },
    { id: 'new', model: 'm3', strength: '2', votedAt: '2026-10-31' },
  ],
};
const weighted: GraphProfile = { accept: 'weighted', threshold: 0.6, minAnsweredWeight: 3, minVoters: 2 };
const yes = (reviewer: string, sicherheit = 'hoch') => ({ reviewer, entscheidung: 'ja', sicherheit });

describe('reviewer weights', () => {
  it('multiply strength, recency between the oldest and newest vote, and the shared-provider discount', () => {
    expect(Object.fromEntries(reviewerWeights(scoring))).toEqual({ old: 0.5, twin: 0.25, mid: 1.5, new: 2 });
  });
  it('fail closed on an unknown tier, a duplicate or a bad date', () => {
    const one = scoring.reviewers[0];
    expect(() => reviewerWeights({ ...scoring, reviewers: [{ ...one, strength: '9' }] })).toThrow('strength');
    expect(() => reviewerWeights({ ...scoring, reviewers: [one, one] })).toThrow('Duplicate');
    expect(() => reviewerWeights({ ...scoring, reviewers: [{ ...one, votedAt: 'soon' }] })).toThrow('date');
  });
});

describe('tuned weights (WG-02)', () => {
  const tuned = (reviewers: readonly ReviewerTuning[]) => reviewerWeights(tunedScoring(scoring, { reviewers }));
  it('scale the rule by a factor in percent, or take a typed weight', () => {
    expect(tuned([{ id: 'mid', factor: 50 }, { id: 'new', mode: 'absolute', weight: 3.333 }])).toEqual(new Map([['old', 0.5], ['twin', 0.25], ['mid', 0.75], ['new', 3.33]]));
  });
  it('switch a reviewer off without moving the recency of the others', () => {
    expect(Object.fromEntries(tuned([{ id: 'old', enabled: false }]))).toEqual({ old: 0, twin: 0.25, mid: 1.5, new: 2 });
  });
  it('count a reviewer weighted 0 neither as an answer nor as a voter', () => {
    const weights = tuned([{ id: 'old', enabled: false }]);
    const truth = statementTruth({ predicate: 'requires', votes: [{ reviewer: 'old', entscheidung: 'nein' }, yes('new')] }, scoring, weights);
    expect(truth).toMatchObject({ voters: 1, answeredWeight: 2 });
    expect(statementTruth({ predicate: 'requires', votes: [{ reviewer: 'old', entscheidung: 'ja' }] }, scoring, weights).score).toBeNull();
  });
  it('merge the numbers of an edition over the shared scoring and fail on an unknown reviewer or a bad weight', () => {
    expect(tunedScoring(scoring, { priorK: 3 })).toMatchObject({ priorK: 3, modelCap: 0.9 });
    expect(tunedScoring(scoring, undefined)).toBe(scoring);
    expect(() => tunedScoring(scoring, { reviewers: [{ id: 'ghost', factor: 10 }] })).toThrow('ghost');
    expect(() => tuned([{ id: 'new', mode: 'absolute' }])).toThrow('Invalid weight');
  });
});

describe('statement value', () => {
  it('is support divided by all answers plus the prior, capped below 1 for models alone', () => {
    const all = statementTruth({ predicate: 'requires', votes: ['old', 'twin', 'mid', 'new'].map(r => yes(r)) }, scoring);
    expect(all).toMatchObject({ score: 0.81, band: 'supported', answeredWeight: 4.25, voters: 4, best: { predicate: 'requires', score: 0.81 } });
    expect(statementTruth({ predicate: 'requires', votes: [yes('new')] }, { ...scoring, priorK: 0 }).score).toBe(0.9);
  });
  it('counts a newer, stronger model more than an older one', () => {
    const votes = (against: string) => ['old', 'mid', 'new'].map(r => (r === against ? { reviewer: r, entscheidung: 'nein', sicherheit: 'hoch' } : yes(r)));
    expect(statementTruth({ predicate: 'requires', votes: votes('old') }, scoring).score).toBeGreaterThan(statementTruth({ predicate: 'requires', votes: votes('new') }, scoring).score!);
  });
  it('lets low confidence support less, and treats a missing confidence as medium', () => {
    const value = (sicherheit?: string) => statementTruth({ predicate: 'requires', votes: [{ reviewer: 'new', entscheidung: 'ja', sicherheit }] }, scoring).score;
    expect(value('niedrig')).toBe(0.33);
    expect(value()).toBe(value('mittel'));
  });
  it('reports the predicate the models chose instead, without moving the statement', () => {
    const truth = statementTruth({ predicate: 'requires', votes: [yes('old'), { reviewer: 'mid', entscheidung: 'anders: related_to', sicherheit: 'hoch' }, { reviewer: 'new', entscheidung: 'anders: related_to', sicherheit: 'hoch' }] }, scoring);
    expect(truth.score).toBe(0.1);
    expect(truth.best).toEqual({ predicate: 'related_to', score: 0.7 });
    expect(acceptedByWeight(truth, weighted, { stale: false, predicate: 'requires' })).toBe(false);
  });
  it('gives no value without votes and puts a person first', () => {
    expect(statementTruth({ predicate: 'requires', votes: [] }, scoring)).toMatchObject({ score: null, band: 'none', best: null });
    expect(statementTruth({ predicate: 'requires', votes: [], human: 'reviewed' }, scoring)).toMatchObject({ score: 1, band: 'reviewed' });
    expect(statementTruth({ predicate: 'requires', votes: ['mid', 'new'].map(r => yes(r)), human: 'rejected' }, scoring)).toMatchObject({ score: 0, band: 'rejected' });
  });
  it('rejects a vote from a reviewer without a weight', () => {
    expect(() => statementTruth({ predicate: 'requires', votes: [yes('stranger')] }, scoring)).toThrow('stranger');
  });
});

describe('acceptance by weight', () => {
  const strong = statementTruth({ predicate: 'requires', votes: ['mid', 'new'].map(r => yes(r)) }, scoring);
  const facts = { stale: false, predicate: 'requires' };
  it('accepts enough weighted support under the weighted edition only', () => {
    expect(strong.score).toBe(0.78);
    expect(acceptedByWeight(strong, weighted, facts)).toBe(true);
    expect(acceptedByWeight(strong, { accept: 'four-agree' }, facts)).toBe(false);
  });
  it('never accepts old votes, a statement a person decided, or thin evidence', () => {
    expect(acceptedByWeight(strong, weighted, { ...facts, stale: true })).toBe(false);
    expect(acceptedByWeight(strong, weighted, { ...facts, human: 'replaced' })).toBe(false);
    const thin = statementTruth({ predicate: 'requires', votes: [yes('new')] }, { ...scoring, priorK: 0 });
    expect(thin.score).toBe(0.9);
    expect(acceptedByWeight(thin, weighted, facts)).toBe(false);
    expect(acceptedByWeight(strong, { ...weighted, minVoters: 3 }, facts)).toBe(false);
  });
});

describe('concept value', () => {
  const rows = [
    { s: 'concept:A', o: 'norm:x', rank: 'supported', t: 0.8 },
    { s: 'concept:B', o: 'concept:A', rank: 'reviewed', t: 1 },
    { s: 'concept:B', o: 'concept:C', rank: 'supported', t: 0.6 },
  ];
  it('is the mean of the accepted statements touching it, with plain flags', () => {
    expect(conceptTruth('A', rows, scoring.bands)).toEqual({ score: 0.9, band: 'verified', statements: 2, flags: [] });
    expect(conceptTruth('C', rows, scoring.bands)).toEqual({ score: 0.6, band: 'supported', statements: 1, flags: ['no_norm', 'nothing_reviewed'] });
    expect(conceptTruth('Z', rows, scoring.bands)).toMatchObject({ score: null, band: 'none', statements: 0 });
  });
});

describe('who decides (reviewer roles)', () => {
  const people = { people: { lawyer: { role: 'legal' as const }, editor: { role: 'structure' as const } } };
  it('lets only the legal role decide; someone unlisted checks structure', () => {
    expect(peopleDecide(['lawyer'], people)).toBe(true);
    expect(peopleDecide(['editor'], people)).toBe(false);
    expect(peopleDecide(['someone'], people)).toBe(false);
    expect(peopleDecide(['editor', 'lawyer'], people)).toBe(true);
    expect(peopleDecide([], people)).toBe(false);
  });
  it('keeps the older rule without roles or in an all-decide edition', () => {
    expect(peopleDecide(['editor'], {})).toBe(true);
    expect(peopleDecide([], {})).toBe(false);
    expect(peopleDecide(['editor'], people, { people: 'all-decide' })).toBe(true);
    expect(peopleDecide(['editor'], people, { people: 'by-role' })).toBe(false);
  });
  it('settles a statement only with enough voters and weight, either way', () => {
    const no = (reviewer: string) => ({ reviewer, entscheidung: 'nein', sicherheit: 'hoch' });
    const against = statementTruth({ predicate: 'requires', votes: [no('mid'), no('new'), yes('old')] }, scoring);
    expect(votesSettle(against, weighted)).toBe(true);
    expect(acceptedByWeight(against, weighted, { stale: false, predicate: 'requires' })).toBe(false);
    expect(votesSettle(statementTruth({ predicate: 'requires', votes: [no('new')] }, scoring), weighted)).toBe(false);
    expect(votesSettle(against, { accept: 'four-agree' })).toBe(false);
  });
  it('lets stale votes accept only in an edition with a stale weight, discounted', () => {
    const votes = ['old', 'twin', 'mid', 'new'].map(r => yes(r));
    const full = statementTruth({ predicate: 'requires', votes }, scoring);
    expect(acceptedByWeight(full, { ...weighted, minVoters: 3 }, { stale: true, predicate: 'requires' })).toBe(false);
    const half = staleWeights(reviewerWeights(scoring), 0.5);
    expect(Object.fromEntries(half)).toEqual({ old: 0.25, twin: 0.13, mid: 0.75, new: 1 });
    const discounted = statementTruth({ predicate: 'requires', votes }, scoring, half);
    expect(discounted.score!).toBeLessThan(full.score!);
    expect(discounted.answeredWeight).toBeLessThan(3);
    expect(acceptedByWeight(discounted, { ...weighted, staleWeight: 0.5 }, { stale: true, predicate: 'requires' })).toBe(false);
    expect(acceptedByWeight(full, { ...weighted, staleWeight: 0.5 }, { stale: true, predicate: 'requires' })).toBe(true);
    expect(() => staleWeights(half, 2)).toThrow('staleWeight');
  });
  it('ignores inherited keys of the roles map', () => {
    expect(peopleDecide(['toString'], people)).toBe(false);
  });
});
