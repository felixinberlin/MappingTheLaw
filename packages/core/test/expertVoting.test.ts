// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it, test } from 'vitest';
import assert from 'node:assert/strict';
import {
  relationDigest,
  tallyRelation,
  validateVote,
  type ExpertProfile,
  DRAFT_VOTING_POLICY,
  type ExpertVote,
  type OrderedExpertVote,
  type VoteRelation,
} from '../src/index.js';

const rel: VoteRelation = {
  id: 'ledger:demo',
  s: 'concept:CONCEPT_MELDEAUFFORDERUNG',
  p: 'governed_by',
  o: 'norm:sgb2_59',
  applicability: { mode: 'open_ended', from: '2005-01-01' },
  evidence: [{ fundstelle: '§ 59 SGB II', quellenstand: '2026-07-01' }],
};
const digest = relationDigest(rel);
const prototypeQuorum = { ...DRAFT_VOTING_POLICY, quorum: 2 };

const experts: Record<string, ExpertProfile> = {
  a: { id: 'a', role: 'sozialberatung', verified: true },
  b: { id: 'b', role: 'anwaltschaft', verified: true },
  c: { id: 'c', role: 'sozialberatung', verified: true },
  d: { id: 'd', role: 'sozialberatung', verified: true },
  e: { id: 'e', role: 'wissenschaft', verified: true },
  u: { id: 'u', role: 'verwaltung', verified: false },
};
const cite = { fundstelle: '§ 309 Abs. 2 SGB III', quellenstand: '2026-07-01' };

let sequence = 0;
function vote(expertId: string, choice: ExpertVote['choice'], extra: Partial<ExpertVote> = {}): OrderedExpertVote {
  sequence++;
  return {
    order: sequence,
    vote: {
      id: 'vote-' + sequence,
      relationId: rel.id,
      expertId,
      choice,
      confidence: 'hoch',
      statement: 'allgemeine-einschaetzung-v1',
      relationDigest: digest,
      ...extra,
    },
  };
}

test('digest changes when the judged fields change', () => {
  assert.notEqual(relationDigest(rel), relationDigest({ ...rel, p: 'requires' }));
  assert.equal(relationDigest(rel), relationDigest({ ...rel }));
});

test('objections need a citation; alternatives need a different predicate', () => {
  assert.deepEqual(validateVote({ choice: 'ablehnen' }, rel), ['citation_required']);
  assert.deepEqual(
    validateVote({ choice: 'alternative', citation: cite, alternativePredicate: 'governed_by' }, rel),
    ['predicate_unchanged'],
  );
  assert.deepEqual(validateVote({ choice: 'eingrenzen', citation: cite }, rel), ['scope_required']);
  assert.deepEqual(validateVote({ choice: 'zustimmen' }, rel), []);
});

test('one vote falls short and two agreements confirm under the prototype quorum', () => {
  assert.equal(tallyRelation(rel, [vote('a', 'zustimmen')], experts).status, 'offen');
  const t = tallyRelation(rel, [vote('a', 'zustimmen'), vote('b', 'zustimmen')], experts, prototypeQuorum);
  assert.equal(t.status, 'fachlich_bestaetigt');
  assert.deepEqual(t.roles.sort(), ['anwaltschaft', 'sozialberatung']);
});

test('unverified votes are hints and never count', () => {
  const t = tallyRelation(rel, [vote('a', 'zustimmen'), vote('u', 'zustimmen')], experts);
  assert.equal(t.status, 'offen');
  assert.equal(t.hints.length, 1);
});

test('a cited objection keeps a majority confirmation visible as strittig', () => {
  const t = tallyRelation(
    rel,
    [vote('a', 'zustimmen'), vote('b', 'zustimmen'), vote('c', 'ablehnen', { citation: cite })],
    experts,
  );
  assert.equal(t.status, 'strittig');
  assert.equal(t.positions[0].choice, 'zustimmen');
});

