// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// What an edit costs in model votes, before it is saved (GW-04, docs/work-items/graph-workspaces.md).
// Rules come from the consensus round (docs/research/zweitmeinungen/bewertungsmodell.md): a vote holds only for the
// text the reviewers saw. Verified norm-entry changes stale only tasks with that norm endpoint; unknown file
// writes and global provenance/predicate changes remain blocked. Concept snapshot edits stale that concept's tasks. Same rule as
// assessAgentConsensus, so the preview and the rebuilt consensus never disagree. Pure: no files, no clock.
import { digestOf } from '../trust/hash.js';
import { consensusConceptSnapshot, type ConsensusState, type ConsensusTask } from './agentConsensus.js';

interface NormEntryDigests { before: Readonly<Record<string, string>>; after: Readonly<Record<string, string>> }

/** Full original entries only: additions have no prior votes; changed or removed original keys do. */
export const changedNormEntryKeys = ({ before, after }: NormEntryDigests): string[] =>
  Object.keys(before).filter(key => before[key] !== after[key]).sort();

type ConceptFields = Parameters<typeof consensusConceptSnapshot>[0];

export interface VoteCostInput {
  tasks: readonly ConsensusTask[];
  /** Repository paths pinned as the round basis (runde-*.json `basis[].file`). */
  basisFiles: readonly string[];
  /** Current state per task key; tasks already STALE lose nothing more. */
  currentStates?: ReadonlyMap<string, ConsensusState>;
  change: {
    /** Repository paths the edit writes. */
    files?: readonly string[];
    /** Full-record digests: authenticated round baseline and proposed registry. No data means unknown write cost. */
    normDigests?: NormEntryDigests;
    /** A concept edit: the module entry before and after. */
    concept?: { before: ConceptFields; after: ConceptFields };
  };
}

export interface VoteCost {
  /** True for global basis edits or a norm-file write whose proposed entries have not been supplied. */
  blocked: boolean;
  basisFilesTouched: string[];
  /** Concept snapshot fields that differ; norm changes are reported through staleTasks. */
  changedFields: string[];
  /** Tasks that would turn STALE; for blocked unknown writes this is a conservative upper bound. */
  staleTasks: { key: string; reason: 'basis' | 'concept' | 'norm' }[];
  /** Affected tasks already STALE before the edit (concept and/or norm), counted once. */
  alreadyStale: number;
  totalTasks: number;
}

const SNAPSHOT_FIELDS = ['label', 'definition', 'category', 'stage', 'refs', 'phrases'] as const;

export function voteCost(input: VoteCostInput): VoteCost {
  const { tasks, basisFiles, currentStates, change } = input;
  const live = (key: string) => currentStates?.get(key) !== 'STALE';
  const basisFilesTouched = (change.files ?? []).filter(file => basisFiles.includes(file)).sort();
  const base = { basisFilesTouched, totalTasks: tasks.length, changedFields: [] as string[], alreadyStale: 0 };
  const unknownBasis = basisFilesTouched.filter(file => file !== 'content/normen.json' || !change.normDigests);
  if (unknownBasis.length) {
    const staleTasks = tasks.filter(task => live(task.key)).map(task => ({ key: task.key, reason: 'basis' as const }));
    return { ...base, blocked: true, staleTasks, alreadyStale: tasks.length - staleTasks.length };
  }
  const normDigests = change.normDigests;
  const normKeys = new Set(normDigests ? changedNormEntryKeys(normDigests) : []);
  const normTasks = tasks.filter(task => [task.subject, task.object].some(node => node.kind === 'norm' && normKeys.has(node.id)));
  const normStale = normTasks.filter(task => live(task.key)).map(task => ({ key: task.key, reason: 'norm' as const }));
  const normAlready = normTasks.filter(task => !live(task.key)).length;
  if (!change.concept) return { ...base, blocked: false, staleTasks: normStale, alreadyStale: normAlready };
  const before = consensusConceptSnapshot(change.concept.before), after = consensusConceptSnapshot(change.concept.after);
  const changedFields = SNAPSHOT_FIELDS.filter(field => digestOf(before[field]) !== digestOf(after[field]));
  const id = change.concept.before.id;
  const onConcept = tasks.filter(task => [task.subject, task.object].some(node => node.kind === 'concept' && node.id === id));
  const staleTasks = changedFields.length ? onConcept.filter(task => live(task.key)).map(task => ({ key: task.key, reason: 'concept' as const })) : [];
  const combined = [...new Map([...normStale, ...staleTasks].map(task => [task.key, task])).values()];
  const affected = new Set([...normTasks, ...onConcept].map(task => task.key));
  return { ...base, blocked: false, changedFields, staleTasks: combined, alreadyStale: tasks.filter(task => affected.has(task.key) && !live(task.key)).length };
}
