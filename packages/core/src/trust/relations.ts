// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// SEM-08B: typed relations as trust-ledger records. An edge is asserted once and never edited; its state comes from
// reviews by admitted reviewers, revocation and supersession, all dated, so what was known on any day reproduces.
// Queries are one hop: no inverse or transitive edges are made up, nothing is merged by label, and the graph informs
// editors, reviewers and agents; it never decides for a person (docs/features/trust-ledger.md, principle 0).
import { foldLedger, isAdmitted, isCurrent, openDrift, type LedgerState } from './ledger.js';
import { relationIndex, type RelationConcept, type ResolvedReference } from '../knowledge/semanticRelations.js';
import type { RelationCandidate } from '../knowledge/semanticCandidates.js';
import type { AgentConsensusAssessment, AgentSupportedMatch } from '../knowledge/agentConsensus.js';
import type { PredicateDefinition, RelationApplicability, RelationAssertion, RelationNode, RelationReview, TrustRecord } from './records.js';
export type { PredicateDefinition };
type WithId<T> = T & { id: string };

/** The ids each endpoint kind may use: canonical concept ids (never raw aliases), normen.json keys, SEM-03 sources. */
export interface RelationReferences { concepts: ReadonlySet<string>; norms: ReadonlySet<string>; sources: ReadonlySet<string> }

export interface RelationProblem { record: string; problem: string }

/** A node as one string, `kind:id`; the form reports and edge keys use. */
export const nodeKey = (node: RelationNode) => `${node.kind}:${node.id}`;
/** Whether the endpoint names an id its kind may use. */
const isKnown = (references: RelationReferences, node: RelationNode) => (node.kind === 'concept' ? references.concepts : node.kind === 'norm' ? references.norms : references.sources).has(node.id);
/** The edge as a set of facts: a symmetric edge has the same key in both directions. */
const edgeKey = (assertion: RelationAssertion, predicate: PredicateDefinition | undefined) => {
  const ends = [nodeKey(assertion.subject), nodeKey(assertion.object)];
  if (predicate?.symmetric) ends.sort();
  return `${ends[0]} ${assertion.predicate} ${ends[1]}`;
};

/**
 * What the record's own content cannot show: the predicate exists, each endpoint has an allowed kind and a known id,
 * pinned sources exist, and no edge is asserted twice while both stand (a reversed symmetric edge is the same edge).
 */
export function validateRelations(records: readonly TrustRecord[], predicates: readonly PredicateDefinition[], references: RelationReferences): RelationProblem[] {
  const problems: RelationProblem[] = [];
  const byPredicate = new Map<string, PredicateDefinition>();
  for (const predicate of predicates) {
    if (byPredicate.has(predicate.id)) problems.push({ record: `predicate ${predicate.id}`, problem: 'duplicate predicate' });
    if (predicate.symmetric && [...predicate.subjectKinds].sort().join() !== [...predicate.objectKinds].sort().join()) problems.push({ record: `predicate ${predicate.id}`, problem: 'a symmetric predicate needs the same endpoint kinds on both ends' });
    byPredicate.set(predicate.id, predicate);
  }
  const state = foldLedger(records, '9999-12-31');
  const standing = new Map<string, string>();
  for (const assertion of state.assertions) {
    const fail = (problem: string) => problems.push({ record: assertion.id, problem });
    const predicate = byPredicate.get(assertion.predicate);
    if (!predicate) fail(`unknown predicate ${assertion.predicate}`);
    else {
      if (!predicate.subjectKinds.includes(assertion.subject.kind)) fail(`${assertion.predicate} does not take a ${assertion.subject.kind} as subject`);
      if (!predicate.objectKinds.includes(assertion.object.kind)) fail(`${assertion.predicate} does not take a ${assertion.object.kind} as object`);
    }
    for (const node of [assertion.subject, assertion.object]) if (!isKnown(references, node)) fail(`unknown ${node.kind} ${node.id} (canonical ids only)`);
    for (const pinned of assertion.sources) if (!references.sources.has(pinned.sourceId)) fail(`unknown source ${pinned.sourceId}`);
    if (!isCurrent(state, assertion.id)) continue;
    const key = edgeKey(assertion, predicate);
    const twin = standing.get(key);
    if (twin) fail(`asserts the same edge as ${twin}; supersede or revoke one of them`);
    else standing.set(key, assertion.id);
  }
  return problems;
}

