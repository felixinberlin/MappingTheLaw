// SPDX-License-Identifier: Apache-2.0
// SEM-08F: when a legal source changes, which typed relations and which concept explanations are to be re-read, for
// which legal dates, and why. A source reaches the graph in three ways only: a claim mapped to it, the norm it is the
// text of, and an edge that pins it. From there review need travels along typed edges whose predicate is declared to
// carry it, in the declared direction, and nowhere else: never across related_to, never along an untyped or ambiguous
// link. Every selected item keeps each reason it was selected for, so the list can be explained line by line.
// Advisory: this selects work for editors and reviewers. It changes no record and gates nothing a person does.
import { relationIndex, type RelationConcept } from '../knowledge/semanticRelations.js';
import type { LedgerState } from './ledger.js';
import type { PredicateDefinition, RelationApplicability, RelationAssertion } from './records.js';
import { nodeKey, refusedEdges, relationState, type RelationProblem, type RelationReferences, type RelationStatus } from './relations.js';

/** Which end hands the need for review to the other; `none` keeps a change where it is. */
/** Lookup by predicate id; an id without an entry is undeclared. */
export type PropagationTable = Readonly<Record<string, PropagationRule | undefined>>;

export type PropagationDirection = 'subject_to_object' | 'object_to_subject' | 'both' | 'none';
export interface PropagationRule { carries: PropagationDirection; reason: string }

/**
 * The one table of what carries a review need. It lives here and not in predicates.json because the four-model round
 * pins that file by SHA-256 (AGENTS.md); `core/test/trustPropagation.test.ts` fails when a predicate has no entry.
 * A predicate missing here carries nothing and is reported as undeclared (fail-closed). Carrying a review need is not
 * an inference of fact: no edge is created and no statement about the neighbour is made.
 * Proposed 10 November 2026 (editorial judgment, not a statement of law); change an entry only with a reason.
 */
export const REVIEW_PROPAGATION: Readonly<Record<string, PropagationRule>> = {
  governed_by: { carries: 'object_to_subject', reason: 'the concept is explained from this norm' },
  requires: { carries: 'object_to_subject', reason: 'the subject depends on the object as a precondition' },
  evidence_for: { carries: 'object_to_subject', reason: 'what a proof has to show follows the fact it proves' },
  exception_to: { carries: 'object_to_subject', reason: 'what constitutes an exception depends on the rule or breach it excludes' },
  part_of: { carries: 'subject_to_object', reason: 'a whole is described through its parts' },
  broader_than: { carries: 'subject_to_object', reason: 'a narrower concept inherits the scope of the broader one' },
  triggers: { carries: 'subject_to_object', reason: 'when the triggered process starts depends on the trigger' },
  exact_match: { carries: 'both', reason: 'both entries denote the same concept' },
  related_to: { carries: 'none', reason: 'a weak association states no dependency' },
  close_match: { carries: 'none', reason: 'similarity is not dependency' },
  supersedes: { carries: 'none', reason: 'an older and a newer version are each read against their own period' },
  identifies: { carries: 'none', reason: 'a number names its object and says nothing about rights or duties' },
  asks_for: { carries: 'none', reason: 'a form asking for a proof says nothing about the law behind either' },
};

/** Legal dates, both ends inclusive; null is open on that side. */
export interface DatePeriod { from: string | null; until: string | null }

export type ImpactUncertainty =
  /** Nobody recorded from when the changed text applies: every legal date may be concerned. */
  | 'CHANGE_DATE_UNKNOWN'
  /** The carrying edge has no recorded period (`unspecified`): unknown, neither always nor never. */
  | 'EDGE_APPLICABILITY_UNKNOWN'
  /** The carrying edge is a proposal no admitted reviewer endorsed (only with `includeUnreviewed`). */
  | 'EDGE_UNREVIEWED';

