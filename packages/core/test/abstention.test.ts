// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import {
  assertKeinVersprechen, relationDigest, shouldAbstain, tallyRelation,
  type ExpertAssessment, type ExpertProfile, type ExpertVote, type OrderedExpertVote, type VoteRelation,
} from '../src/index.js';

const experts: Record<string, ExpertProfile> = {
  'exp-a': { id: 'exp-a', role: 'sozialberatung', verified: true },
  'exp-b': { id: 'exp-b', role: 'wissenschaft', verified: true },
  'exp-c': { id: 'exp-c', role: 'anwaltschaft', verified: true },
};

const cooperation: VoteRelation = {
  id: 'relation-cooperation',
  s: 'concept:versagung',
  p: 'requires',
  o: 'concept:schriftlicher-hinweis',
  applicability: { mode: 'unspecified' },
  evidence: [{ fundstelle: '§ 66 Abs. 3 SGB I', quellenstand: '2026-11-23' }],
};

function ballots(relation: VoteRelation, choices: readonly ExpertVote['choice'][]): OrderedExpertVote[] {
  const digest = relationDigest(relation);
  return choices.map((choice, i) => ({
    order: i + 1,
    vote: {
      id: 'vote-test-' + (i + 1),
      expertId: Object.keys(experts)[i]!,
      relationId: relation.id,
      relationDigest: digest,
      choice,
      statement: 'test-v1',
      citation: relation.evidence[0],
      ...(choice === 'eingrenzen' ? { scopeNote: 'Nur im beschriebenen Zeitraum.' } : {}),
    },
  }));
}

const approve = ['zustimmen', 'zustimmen', 'zustimmen'] as const;
const reject = ['ablehnen', 'ablehnen', 'zustimmen'] as const;

describe('abstention on the Mitwirkung fixture', () => {
  it.each([
    [[], 'offen'],
    [['zustimmen', 'zustimmen', 'ablehnen'], 'strittig'],
    [reject, 'fachlich_abgelehnt'],
    [['eingrenzen', 'eingrenzen', 'zustimmen'], 'korrektur_vorgeschlagen'],
  ] as const)('returns a reason for %j', (choices, reason) => {
    const tally = tallyRelation(cooperation, ballots(cooperation, choices), experts);
    const result = shouldAbstain(cooperation, tally);
    expect(result.abstain).toBe(true);
    if (!result.abstain) throw new Error('Expected abstention');
    expect(result.reason).toBe(reason);
    expect(result.message.length).toBeGreaterThan(0);
    expect(() => assertKeinVersprechen(result.message)).not.toThrow();
  });

  it('permits an answer after confirmation of the current relation', () => {
    const tally = tallyRelation(cooperation, ballots(cooperation, approve), experts);
    expect(shouldAbstain(cooperation, tally)).toEqual({ abstain: false });
  });

  it('requires an assessment of the exact relation and cited version', () => {
    const tally = tallyRelation(cooperation, ballots(cooperation, approve), experts);
    const other = { ...cooperation, id: 'other-relation' };
    const amended = {
      ...cooperation, evidence: [{ ...cooperation.evidence[0]!, quellenstand: '2027-01-01' }],
    };
    expect(shouldAbstain(other, tally)).toMatchObject({ abstain: true, reason: 'fachstatus_fehlt' });
    expect(shouldAbstain(amended, tally)).toMatchObject({ abstain: true, reason: 'fassung_geaendert' });
    const retallied = tallyRelation(amended, ballots(cooperation, approve), experts);
    expect(shouldAbstain(amended, retallied)).toMatchObject({ abstain: true, reason: 'offen' });
  });

  it('does not infer a confirmation from model scores or unknown assessment status', () => {
    const modelOnly = { ...cooperation, modelAssessment: { agree: 9, score: 1 } };
    expect(shouldAbstain(modelOnly)).toMatchObject({ abstain: true, reason: 'fachstatus_fehlt' });
    const unknown = {
      relationId: cooperation.id, relationDigest: relationDigest(cooperation), status: 'verified',
    } as unknown as ExpertAssessment;
    expect(shouldAbstain(cooperation, unknown)).toMatchObject({ abstain: true, reason: 'fachstatus_fehlt' });
  });
});

describe('the same rule for a synthetic Wohngeld graph', () => {
  it('distinguishes confirmations, missing votes, and rejections', () => {
    const relations: VoteRelation[] = ['antrag', 'nachweis', 'frist'].map(label => ({
      id: 'wohngeld-' + label,
      s: 'concept:wohngeld',
      p: 'related_to',
      o: 'concept:' + label,
      applicability: { mode: 'unspecified' },
      evidence: [{ fundstelle: 'Synthetischer Beleg für die Tests', quellenstand: '2026-11-23' }],
    }));
    const decisions = relations.map((relation, i) => {
      const choices = [approve, [], reject][i]!;
      return shouldAbstain(relation, tallyRelation(relation, ballots(relation, choices), experts));
    });
    expect(decisions).toMatchObject([
      { abstain: false },
      { abstain: true, reason: 'offen' },
      { abstain: true, reason: 'fachlich_abgelehnt' },
    ]);
  });
});