/**
 * Edges the relation check refuses as of the state: they are left out of every reading of the graph and listed.
 * Problems of the predicate table and a twice-asserted edge are for `check:trust`; they do not hide an edge.
 */
export function refusedEdges(state: LedgerState, predicates: readonly PredicateDefinition[], references: RelationReferences): RelationProblem[] {
  return validateRelations([...state.records.values()], predicates, references).filter(problem => !problem.record.startsWith('predicate ') && !problem.problem.startsWith('asserts the same edge'));
}

export type RelationStatus = 'PROPOSED' | 'REVIEWED' | 'CHANGES_REQUESTED' | 'REJECTED' | 'SUPERSEDED' | 'REVOKED';

export interface RelationStateResult {
  status: RelationStatus;
  /** Admitted reviewers whose endorsement applies. */
  endorsedBy: string[];
  /** Pinned sources whose text changed since the edge was asserted: no review applies until it is asserted again. */
  changedSources: string[];
  /** Reviews that do not count, and why. */
  ignoredReviews: { id: string; reason: 'REVOKED' | 'SUPERSEDED' | 'REVIEWER_NOT_ADMITTED' | 'SOURCE_CHANGED' }[];
}

/**
 * The state of one edge as of the ledger state. Revoked or superseded edges say so; otherwise each reviewer counts
 * once with their latest review, an objection outweighs endorsements, and a review applies only while every pinned
 * source still has the digest it had when the edge was asserted.
 */
export function relationState(assertion: WithId<RelationAssertion>, state: LedgerState, currentDigest: (sourceId: string) => string | undefined, minReviewers = 1): RelationStateResult {
  const changedSources = assertion.sources.filter(pinned => currentDigest(pinned.sourceId) !== pinned.contentDigest).map(pinned => pinned.sourceId);
  const ignoredReviews: RelationStateResult['ignoredReviews'] = [];
  const latest = new Map<string, WithId<RelationReview>>();
  for (const review of state.relationReviews.filter(entry => entry.assertion === assertion.id)) {
    const reason = state.revoked.has(review.id) ? 'REVOKED' : state.supersededBy.has(review.id) ? 'SUPERSEDED'
      : !isAdmitted(state, review.actor.ref, 'relations', review.recordedAt) ? 'REVIEWER_NOT_ADMITTED' : changedSources.length ? 'SOURCE_CHANGED' : undefined;
    if (reason) ignoredReviews.push({ id: review.id, reason });
    else latest.set(review.actor.ref, review);
  }
  const reviews = [...latest.values()];
  const endorsedBy = reviews.filter(review => review.verdict === 'endorse').map(review => review.actor.ref).sort();
  const base = { endorsedBy, changedSources, ignoredReviews };
  if (state.revoked.has(assertion.id)) return { ...base, status: 'REVOKED' };
  if (state.supersededBy.has(assertion.id)) return { ...base, status: 'SUPERSEDED' };
  if (reviews.some(review => review.verdict === 'reject')) return { ...base, status: 'REJECTED' };
  if (reviews.some(review => review.verdict === 'needs_changes')) return { ...base, status: 'CHANGES_REQUESTED' };
  return { ...base, status: endorsedBy.length >= minReviewers ? 'REVIEWED' : 'PROPOSED' };
}

/** Whether the edge applies on a legal date; an unspecified time is unknown and never applies to a dated question. */
export function appliesOn(applicability: RelationApplicability, validAt: string | undefined): boolean {
  if (validAt === undefined) return true;
  switch (applicability.mode) {
    case 'unspecified': return false;
    case 'atemporal': return true;
    case 'open_ended': return applicability.from! <= validAt;
    case 'bounded': return applicability.from! <= validAt && validAt <= applicability.until!;
  }
}