test('only the latest vote of an expert counts', () => {
  const prior = vote('a', 'ablehnen', { citation: cite });
  const latest = vote('a', 'zustimmen');
  const priorWithClientTime = { ...prior, vote: { ...prior.vote, createdAt: '2028-01-01T00:00:00Z' } };
  const latestWithClientTime = { ...latest, vote: { ...latest.vote, createdAt: '2027-01-01T00:00:00Z' } };
  const t = tallyRelation(
    rel,
    [latestWithClientTime, vote('b', 'zustimmen'), priorWithClientTime],
    experts,
    prototypeQuorum,
  );
  assert.equal(t.status, 'fachlich_bestaetigt');
  assert.equal(t.agree, 2);
  assert.equal(t.reject, 0);
});

test('votes on an older version of the relation are stale', () => {
  const t = tallyRelation(
    rel,
    [vote('a', 'zustimmen', { relationDigest: 'deadbeef' }), vote('b', 'zustimmen')],
    experts,
  );
  assert.equal(t.stale.length, 1);
  assert.equal(t.status, 'offen');
});

test('two-thirds proposing a change yields korrektur_vorgeschlagen', () => {
  const t = tallyRelation(
    rel,
    [
      vote('a', 'alternative', { citation: cite, alternativePredicate: 'requires' }),
      vote('b', 'eingrenzen', { citation: cite, scopeNote: 'Nur bei Meldeaufforderungen nach § 59 SGB II' }),
    ],
    experts,
    prototypeQuorum,
  );
  assert.equal(t.status, 'korrektur_vorgeschlagen');
});

test('invalid votes are ignored', () => {
  const t = tallyRelation(rel, [vote('a', 'ablehnen'), vote('b', 'ablehnen')], experts);
  assert.equal(t.counted, 0);
});

describe('draft status rules', () => {
  const narrowed = () => vote('c', 'eingrenzen', { citation: cite, scopeNote: 'Nur im geregelten Zeitraum.' });

  it.each([
    ['agreements from three roles', () => [vote('a', 'zustimmen'), vote('b', 'zustimmen'), vote('e', 'zustimmen')], 'fachlich_bestaetigt'],
    ['agreements from one role', () => [vote('a', 'zustimmen'), vote('c', 'zustimmen'), vote('d', 'zustimmen')], 'offen'],
    ['agreements and a cited narrowing', () => [vote('a', 'zustimmen'), vote('b', 'zustimmen'), narrowed()], 'strittig'],
    ['two agreements and an abstention', () => [vote('a', 'zustimmen'), vote('b', 'zustimmen'), vote('e', 'enthalten')], 'offen'],
    ['two cited rejections and agreement', () => [vote('a', 'ablehnen', { citation: cite }), vote('b', 'ablehnen', { citation: cite }), vote('e', 'zustimmen')], 'fachlich_abgelehnt'],
    ['three different positions without a majority', () => [vote('a', 'ablehnen', { citation: cite }), vote('b', 'zustimmen'), narrowed()], 'strittig'],
    ['only agreements for a stale digest', () => ['a', 'b', 'e'].map(id => vote(id, 'zustimmen', { relationDigest: 'sha256:' + 'f'.repeat(64) })), 'offen'],
    ['two agreements and an unverified hint', () => [vote('a', 'zustimmen'), vote('b', 'zustimmen'), vote('u', 'zustimmen')], 'offen'],
  ] as const)('handles %s', (_label, votes, status) => {
    expect(tallyRelation(rel, votes(), experts).status).toBe(status);
  });

  it('excludes abstentions from role diversity and shows them among the positions', () => {
    const tally = tallyRelation(rel, [
      vote('a', 'zustimmen'), vote('c', 'zustimmen'), vote('d', 'zustimmen'), vote('e', 'enthalten'),
    ], experts);
    expect(tally).toMatchObject({ status: 'offen', counted: 4, decisive: 3, abstain: 1, roles: ['sozialberatung'] });
    expect(tally.positions.map(position => position.choice)).toEqual(['zustimmen', 'enthalten']);
  });

  it('preserves an unverified objection as a hint without changing the verified tally', () => {
    const hint = vote('u', 'ablehnen', { citation: cite });
    const approvals = ['a', 'b', 'e'].map(id => vote(id, 'zustimmen'));
    const tally = tallyRelation(rel, [hint, ...approvals], experts);
    expect(tally).toMatchObject({ status: 'fachlich_bestaetigt', agree: 3, reject: 0 });
    expect(tally.hints.map(entry => entry.vote)).toEqual([hint.vote]);
  });

  it('shows distinct alternatives even when the same tally favours a correction', () => {
    const tally = tallyRelation(rel, [
      vote('a', 'alternative', { citation: cite, alternativePredicate: 'requires' }),
      vote('b', 'alternative', { citation: cite, alternativePredicate: 'limited_by' }),
      narrowed(),
    ], experts);
    expect(tally.status).toBe('korrektur_vorgeschlagen');
    expect(tally.positions.map(position => position.alternativePredicate)).toEqual(['requires', 'limited_by', undefined]);
  });

  it('never promotes earlier votes when a current vote was cast on another relation version', () => {
    const earlier = vote('a', 'zustimmen');
    const later = vote('a', 'zustimmen', { relationDigest: 'sha256:' + 'a'.repeat(64) });
    const tally = tallyRelation(rel, [later, earlier], experts);
    expect(tally.stale.map(entry => entry.vote.id)).toEqual([later.vote.id]);
    expect(tally.agree).toBe(0);
  });

  it('marks all earlier votes stale after a location or date correction in their evidence', () => {
    const evidence = rel.evidence[0]!;
    const approved = ['a', 'b', 'e'].map(id => vote(id, 'zustimmen'));
    expect(tallyRelation(rel, approved, experts).status).toBe('fachlich_bestaetigt');
    for (const correction of [{ ...evidence, quellenstand: '2027-01-01' }, { ...evidence, fundstelle: '§ 59 Satz 1 SGB II' }]) {
      const tally = tallyRelation({ ...rel, evidence: [correction] }, approved, experts);
      expect(tally).toMatchObject({ status: 'offen', counted: 0 });
      expect(tally.stale).toHaveLength(3);
    }
  });

  it('refuses ambiguous sequences and faulty policy values', () => {
    const a = vote('a', 'zustimmen');
    const b = vote('b', 'zustimmen');
    expect(() => tallyRelation(rel, [a, { ...b, order: a.order }], experts)).toThrow(RangeError);
    expect(() => tallyRelation(rel, [{ ...b, order: 0 }], experts)).toThrow(RangeError);
    expect(() => tallyRelation(rel, [], experts, { ...DRAFT_VOTING_POLICY, quorum: 0 })).toThrow(RangeError);
  });
});

