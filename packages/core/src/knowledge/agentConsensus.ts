// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Model consensus is a provisional property of an exact edge, never human approval or a probability.
import { digestOf } from '../trust/hash.js';
import { isIsoDate, type PredicateDefinition, type RelationApplicability, type RelationNode } from '../trust/records.js';

export interface ConsensusTask {
  key: string;
  predicate: string;
  subject: RelationNode & Record<string, unknown>;
  object: RelationNode & Record<string, unknown>;
}
export interface AgentVote {
  key: string;
  entscheidung: string;
  gilt: string;
  sicherheit: 'hoch' | 'mittel' | 'niedrig';
  notiz: string;
}
export interface AgentOpinion { reviewer: string; decisions: readonly AgentVote[] }
export type ConsensusState = 'ALMOST_TRUE' | 'AGENT_REJECTED' | 'DISPUTED' | 'INCOMPLETE' | 'UNCERTAIN' | 'STALE';
export interface AgentConsensusAssessment {
  taskKey: string;
  subject: RelationNode;
  object: RelationNode;
  proposedPredicate: string;
  supportedPredicate: string | null;
  state: ConsensusState;
  /** A conventional review-support tier, never calibrated likelihood; only four matching positive votes can yield 0.8. */
  supportScore: 0.8 | null;
  humanReviewed: false;
  missingReviewers: string[];
  validity: 'agreed' | 'unknown' | 'disputed';
  applicability: RelationApplicability;
  endpointDigests: { subject: string; object: string };
  votes: (AgentVote & { reviewer: string })[];
  /** The reviewers whose answer is the result (at least four when the task is decided); a fifth, differing vote stays in `votes`. */
  agreeing: string[];
}
export interface AgentConsensusArtifact {
  format: 'semantic-agent-consensus-v1';
  inputDigest: string;
  knownAt: string;
  requiredReviewers: string[];
  assessments: AgentConsensusAssessment[];
}

/** The task export's exact fields: adding a reviewed word to a definition invalidates its support. */
export function consensusConceptSnapshot(c: { id: string; labelDe?: string; definitionDe?: string; category?: string; procedureStage?: string; legalReferences?: readonly string[]; recognitionPhrasesDe?: readonly string[] }): ConsensusTask['subject'] {
  return { kind: 'concept', id: c.id, label: c.labelDe ?? null, definition: c.definitionDe ?? null, category: c.category ?? null,
    stage: c.procedureStage ?? null, refs: c.legalReferences ?? [], phrases: (c.recognitionPhrasesDe ?? []).slice(0, 5) };
}
export const consensusNormSnapshot = (n: { key: string; title: string; quote: string | null }): ConsensusTask['subject'] =>
  ({ kind: 'norm', id: n.key, title: n.title, quote: n.quote });
const nodeOnly = (n: RelationNode): RelationNode => ({ kind: n.kind, id: n.id });

/** How many reviewers must give the same answer. With four reviewers that is all of them; with five, one may differ
 *  or be missing (Félix, 9 and 10 November 2026: four agreeing models are enough, and the fifth opinion counts too). */
export const AGREEMENT = 4;
export const MAX_REVIEWERS = 2 * AGREEMENT - 1;