export interface RelationQuery {
  node: RelationNode;
  /** The legal date asked about; without it, applicability is not checked. */
  validAt?: string;
  /** Editors and agents may ask for proposals and edges with requested changes; they are never presented as reviewed. */
  includeUnreviewed?: boolean;
  minReviewers?: number;
}

export interface RelationMatch {
  id: string;
  /** The stored direction; a symmetric edge found from its object is "incoming", never rewritten. */
  direction: 'outgoing' | 'incoming';
  predicate: string;
  other: RelationNode;
  status: RelationStatus;
  applicability: RelationApplicability;
  endorsedBy: string[];
  changedSources: string[];
  /** SEM-08F: pinned sources with an unanswered drift observation; the edge is to be re-checked against them. */
  driftSources: string[];
}

/**
 * One hop from a node, as of the ledger state (knowledge time) and `validAt` (valid time): reviewed edges, and on
 * request unreviewed ones, each with its state. Rejected, revoked and superseded edges are never returned. An edge the
 * relation check refuses is left out and listed, without hiding the others.
 */
export function queryRelations(state: LedgerState, predicates: readonly PredicateDefinition[], references: RelationReferences, currentDigest: (sourceId: string) => string | undefined, query: RelationQuery): { matches: RelationMatch[]; skipped: RelationProblem[] } {
  const skipped = refusedEdges(state, predicates, references);
  const invalid = new Set(skipped.map(problem => problem.record));
  const target = nodeKey(query.node);
  const drifting = new Set(openDrift(state, currentDigest).map(observation => observation.sourceId));
  const matches: RelationMatch[] = [];
  for (const assertion of state.assertions) {
    if (invalid.has(assertion.id)) continue;
    const direction = nodeKey(assertion.subject) === target ? 'outgoing' : nodeKey(assertion.object) === target ? 'incoming' : undefined;
    if (!direction || !appliesOn(assertion.applicability, query.validAt)) continue;
    const result = relationState(assertion, state, currentDigest, query.minReviewers);
    if (result.status === 'REJECTED' || result.status === 'REVOKED' || result.status === 'SUPERSEDED') continue;
    if (result.status !== 'REVIEWED' && !query.includeUnreviewed) continue;
    const driftSources = assertion.sources.filter(pinned => drifting.has(pinned.sourceId)).map(pinned => pinned.sourceId);
    matches.push({ id: assertion.id, direction, predicate: assertion.predicate, other: direction === 'outgoing' ? assertion.object : assertion.subject, status: result.status, applicability: assertion.applicability, endorsedBy: result.endorsedBy, changedSources: result.changedSources, driftSources });
  }
  return { matches: matches.sort((a, b) => a.predicate.localeCompare(b.predicate) || nodeKey(a.other).localeCompare(nodeKey(b.other)) || a.id.localeCompare(b.id)), skipped };
}

// ------------------------------------------------------------------------------------------- SEM-08E

/** The legacy untyped link as it resolves: a hint for editors and agents, never a typed or reviewed relation. */
export type UntypedLink = { target: string } & ResolvedReference;

export interface GraphView {
  /** The shared resolution rule (semanticRelations.ts): canonical id, else a unique raw id, never a guess. */
  resolve(reference: string): ResolvedReference;
  /** Typed edges one hop from a concept, as of the view's knowledge and valid time. */
  typed(conceptId: string): RelationMatch[];
  /** Four-model support, kept apart from admitted human reviews; no inferred edges. */
  supported(conceptId: string): AgentSupportedMatch[];
  /** The concept's legacy relatedConcepts, each with how it resolves. */
  untyped(concept: Pick<RelationConcept, 'relatedConcepts'>): UntypedLink[];
  /** Machine suggestions touching the concept (SEM-08I), best first, without pairs already asserted in the ledger. */
  suggested(conceptId: string, limit?: number): RelationCandidate[];
}

/**
 * One view of the graph for retrieval (SEM-04 assembler, agents): typed edges with their state and the legacy links
 * labelled as untyped hints, from the same ledger state and the same resolution rule everywhere.
 */