export type ImpactCause = 'CLAIM_RESTS_ON_SOURCE' | 'SOURCE_IS_NORM_TEXT' | 'EDGE_PINS_SOURCE' | 'CARRIED_BY_EDGE';

export interface ImpactReason {
  cause: ImpactCause;
  /** The changed source this reason goes back to. */
  sourceId: string;
  /** Steps from the source: 0 for the three direct ways in, +1 per carrying edge. */
  depth: number;
  /** The legal dates concerned; null on an edge whose own period ends before the change (only its pin is outdated). */
  period: DatePeriod | null;
  uncertain: ImpactUncertainty[];
  /** For CARRIED_BY_EDGE: the edge, its predicate, and the already selected node (or pinned edge) it came from. */
  edge?: string;
  predicate?: string;
  from?: string;
}

export interface ImpactItem {
  kind: 'concept' | 'norm' | 'edge';
  id: string;
  /** For an edge: what it says, so the list reads without a lookup. */
  statement?: string;
  depth: number;
  reasons: ImpactReason[];
}

export type NotFollowedReason =
  | 'NON_PROPAGATING_PREDICATE' | 'UNDECLARED_PREDICATE' | 'AGAINST_DIRECTION' | 'UNREVIEWED_EDGE'
  | 'OUTSIDE_EDGE_PERIOD' | 'TARGET_NOT_IN_FORCE' | 'DEPTH_LIMIT' | 'UNTYPED_LINK' | 'AMBIGUOUS_LINK' | 'UNRESOLVED_LINK';

/** A link at a selected node that was looked at and deliberately not used; the neighbour is not selected through it. */
export interface NotFollowed { from: string; to: string; reason: NotFollowedReason; edge?: string; predicate?: string }

export interface SourceChangeEvent {
  sourceId: string;
  /** From when the changed text applies (valid time). `unspecified` when unknown; `atemporal` for a correction of the
   * recorded excerpt, which concerns every date. */
  period: RelationApplicability;
}

export type ImpactConcept = Pick<RelationConcept, 'id' | 'rawConceptId' | 'relatedConcepts' | 'temporalValidity'>;

export interface DriftImpactInput {
  /** The ledger as of its knowledge time; a later record does not exist for this report. */
  state: LedgerState;
  predicates: readonly PredicateDefinition[];
  references: RelationReferences;
  currentDigest: (sourceId: string) => string | undefined;
  changes: readonly SourceChangeEvent[];
  concepts: readonly ImpactConcept[];
  claimMappings: readonly { conceptId: string; sourceId: string }[];
  /** The normen.json key a source is the text of, if any. */
  normOfSource: (sourceId: string) => string | undefined;
  rules?: PropagationTable;
  /** Carrying edges followed at most (default 3, 0–6). */
  maxDepth?: number;
  /** Also follow proposals, each marked EDGE_UNREVIEWED; by default they are listed as not followed. */
  includeUnreviewed?: boolean;
}

export interface DriftImpactReport {
  format: 'trust-drift-impact-v1';
  knownAt: string;
  maxDepth: number;
  changes: SourceChangeEvent[];
  items: ImpactItem[];
  notFollowed: NotFollowed[];
  /** Changed sources the registry does not know: nothing can be traced from them. */
  unknownSources: string[];
  /** Edges the relation check refuses; they carry nothing. */
  skipped: RelationProblem[];
  /** False when something could hide further impact: an unknown source, an ambiguous or unresolved link at a selected
   * concept, an undeclared predicate, a refused edge or the depth limit. The list is then useful, not exhaustive. */
  complete: boolean;
}

const MIN = '0000-01-01', MAX = '9999-12-31';
interface Span { from: string; until: string }
const spanOf = (period: RelationApplicability): Span => ({ from: period.from ?? MIN, until: period.until ?? MAX });
const meet = (a: Span, b: Span): Span | undefined => {
  const from = a.from > b.from ? a.from : b.from, until = a.until < b.until ? a.until : b.until;
  return from <= until ? { from, until } : undefined;
};
const toPeriod = (span: Span): DatePeriod => ({ from: span.from === MIN ? null : span.from, until: span.until === MAX ? null : span.until });
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

