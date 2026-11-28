// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import {
  checkVoteStore, DRAFT_VOTING_POLICY, relationDigest,
  type ExpertProfile, type ExpertVote, type VoteRelation,
} from '../src/index.js';

const citation = { fundstelle: '§ 66 Abs. 3 SGB I', quellenstand: '2026-11-23' };
const first: VoteRelation = {
  id: 'relation-first', s: 'concept:versagung', p: 'requires', o: 'concept:hinweis',
  applicability: { mode: 'unspecified' }, evidence: [citation],
};
const second: VoteRelation = { ...first, id: 'relation-second', o: 'concept:frist' };

function file(path: string, value: unknown) {
  return { path, text: JSON.stringify(value) };
}

function vote(id: string, expertId: string, changes: Partial<ExpertVote> = {}) {
  return file(id + '.json', {
    id, expertId, relationId: first.id, relationDigest: relationDigest(first),
    statement: 'test-v1', choice: 'zustimmen', ...changes,
  });
}

const expertFiles = [
  file('exp-a.json', { id: 'exp-a', role: 'sozialberatung', verified: true }),
  file('exp-b.json', { id: 'exp-b', role: 'wissenschaft', verified: true }),
  file('exp-c.json', { id: 'exp-c', role: 'anwaltschaft', verified: true }),
];

// The application injects strict schema validators. These fixture decoders
// distinguish the known test shapes while keeping this suite independent of Ajv.
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
function isExpert(value: unknown): value is ExpertProfile {
  return record(value) && typeof value.id === 'string' && typeof value.verified === 'boolean';
}
function isVote(value: unknown): value is ExpertVote {
  return record(value) && typeof value.id === 'string' && typeof value.relationId === 'string';
}

const inputs = {
  expertFiles, relations: [first, second], isExpert, isVote, policy: DRAFT_VOTING_POLICY,
};

describe('vote store snapshot', () => {
  it('uses supplied order instead of file order and tallies every relation', () => {
    const voteFiles = [
      vote('vote-b', 'exp-b'),
      vote('vote-z', 'exp-a'),
      vote('vote-aa', 'exp-a', { choice: 'ablehnen', citation }),
      vote('vote-c', 'exp-c'),
    ];
    const order = new Map([['vote-aa.json', 1], ['vote-b.json', 3], ['vote-c.json', 4], ['vote-z.json', 5]]);
    const result = checkVoteStore({ ...inputs, voteFiles, orderOf: path => order.get(path) });
    if (!result.ok) throw new Error('Expected a valid synthetic store');
    expect(result.orderedVotes.map(entry => entry.order)).toEqual([1, 3, 4, 5]);
    expect(result.tallies.get(first.id)?.status).toBe('fachlich_bestaetigt');
    expect(result.tallies.get(second.id)?.status).toBe('offen');
  });

  it('reports decoding, reference and history failures without reporting raw values', () => {
    const voteFiles = [
      { path: 'broken.json', text: '{malformed text' },
      file('wrong-shape.json', { fake: true }),
      vote('vote-unknown', 'exp-missing', { relationId: 'unlisted-relation' }),
      vote('vote-order', 'exp-a'),
    ];
    const result = checkVoteStore({
      ...inputs, voteFiles, orderOf: path => path === 'vote-order.json' ? undefined : 3,
    });
    expect(result).toEqual({
      ok: false,
      problems: [
        { path: 'broken.json', code: 'invalid_json' },
        { path: 'vote-order.json', code: 'missing_order' },
        { path: 'vote-unknown.json', code: 'unknown_expert' },
        { path: 'vote-unknown.json', code: 'unknown_relation' },
        { path: 'wrong-shape.json', code: 'schema_invalid' },
      ],
    });
  });

  it('checks superseded votes for case data and refuses ambiguous sequence assignments', () => {
    const voteFiles = [
      vote('vote-a', 'exp-a', { comment: 'Musterstraße 42' }),
      vote('vote-b', 'exp-a'),
      vote('vote-c', 'exp-c'),
    ];
    const history = new Map(voteFiles.map((entry, index) => [entry.path, index + 1]));
    expect(checkVoteStore({ ...inputs, voteFiles, orderOf: path => history.get(path) })).toEqual({
      ok: false,
      problems: [{ path: 'vote-a.json', code: 'vote_invalid', problems: ['case_data_suspected'] }],
    });
    const result = checkVoteStore({
      ...inputs, voteFiles, orderOf: path => path === 'vote-c.json' ? 0 : 2,
    });
    expect(result).toEqual({
      ok: false,
      problems: [
        { path: 'vote-a.json', code: 'vote_invalid', problems: ['case_data_suspected'] },
        { path: 'vote-b.json', code: 'duplicate_order' },
        { path: 'vote-c.json', code: 'invalid_order' },
      ],
    });
  });

  it('rejects duplicate IDs before using whichever file happens to come first', () => {
    const firstFile = vote('vote-a', 'exp-a');
    const twoFiles = [firstFile, { ...firstFile, path: 'vote-b.json' }];
    const result = checkVoteStore({ ...inputs, voteFiles: twoFiles, orderOf: () => 1 });
    expect(result).toEqual({ ok: false, problems: [{ path: 'vote-b.json', code: 'duplicate_id' }] });
  });
});