export function createGraphView(input: {
  concepts: readonly Pick<RelationConcept, 'id' | 'rawConceptId'>[];
  state: LedgerState;
  predicates: readonly PredicateDefinition[];
  references: RelationReferences;
  currentDigest: (sourceId: string) => string | undefined;
  validAt?: string;
  includeUnreviewed?: boolean;
  /** suggestRelations(...).candidates, separate from ledger edges, model support and legacy hints. */
  candidates?: readonly RelationCandidate[];
  consensus?: readonly AgentConsensusAssessment[];
}): GraphView {
  const index = relationIndex(input.concepts);
  const asserted = new Set(input.state.assertions.flatMap(a => [`${a.subject.id}|${a.object.id}`, `${a.object.id}|${a.subject.id}`]));
  const finished = new Set((input.consensus ?? []).filter(a => a.state === 'ALMOST_TRUE' || a.state === 'AGENT_REJECTED').map(a => a.taskKey));
  const open = (input.candidates ?? []).filter(c => !asserted.has(`${c.subject.id}|${c.object.id}`) && !finished.has(c.key));
  const hasDrift = openDrift(input.state, input.currentDigest).length > 0;
  const supported = (input.consensus ?? []).filter(a => {
    // The consensus file is data that a later run may mark as human-reviewed; the view says boolean, not only false.
    const flags: { humanReviewed: boolean } = a;
    if (hasDrift || a.state !== 'ALMOST_TRUE' || a.supportScore !== 0.8 || flags.humanReviewed !== false || !a.supportedPredicate || a.agreeing.length < 4 || new Set(a.agreeing).size !== a.agreeing.length) return false;
    const p = input.predicates.find(p => p.id === a.supportedPredicate);
    if (!p || !p.subjectKinds.includes(a.subject.kind) || !p.objectKinds.includes(a.object.kind)) return false;
    if (!isKnown(input.references, a.subject) || !isKnown(input.references, a.object)) return false;
    // A person's decision on the pair replaces model support for it: the same edge reviewed or rejected, or a reviewed
    // edge of another type between the same two nodes (a reviewer who says "the same concept" overrides "similar").
    return !input.state.assertions.some(edge => {
      const direct = nodeKey(edge.subject) === nodeKey(a.subject) && nodeKey(edge.object) === nodeKey(a.object);
      const reverse = nodeKey(edge.subject) === nodeKey(a.object) && nodeKey(edge.object) === nodeKey(a.subject);
      if (!direct && !(reverse && (p.symmetric || edge.predicate !== a.supportedPredicate))) return false;
      const status = relationState(edge, input.state, input.currentDigest).status;
      return edge.predicate === a.supportedPredicate ? status !== 'PROPOSED' : status === 'REVIEWED';
    });
  });
  return {
    resolve: reference => index.resolve(reference),
    typed: conceptId => queryRelations(input.state, input.predicates, input.references, input.currentDigest, { node: { kind: 'concept', id: conceptId }, validAt: input.validAt, includeUnreviewed: input.includeUnreviewed }).matches,
    supported: conceptId => supported.flatMap(a => {
      const direction = a.subject.kind === 'concept' && a.subject.id === conceptId ? 'outgoing' : a.object.kind === 'concept' && a.object.id === conceptId ? 'incoming' : undefined;
      if (!direction || !appliesOn(a.applicability, input.validAt)) return [];
      return [{ taskKey: a.taskKey, direction, predicate: a.supportedPredicate!, other: direction === 'outgoing' ? a.object : a.subject,
        status: 'ALMOST_TRUE', supportScore: 0.8, humanReviewed: false, validity: a.validity, applicability: a.applicability, reviewers: a.agreeing } satisfies AgentSupportedMatch];
    }),
    untyped: concept => concept.relatedConcepts.map(target => ({ target, ...index.resolve(target) })),
    suggested: (conceptId, limit = 5) => open.filter(c => c.subject.id === conceptId || c.object.id === conceptId).slice(0, limit),
  };
}