interface Edge { assertion: RelationAssertion & { id: string }; status: RelationStatus; subject: string; object: string }
interface Visit { node: string; span: Span; uncertain: ImpactUncertainty[]; depth: number; sourceId: string }

interface Trace {
  input: DriftImpactInput;
  rules: PropagationTable;
  maxDepth: number;
  edges: Edge[];
  incident: Map<string, Edge[]>;
  conceptSpan: Map<string, Span>;
  items: Map<string, ImpactItem>;
  notFollowed: Map<string, NotFollowed>;
  queue: Visit[];
  /** What was already expanded per node, so a cycle ends and a wider period is still followed. */
  expanded: Map<string, Visit[]>;
}

/**
 * Standing edges with the state they had before this change: a review bound to the old text of a changed source
 * still tells us the edge was endorsed, which is what decides whether it carried anything.
 */
function standingEdges(input: DriftImpactInput, changed: ReadonlySet<string>, invalid: ReadonlySet<string>): Edge[] {
  const edges: Edge[] = [];
  for (const assertion of input.state.assertions) {
    if (invalid.has(assertion.id)) continue;
    const before = (sourceId: string) => (changed.has(sourceId) ? assertion.sources.find(pinned => pinned.sourceId === sourceId)?.contentDigest : undefined) ?? input.currentDigest(sourceId);
    const status = relationState(assertion, input.state, before).status;
    if (status === 'REJECTED' || status === 'REVOKED' || status === 'SUPERSEDED') continue;
    edges.push({ assertion, status, subject: nodeKey(assertion.subject), object: nodeKey(assertion.object) });
  }
  return edges.sort((a, b) => order(a.assertion.id, b.assertion.id));
}

function addReason(trace: Trace, kind: ImpactItem['kind'], id: string, reason: ImpactReason, statement?: string) {
  const key = `${kind}:${id}`;
  const item = trace.items.get(key) ?? { kind, id, ...(statement ? { statement } : {}), depth: reason.depth, reasons: [] };
  const same = JSON.stringify(reason);
  if (!item.reasons.some(existing => JSON.stringify(existing) === same)) item.reasons.push(reason);
  item.depth = Math.min(item.depth, reason.depth);
  trace.items.set(key, item);
}

function skip(trace: Trace, entry: NotFollowed) {
  trace.notFollowed.set(`${entry.from}|${entry.to}|${entry.reason}|${entry.edge ?? ''}`, entry);
}

/** Selects a node for a period and queues it, unless an earlier visit already covered these dates as certainly. */
function reach(trace: Trace, target: string, visit: Omit<Visit, 'node'>, reason: Omit<ImpactReason, 'depth' | 'period' | 'uncertain' | 'sourceId'>, via: { from: string; edge?: string; predicate?: string }) {
  const kind = target.startsWith('norm:') ? 'norm' : 'concept';
  const id = target.slice(kind.length + 1);
  // A concept that was no longer in force when the change began is read against the old text: not selected.
  const span = meet(visit.span, trace.conceptSpan.get(target) ?? { from: MIN, until: MAX });
  if (!span) return skip(trace, { ...via, to: target, reason: 'TARGET_NOT_IN_FORCE' });
  if (visit.depth > trace.maxDepth) return skip(trace, { ...via, to: target, reason: 'DEPTH_LIMIT' });
  const uncertain = [...new Set(visit.uncertain)].sort();
  addReason(trace, kind, id, { ...reason, sourceId: visit.sourceId, depth: visit.depth, period: toPeriod(span), uncertain });
  const seen = trace.expanded.get(target) ?? [];
  if (seen.some(old => old.span.from <= span.from && old.span.until >= span.until && old.uncertain.every(code => uncertain.includes(code)))) return;
  const next: Visit = { node: target, span, uncertain, depth: visit.depth, sourceId: visit.sourceId };
  trace.expanded.set(target, [...seen, next]);
  trace.queue.push(next);
}

