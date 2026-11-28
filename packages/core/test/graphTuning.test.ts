// SPDX-License-Identifier: Apache-2.0
// WG-02: what-if settings start as an edition, keep only their differences, read untrusted differences safely, and
// turn back into an edition the rule applies. The parity with the shipped tables is scripts/semantic-graph-tables.test.mjs.
import { describe, expect, it } from 'vitest';
import type { EditionRow } from '../src/knowledge/graphEdition.js';
import { editionProposal, readEditionProposal } from '../src/knowledge/graphProposal.js';
import {
  agentShares, baseTuning, editionChange, histogram, modelValues, placeRow, tunedEdition, tuningDiff, tuningFromDiff, type ProfilesFile,
} from '../src/knowledge/graphTuning.js';
import type { RelationRow } from '../src/knowledge/graphTables.js';
import type { StatementTruth } from '../src/knowledge/weightedTruth.js';

const file: ProfilesFile = {
  active: 'w',
  profiles: {
    w: { accept: 'weighted', threshold: 0.6, minVoters: 3, minAnsweredWeight: 3, people: 'by-role', staleWeight: 0.5 },
    four: { accept: 'four-agree' },
  },
  scoring: {
    strength: { '2': 2 }, recency: { oldest: 1, newest: 1 }, sharedProvider: 0.5,
    confidence: { hoch: 1, mittel: 0.8, niedrig: 0.5 }, priorK: 1.5, modelCap: 0.9,
    bands: { verified: 0.85, supported: 0.6, uncertain: 0.3 },
    reviewers: [{ id: 'a', model: 'a', strength: '2', votedAt: '2026-11-01' }, { id: 'b', model: 'b', strength: '2', votedAt: '2026-11-01', sharesProviderWith: 'a' }],
  },
};

describe('what-if settings', () => {
  it('start as the edition and carry no differences', () => {
    const base = baseTuning(file);
    expect(base).toMatchObject({ threshold: 0.6, staleWeight: 0.5, agents: { a: { mode: 'rule', factor: 100, weight: 2, enabled: true }, b: { weight: 1 } } });
    expect(tuningDiff(file, base)).toEqual({});
    expect(baseTuning(file, 'four')).toMatchObject({ threshold: 0.6, minVoters: 3, staleWeight: 0 });
  });
  it('keep only what changed and read it back', () => {
    const changed = { ...baseTuning(file), threshold: 0.7, agents: { ...baseTuning(file).agents, b: { mode: 'absolute' as const, factor: 100, weight: 3, enabled: true } } };
    const diff = tuningDiff(file, changed);
    expect(diff).toEqual({ threshold: 0.7, agents: { b: { mode: 'absolute', weight: 3 } } });
    expect(tuningFromDiff(file, JSON.parse(JSON.stringify(diff)))).toEqual(changed);
  });
  it('clamp numbers and drop what they do not know when the differences are untrusted', () => {
    const read = tuningFromDiff(file, { threshold: 9, minVoters: 'x', ghost: 1, agents: { a: { factor: -5, mode: 'loud' }, z: { enabled: false } } });
    expect(read).toMatchObject({ threshold: 0.95, minVoters: 3, agents: { a: { factor: 0, mode: 'rule' } } });
    expect(read.agents).not.toHaveProperty('z');
    expect(tuningFromDiff(file, null)).toEqual(baseTuning(file));
  });
  it('turn into a weighted edition with its own scoring and give each agent its share', () => {
    const off = { ...baseTuning(file), staleWeight: 0, agents: { ...baseTuning(file).agents, b: { ...baseTuning(file).agents.b, enabled: false } } };
    const { profile, override } = tunedEdition(file, off);
    expect(profile).toEqual({ accept: 'weighted', threshold: 0.6, minVoters: 3, minAnsweredWeight: 3, people: 'by-role' });
    expect(override.reviewers).toEqual([{ id: 'a', mode: 'rule', factor: 100 }, { id: 'b', mode: 'rule', factor: 100, enabled: false }]);
    expect(agentShares(file, baseTuning(file))).toEqual([{ id: 'a', weight: 2, share: 66.7 }, { id: 'b', weight: 1, share: 33.3 }]);
    expect(agentShares(file, off).map(s => s.share)).toEqual([100, 0]);
  });
});

describe('edition results', () => {
  const truth: StatementTruth = { score: 0.7, band: 'supported', best: null, answeredWeight: 3, voters: 3 };
  const out = (id: string, extra: Partial<EditionRow> = {}): EditionRow => ({ id, rank: 'supported', t: 0.7, back: false, promoted: false, truth, ...extra });
  const row: RelationRow = { id: 'x', s: 'concept:A', p: 'requires', o: 'concept:B', rank: 'reviewed', state: 'ALMOST_TRUE', validity: 'agreed', applicability: { mode: 'atemporal' }, models: [], kept: 'structure', t: 0.4 };
  it('place a row as the edition decided, keeping every other column', () => {
    expect(placeRow(row, out('x', { rank: 'reviewed', t: 0.8 }))).toEqual({ ...row, state: undefined, kept: undefined, t: 0.8 } as unknown as RelationRow);
    expect(placeRow(row, out('x', { rank: 'supported', promoted: true }))).toMatchObject({ rank: 'supported', state: 'ALMOST_TRUE', t: 0.7 });
    expect(placeRow(row, out('x', { rank: 'candidate', back: true, state: 'STALE', t: null }))).not.toHaveProperty('t');
  });
  it('list what enters, leaves and changes band, and count values in bins', () => {
    const bands = { verified: 0.85, supported: 0.6, uncertain: 0.3 };
    const before = { accepted: [out('a'), out('b')], candidates: [out('c', { rank: 'candidate', t: 0.2 })] };
    const after = { accepted: [out('a', { t: 0.9 }), out('c')], candidates: [out('b', { rank: 'candidate' })] };
    expect(editionChange(before, after, { before: bands, after: bands })).toEqual({ entered: ['c'], dropped: ['b'], rebanded: ['a'] });
    expect(modelValues(after)).toEqual([0.9, 0.7, 0.7]);
    expect(histogram([0, 0.05, 0.5, 1], 4)).toEqual([2, 0, 1, 1]);
  });
});

describe('edition proposals', () => {
  const tuning = { ...baseTuning(file), threshold: 0.7 };
  const proposal = editionProposal(file, tuning, {
    name: ' Strengere Prüfschwelle ', note: ' Test ', by: 'editor', createdAt: '2026-11-18',
    basedOn: { inputDigest: 'a'.repeat(64), accepted: 1, candidates: 2 },
    result: { accepted: 0, candidates: 3, entered: 0, dropped: 1, rebanded: 0 },
  });

  it('round-trips only the differences from the base edition', () => {
    expect(proposal.name).toBe('Strengere Prüfschwelle');
    expect(proposal.tuning).toEqual({ threshold: 0.7 });
    expect(readEditionProposal(file, JSON.parse(JSON.stringify(proposal)))).toEqual({ proposal, tuning });
  });

  it('rejects invalid metadata and clamps supported tuning settings', () => {
    expect(() => readEditionProposal(file, { ...proposal, format: 'x' })).toThrow('Not an edition proposal');
    expect(() => readEditionProposal(file, { ...proposal, name: '!!!' })).toThrow('name');
    expect(() => readEditionProposal(file, { ...proposal, basedOn: { ...proposal.basedOn, edition: 'ghost' } })).toThrow('base edition');
    const result = readEditionProposal(file, { ...proposal, tuning: { threshold: 5, unknown: 1 } });
    expect(result.proposal.tuning).toEqual({ threshold: 0.95 });
  });
});
