// SPDX-License-Identifier: Apache-2.0
import {
  tallyRelation, validateVote,
  type ExpertProfile, type ExpertVote, type OrderedExpertVote, type Tally, type VoteProblem, type VotingPolicy,
} from './expertVoting.js';
import type { VoteRelation } from './relationDigest.js';

interface TextFile {
  path: string;
  text: string;
}

interface VoteStoreInputs {
  expertFiles: readonly TextFile[];
  voteFiles: readonly TextFile[];
  relations: readonly VoteRelation[];
  isExpert: (value: unknown) => value is ExpertProfile;
  isVote: (value: unknown) => value is ExpertVote;
  orderOf: (path: string) => number | undefined;
  policy: Readonly<VotingPolicy>;
}

type ProblemCode =
  | 'invalid_json'
  | 'schema_invalid'
  | 'duplicate_id'
  | 'unknown_expert'
  | 'unknown_relation'
  | 'missing_order'
  | 'invalid_order'
  | 'duplicate_order';

export type VoteStoreProblem =
  | { path: string; code: ProblemCode }
  | { path: string; code: 'vote_invalid'; problems: VoteProblem[] };

export type VoteStoreResult =
  | { ok: false; problems: VoteStoreProblem[] }
  | { ok: true; tallies: ReadonlyMap<string, Tally>; orderedVotes: readonly OrderedExpertVote[] };

function comparePaths(a: { path: string }, b: { path: string }): number {
  return a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
}

function readFiles<T extends { id: string }>(
  files: readonly TextFile[],
  check: (value: unknown) => value is T,
  problems: VoteStoreProblem[],
): { path: string; value: T }[] {
  const ids = new Set<string>();
  const parsed = [];
  const ordered = [...files].sort(comparePaths);
  for (const { path, text } of ordered) {
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      problems.push({ path, code: 'invalid_json' });
      continue;
    }
    if (!check(value)) {
      problems.push({ path, code: 'schema_invalid' });
      continue;
    }
    if (ids.has(value.id)) {
      problems.push({ path, code: 'duplicate_id' });
      continue;
    }
    ids.add(value.id);
    parsed.push({ path, value });
  }
  return parsed;
}

/** Check a snapshot of the draft vote store and tally only when every file passes. */
export function checkVoteStore(inputs: VoteStoreInputs): VoteStoreResult {
  const problems: VoteStoreProblem[] = [];
  const profiles = readFiles(inputs.expertFiles, inputs.isExpert, problems);
  const experts = Object.fromEntries(profiles.map(({ value }) => [value.id, value]));
  const relations = new Map(inputs.relations.map(relation => [relation.id, relation]));
  if (relations.size !== inputs.relations.length) throw new Error('Duplicate relation IDs in the graph.');

  const byRelation = new Map<string, OrderedExpertVote[]>();
  const orderedVotes: OrderedExpertVote[] = [];
  const used = new Set<number>();
  for (const { path, value: vote } of readFiles(inputs.voteFiles, inputs.isVote, problems)) {
    const relation = relations.get(vote.relationId);
    if (!Object.hasOwn(experts, vote.expertId)) problems.push({ path, code: 'unknown_expert' });
    if (!relation) {
      problems.push({ path, code: 'unknown_relation' });
    } else {
      const voteProblems = validateVote(vote, relation);
      if (voteProblems.length) problems.push({ path, code: 'vote_invalid', problems: voteProblems });
    }

    const order = inputs.orderOf(path);
    if (order === undefined) problems.push({ path, code: 'missing_order' });
    else if (!Number.isSafeInteger(order) || order < 1) problems.push({ path, code: 'invalid_order' });
    else if (used.has(order)) problems.push({ path, code: 'duplicate_order' });
    else {
      used.add(order);
      const ordered = { vote, order };
      orderedVotes.push(ordered);
      const group = byRelation.get(vote.relationId) ?? [];
      group.push(ordered);
      byRelation.set(vote.relationId, group);
    }
  }

  if (problems.length) return { ok: false, problems: problems.sort(comparePaths) };
  const tallies = new Map([...relations.keys()].sort().map(id => [
    id, tallyRelation(relations.get(id)!, byRelation.get(id) ?? [], experts, inputs.policy),
  ]));
  return { ok: true, tallies, orderedVotes: orderedVotes.sort((a, b) => a.order - b.order) };
}