/**
 * One edge seen from a selected node (or from itself, when it pins the changed source): hand the review need to the
 * end the predicate's rule names, clipped to the edge's own period, or record why it was not handed on.
 */
function carry(trace: Trace, edge: Edge, origin: { from: string; ends: string[] }, visit: Omit<Visit, 'node'>) {
  const { assertion } = edge;
  const rule = trace.rules[assertion.predicate];
  const base = { from: origin.from, edge: assertion.id, predicate: assertion.predicate };
  const targets = [
    { to: edge.object, allowed: origin.ends.includes(edge.subject) && (rule?.carries === 'subject_to_object' || rule?.carries === 'both') },
    { to: edge.subject, allowed: origin.ends.includes(edge.object) && (rule?.carries === 'object_to_subject' || rule?.carries === 'both') },
  ].filter(target => target.to !== origin.from);
  for (const target of targets) {
    if (!rule) { skip(trace, { ...base, to: target.to, reason: 'UNDECLARED_PREDICATE' }); continue; }
    if (rule.carries === 'none') { skip(trace, { ...base, to: target.to, reason: 'NON_PROPAGATING_PREDICATE' }); continue; }
    if (!target.allowed) { skip(trace, { ...base, to: target.to, reason: 'AGAINST_DIRECTION' }); continue; }
    const uncertain = [...visit.uncertain];
    if (edge.status !== 'REVIEWED') {
      if (!trace.input.includeUnreviewed) { skip(trace, { ...base, to: target.to, reason: 'UNREVIEWED_EDGE' }); continue; }
      uncertain.push('EDGE_UNREVIEWED');
    }
    // Unknown period: followed, labelled, never treated as "always" or silently dropped (SEM-08E).
    if (assertion.applicability.mode === 'unspecified') uncertain.push('EDGE_APPLICABILITY_UNKNOWN');
    const span = meet(visit.span, spanOf(assertion.applicability));
    if (!span) { skip(trace, { ...base, to: target.to, reason: 'OUTSIDE_EDGE_PERIOD' }); continue; }
    reach(trace, target.to, { span, uncertain, depth: visit.depth + 1, sourceId: visit.sourceId }, { cause: 'CARRIED_BY_EDGE', ...base }, base);
  }
}

/** The three ways a changed source enters the graph: claims mapped to it, the norm it is the text of, edges pinning it. */
function seed(trace: Trace, change: SourceChangeEvent) {
  const { input } = trace;
  const source = `source:${change.sourceId}`;
  const span = spanOf(change.period);
  const uncertain: ImpactUncertainty[] = change.period.mode === 'unspecified' ? ['CHANGE_DATE_UNKNOWN'] : [];
  const start = { span, uncertain, depth: 0, sourceId: change.sourceId };
  for (const conceptId of [...new Set(input.claimMappings.filter(mapping => mapping.sourceId === change.sourceId).map(mapping => mapping.conceptId))].sort()) {
    if (input.references.concepts.has(conceptId)) reach(trace, `concept:${conceptId}`, start, { cause: 'CLAIM_RESTS_ON_SOURCE' }, { from: source });
  }
  const norm = input.normOfSource(change.sourceId);
  if (norm !== undefined && input.references.norms.has(norm)) reach(trace, `norm:${norm}`, start, { cause: 'SOURCE_IS_NORM_TEXT' }, { from: source });
  for (const edge of trace.edges) {
    const { assertion } = edge;
    if (!assertion.sources.some(pinned => pinned.sourceId === change.sourceId)) continue;
    // Reviews are bound to the pinned text, so the edge is always re-read; which legal dates that concerns depends on
    // its own period. An edge about a period that ended before the change needs a new pin only and carries nothing.
    const own = meet(span, spanOf(assertion.applicability));
    const edgeUncertain = assertion.applicability.mode === 'unspecified' ? [...uncertain, 'EDGE_APPLICABILITY_UNKNOWN' as const] : uncertain;
    addReason(trace, 'edge', assertion.id, { cause: 'EDGE_PINS_SOURCE', sourceId: change.sourceId, depth: 0, period: own ? toPeriod(own) : null, uncertain: [...new Set(edgeUncertain)].sort() },
      `${edge.subject} ${assertion.predicate} ${edge.object}`);
    if (own) carry(trace, edge, { from: `edge:${assertion.id}`, ends: [edge.subject, edge.object] }, start);
  }
}