describe('semantic vote validation', () => {
  it('checks required and complete citations for all three objection types', () => {
    for (const choice of ['ablehnen', 'alternative', 'eingrenzen'] as const) {
      expect(validateVote({ choice }, rel)).toContain('citation_required');
      expect(validateVote({ choice, citation: { ...cite, quellenstand: '2026-02-30' } }, rel)).toContain('citation_incomplete');
    }
    expect(validateVote({ choice: 'ablehnen', citation: { ...cite, fundstelle: '  ' } }, rel)).toEqual(['citation_incomplete']);
    expect(validateVote({ choice: 'zustimmen' }, rel)).toEqual([]);
    expect(validateVote({ choice: 'enthalten' }, rel)).toEqual([]);
  });

  it.each([
    '123D456789',
    ['Geburtsdatum', ['12', '03', '1990'].join('.')].join(': '),
    'Musterstraße 42',
    'Langer Muster Weg 7',
    'Kundennummer: 4711',
  ])('rejects suspected case data in comments and scope notes', text => {
    expect(validateVote({ choice: 'zustimmen', comment: text }, rel)).toEqual(['case_data_suspected']);
    expect(validateVote({ choice: 'eingrenzen', scopeNote: text, citation: cite }, rel)).toEqual(['case_data_suspected']);
  });

  it('reports suspected case data without returning its text in the tally', () => {
    const entry = vote('a', 'zustimmen', { comment: 'Musterstraße 42' });
    const result = tallyRelation(rel, [entry], experts);
    expect(result.invalid).toEqual([{ voteId: entry.vote.id, problems: ['case_data_suspected'] }]);
    expect(result.counted).toBe(0);
    expect(JSON.stringify(result)).not.toContain('Musterstraße 42');
  });
});