/** Four matching answers decide; no propagation, transitive inference, synonym merge or human-review record is created here. */
export function assessAgentConsensus(input: {
  tasks: readonly ConsensusTask[];
  opinions: readonly AgentOpinion[];
  requiredReviewers: readonly string[];
  predicates: readonly PredicateDefinition[];
  currentNode: (node: RelationNode) => ConsensusTask['subject'] | undefined;
}): AgentConsensusAssessment[] {
  const required = [...input.requiredReviewers];
  if (required.length < AGREEMENT || required.length > MAX_REVIEWERS || new Set(required).size !== required.length) throw new Error('Four to seven distinct model reviewers are required');
  const predicates = new Map(input.predicates.map(p => [p.id, p]));
  const tasks = new Map(input.tasks.map(t => [t.key, t]));
  if (tasks.size !== input.tasks.length) throw new Error('Duplicate task key');
  const opinions = new Map<string, Map<string, AgentVote>>();
  for (const opinion of input.opinions) {
    if (!required.includes(opinion.reviewer) || opinions.has(opinion.reviewer)) throw new Error('Unknown or duplicate model reviewer');
    const rows = new Map<string, AgentVote>();
    for (const vote of opinion.decisions) {
      const task = tasks.get(vote.key);
      if (!task || rows.has(vote.key)) throw new Error('Unknown or duplicate decision key');
      const other = /^anders: ([a-z_]+)$/.exec(vote.entscheidung);
      if (!['ja', 'nein'].includes(vote.entscheidung) && !(other && predicates.has(other[1]))) throw new Error('Invalid model answer');
      if (!['hoch', 'mittel', 'niedrig'].includes(vote.sicherheit) || typeof vote.notiz !== 'string' || !vote.notiz.trim()) throw new Error('Missing model rationale or confidence');
      if (vote.gilt !== '' && vote.gilt !== 'immer' && !isIsoDate(vote.gilt)) throw new Error('Invalid model validity');
      if (vote.entscheidung === 'nein' && vote.gilt !== '') throw new Error('Rejected relation cannot declare validity');
      if (other && (!predicates.get(other[1])!.subjectKinds.includes(task.subject.kind) || !predicates.get(other[1])!.objectKinds.includes(task.object.kind))) throw new Error('Alternative predicate has invalid endpoint kinds');
      rows.set(vote.key, vote);
    }
    opinions.set(opinion.reviewer, rows);
  }
  return input.tasks.map(task => {
    const predicate = predicates.get(task.predicate);
    if (!predicate || !predicate.subjectKinds.includes(task.subject.kind) || !predicate.objectKinds.includes(task.object.kind) || task.subject.id === task.object.id) throw new Error('Invalid task relation');
    const votes = required.flatMap(reviewer => { const vote = opinions.get(reviewer)?.get(task.key); return vote ? [{ ...vote, reviewer }] : []; });
    const missingReviewers = required.filter(reviewer => !opinions.get(reviewer)?.has(task.key));
    const effective = votes.map(v => v.entscheidung === 'nein' ? null : v.entscheidung === 'ja' ? task.predicate : v.entscheidung.slice('anders: '.length));
    // The answer at least four reviewers share, if there is one (two such answers are impossible among five votes).
    const shared = [...new Set(effective)].find(answer => effective.filter(other => other === answer).length >= AGREEMENT);
    const same = shared !== undefined;
    const agreed = same ? votes.filter((_, n) => effective[n] === shared) : [];
    const supportedPredicate = same ? shared : null;
    // Validity is what the agreeing reviewers say about dates; a differing fifth vote does not speak for the result.
    const validity = same && agreed.every(v => v.gilt === agreed[0].gilt) ? agreed[0].gilt ? 'agreed' : 'unknown' : 'disputed';
    const applicability: RelationApplicability = validity !== 'agreed' ? { mode: 'unspecified', from: null, until: null }
      : agreed[0].gilt === 'immer' ? { mode: 'atemporal', from: null, until: null } : { mode: 'open_ended', from: agreed[0].gilt, until: null };
    const endpointDigests = { subject: digestOf(task.subject), object: digestOf(task.object) };
    const currentSubject = input.currentNode(task.subject), currentObject = input.currentNode(task.object);
    const stale = !currentSubject || !currentObject || digestOf(currentSubject) !== endpointDigests.subject || digestOf(currentObject) !== endpointDigests.object;
    // A missing vote leaves a task open only while it could still change the result.
    const state: ConsensusState = stale ? 'STALE' : !same ? (missingReviewers.length ? 'INCOMPLETE' : 'DISPUTED')
      : agreed.some(v => v.sicherheit === 'niedrig') ? 'UNCERTAIN' : supportedPredicate === null ? 'AGENT_REJECTED' : 'ALMOST_TRUE';
    return { taskKey: task.key, subject: nodeOnly(task.subject), object: nodeOnly(task.object), proposedPredicate: task.predicate,
      supportedPredicate, state, supportScore: state === 'ALMOST_TRUE' ? 0.8 : null, humanReviewed: false,
      missingReviewers, validity, applicability, endpointDigests, votes, agreeing: agreed.map(v => v.reviewer) };
  });
}

export interface AgentSupportedMatch {
  taskKey: string;
  direction: 'outgoing' | 'incoming';
  predicate: string;
  other: RelationNode;
  status: 'ALMOST_TRUE';
  supportScore: 0.8;
  humanReviewed: false;
  validity: AgentConsensusAssessment['validity'];
  applicability: RelationApplicability;
  reviewers: string[];
}