/** Legacy untyped links at selected concepts: never followed; listed, so nobody takes the list for the whole graph. */
function untypedLinks(trace: Trace) {
  const index = relationIndex(trace.input.concepts);
  const typed = new Set(trace.edges.flatMap(edge => [`${edge.subject}|${edge.object}`, `${edge.object}|${edge.subject}`]));
  for (const concept of trace.input.concepts) {
    const from = `concept:${concept.id}`;
    for (const reference of concept.relatedConcepts) {
      const resolved = index.resolve(reference);
      if (resolved.kind !== 'resolved') {
        if (trace.items.has(from)) skip(trace, { from, to: `raw:${reference}`, reason: resolved.kind === 'ambiguous' ? 'AMBIGUOUS_LINK' : 'UNRESOLVED_LINK' });
        continue;
      }
      const to = `concept:${resolved.id}`;
      if (from === to || typed.has(`${from}|${to}`)) continue;
      // relatedConcepts points at what a concept builds on (semanticImpact.ts), so the hint runs from target to holder.
      if (trace.items.has(to) && !trace.items.has(from)) skip(trace, { from: to, to: from, reason: 'UNTYPED_LINK' });
    }
  }
}

/**
 * Traces changed sources through the typed graph. Breadth-first, so each item's depth is its shortest path; a node is
 * expanded again only for dates (or a certainty) no earlier visit covered, which ends every cycle. Deterministic for
 * any order of records, concepts and changes.
 */
export function traceSourceChanges(input: DriftImpactInput): DriftImpactReport {
  const maxDepth = input.maxDepth ?? 3;
  if (!Number.isInteger(maxDepth) || maxDepth < 0 || maxDepth > 6) throw new Error('maxDepth must be an integer between 0 and 6');
  const changes = [...input.changes].sort((a, b) => order(a.sourceId, b.sourceId));
  if (new Set(changes.map(change => change.sourceId)).size !== changes.length) throw new Error('A source is listed twice; give one period per changed source');
  const skipped = refusedEdges(input.state, input.predicates, input.references);
  const edges = standingEdges(input, new Set(changes.map(change => change.sourceId)), new Set(skipped.map(problem => problem.record)));
  const incident = new Map<string, Edge[]>();
  for (const edge of edges) for (const end of new Set([edge.subject, edge.object])) incident.set(end, [...(incident.get(end) ?? []), edge]);
  const conceptSpan = new Map(input.concepts.map(concept => [`concept:${concept.id}`, { from: concept.temporalValidity?.effectiveFrom ?? MIN, until: concept.temporalValidity?.effectiveUntil ?? MAX }]));
  const trace: Trace = { input, rules: input.rules ?? REVIEW_PROPAGATION, maxDepth, edges, incident, conceptSpan, items: new Map(), notFollowed: new Map(), queue: [], expanded: new Map() };

  const unknownSources = changes.filter(change => !input.references.sources.has(change.sourceId)).map(change => change.sourceId);
  for (const change of changes) if (!unknownSources.includes(change.sourceId)) seed(trace, change);
  for (let offset = 0; offset < trace.queue.length; offset++) {
    const visit = trace.queue[offset];
    for (const edge of incident.get(visit.node) ?? []) carry(trace, edge, { from: visit.node, ends: [visit.node] }, visit);
  }
  untypedLinks(trace);

  const items = [...trace.items.values()].map(item => ({ ...item, reasons: [...item.reasons].sort((a, b) => a.depth - b.depth || order(JSON.stringify(a), JSON.stringify(b))) }))
    .sort((a, b) => a.depth - b.depth || order(a.kind, b.kind) || order(a.id, b.id));
  // A refused link to a node that is selected anyway explains nothing (mostly the way back to where the need came
  // from); only a depth cut is kept, because the cut visit may have concerned other dates.
  const notFollowed = [...trace.notFollowed.values()].filter(entry => entry.reason === 'DEPTH_LIMIT' || !trace.items.has(entry.to)).sort((a, b) => order(a.from, b.from) || order(a.to, b.to) || order(a.reason, b.reason) || order(a.edge ?? '', b.edge ?? ''));
  const hides: NotFollowedReason[] = ['UNDECLARED_PREDICATE', 'DEPTH_LIMIT', 'AMBIGUOUS_LINK', 'UNRESOLVED_LINK'];
  return {
    format: 'trust-drift-impact-v1', knownAt: input.state.knownAt, maxDepth, changes, items, notFollowed, unknownSources, skipped,
    complete: unknownSources.length === 0 && skipped.length === 0 && !notFollowed.some(entry => hides.includes(entry.reason)),
  };
}

/**
 * Whether an item is to be re-read for one legal date, e.g. the date of an older letter: `yes` when a certain reason
 * covers the date, `unknown` when only an uncertain one does, `no` when the date lies outside every reason's period
 * (the letter is read against the text as it was, which this change does not touch).
 */
export function reviewNeededOn(item: ImpactItem, date: string): 'yes' | 'no' | 'unknown' {
  const covering = item.reasons.filter(reason => reason.period !== null && (reason.period.from ?? MIN) <= date && date <= (reason.period.until ?? MAX));
  if (covering.some(reason => reason.uncertain.length === 0)) return 'yes';
  return covering.length ? 'unknown' : 'no';
}

const periodText = (period: DatePeriod | null) => period === null ? 'no legal date (its period ended before the change; only the pinned text is outdated)'
  : period.from === null && period.until === null ? 'every date' : period.until === null ? `dates from ${period.from}` : period.from === null ? `dates until ${period.until}` : `dates ${period.from} to ${period.until}`;

const DOUBT: Record<ImpactUncertainty, string> = {
  CHANGE_DATE_UNKNOWN: 'from when the changed text applies is not recorded',
  EDGE_APPLICABILITY_UNKNOWN: 'the relation has no recorded period',
  EDGE_UNREVIEWED: 'the relation is an unreviewed proposal',
};

/** One sentence per reason: why this item is on the list, for which dates and how sure that is. */
export function explainImpact(item: ImpactItem, rules: PropagationTable = REVIEW_PROPAGATION): string[] {
  return item.reasons.map(reason => {
    const why = reason.cause === 'CLAIM_RESTS_ON_SOURCE' ? `a claim of this concept is mapped to ${reason.sourceId}`
      : reason.cause === 'SOURCE_IS_NORM_TEXT' ? `${reason.sourceId} is the recorded text of this norm`
      : reason.cause === 'EDGE_PINS_SOURCE' ? `this relation pins ${reason.sourceId}, and a review counts only for the pinned text`
      : `${reason.from} is under review and ${reason.predicate} (${reason.edge!.slice(0, 12)}) carries that here: ${rules[reason.predicate!]?.reason ?? 'declared to carry'}; changed source ${reason.sourceId}`;
    const doubt = reason.uncertain.length ? `; uncertain: ${reason.uncertain.map(code => DOUBT[code]).join(', ')}` : '';
    return `${why}; ${periodText(reason.period)}${doubt} (step ${reason.depth})`;
  });
}
