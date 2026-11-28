// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// The trust ledger as of a date: which records exist then, which are revoked or superseded, who was an admitted
// reviewer, and every reference checked. Pure and deterministic; the order of the input does not matter.
import {
  checkRecord, type Conflict, type ConflictResolution, type DriftObservation, type FeedbackStep, type FixtureSignoff,
  type RelationAdjudication, type RelationAssertion, type RelationReview, type Revocation, type ReviewDecision, type ReviewerAdmission, type ReviewScope, type TrustRecord,
} from './records.js';

type WithId<T> = T & { id: string };

export interface LedgerProblem { record: string; problem: string }

export interface LedgerState {
  /** Knowledge time: the ledger as the project knew it at the end of this day. */
  knownAt: string;
  /** Records dated on or before knownAt, by id. */
  records: Map<string, TrustRecord>;
  revoked: Map<string, WithId<Revocation>>;
  /** Superseded id → the record that replaced it. */
  supersededBy: Map<string, string>;
  admissions: WithId<ReviewerAdmission>[];
  decisions: WithId<ReviewDecision>[];
  adjudications: WithId<RelationAdjudication>[];
  conflicts: WithId<Conflict>[];
  resolutions: WithId<ConflictResolution>[];
  drift: WithId<DriftObservation>[];
  feedback: WithId<FeedbackStep>[];
  signoffs: WithId<FixtureSignoff>[];
  assertions: WithId<RelationAssertion>[];
  relationReviews: WithId<RelationReview>[];
}

const byDateThenId = (a: TrustRecord, b: TrustRecord) => a.recordedAt.localeCompare(b.recordedAt) || a.id.localeCompare(b.id);

/**
 * Whether this reviewer was admitted for this scope on this day. By default any revocation of the admission in the
 * state counts, also a later one: a withdrawn admission voids everything that reviewer did (fail-closed). With
 * `revokedBy` only revocations made by that day count, which is how a record is checked when it is written.
 */
export function isAdmitted(state: LedgerState, reviewerId: string, scope: ReviewScope, day: string, revokedBy?: string): boolean {
  return state.admissions.some(admission => {
    const revocation = state.revoked.get(admission.id);
    const withdrawn = revocation !== undefined && (revokedBy === undefined || revocation.recordedAt <= revokedBy);
    return admission.reviewerId === reviewerId && admission.scopes.includes(scope) && !withdrawn &&
      admission.recordedAt <= day && admission.validFrom <= day && (admission.validUntil === null || day <= admission.validUntil);
  });
}

/** The record still stands as of the state: neither revoked nor superseded. */
export const isCurrent = (state: LedgerState, id: string) => !state.revoked.has(id) && !state.supersededBy.has(id);

const SCOPE_OF: Partial<Record<TrustRecord['kind'], ReviewScope>> = {
  review_decision: 'claims', relation_adjudication: 'relations', conflict_resolution: 'conflicts', fixture_signoff: 'fixtures',
  relation_review: 'relations',
};

/** What a record replaces must be the same kind about the same subject. */
function sameSubject(a: TrustRecord, b: TrustRecord): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'review_decision' && b.kind === 'review_decision') return a.conceptId === b.conceptId;
  if (a.kind === 'relation_adjudication' && b.kind === 'relation_adjudication') return a.conceptId === b.conceptId && a.reference === b.reference;
  if (a.kind === 'conflict_resolution' && b.kind === 'conflict_resolution') return a.conflict === b.conflict;
  // A corrected assertion may change the predicate or an endpoint (that is the correction); a review replaces a
  // review of the same assertion.
  if (a.kind === 'relation_assertion' && b.kind === 'relation_assertion') return true;
  if (a.kind === 'relation_review' && b.kind === 'relation_review') return a.assertion === b.assertion;
  return false;
}

/**
 * Checks the whole ledger: each record on its own, then every reference between records (revocations, supersession,
 * conflicts, reviewer admission on the day of writing). Problems are listed, never repaired.
 */
export function validateLedger(input: readonly unknown[]): LedgerProblem[] {
  const problems: LedgerProblem[] = [];
  const records: TrustRecord[] = [];
  const seen = new Set<string>();
  for (const value of input) {
    const name: unknown = typeof value === 'object' && value !== null && 'id' in value ? value.id : undefined;
    const label = typeof name === 'string' ? name : '(no id)';
    const check = checkRecord(value);
    if (!check.ok) { for (const problem of check.problems) problems.push({ record: label, problem }); continue; }
    if (seen.has(label)) { problems.push({ record: label, problem: 'duplicate record' }); continue; }
    seen.add(label);
    records.push(check.record);
  }
  const index = new Map(records.map(record => [record.id, record]));
  const state = foldLedger(records, '9999-12-31');
  const supersededOnce = new Set<string>();
  for (const record of records) {
    const fail = (problem: string) => problems.push({ record: record.id, problem });
    const scope = SCOPE_OF[record.kind];
    if (scope && !isAdmitted(state, record.actor.ref, scope, record.recordedAt, record.recordedAt)) fail(`${record.actor.ref} was not an admitted reviewer for ${scope} on ${record.recordedAt}`);
    if (record.kind === 'revocation') {
      const target = index.get(record.target);
      if (!target) fail('revokes an unknown record');
      else {
        if (target.kind === 'revocation') fail('a revocation cannot be revoked; record the original again');
        if (target.recordedAt > record.recordedAt) fail('revokes a later record');
        if (record.actor.role !== 'maintainer' && record.actor.ref !== target.actor.ref) fail('only the author or the maintainer may revoke');
      }
    }
    if ('supersedes' in record) {
      for (const old of record.supersedes) {
        const target = index.get(old);
        if (!target) fail(`supersedes an unknown record ${old}`);
        else if (!sameSubject(target, record)) fail(`supersedes ${old}, which is about another subject`);
        else if (target.recordedAt > record.recordedAt) fail(`supersedes the later record ${old}`);
        if (supersededOnce.has(old)) fail(`${old} is superseded twice`);
        supersededOnce.add(old);
      }
    }
    if (record.kind === 'relation_review') {
      const assertion = index.get(record.assertion);
      if (!assertion || assertion.kind !== 'relation_assertion') fail('reviews an unknown relation assertion');
      else if (assertion.recordedAt > record.recordedAt) fail('reviews a later relation assertion');
    }
    if (record.kind === 'conflict_resolution') {
      const conflict = index.get(record.conflict);
      if (!conflict || conflict.kind !== 'conflict') fail('resolves an unknown conflict');
      else {
        if (record.kept !== null && record.kept >= conflict.positions.length) fail('keeps a position the conflict does not have');
        if (conflict.recordedAt > record.recordedAt) fail('resolves a later conflict');
      }
    }
  }
  return problems;
}

/**
 * The ledger as it stood at the end of `knownAt` (knowledge time). Records must be valid (validateLedger); a record dated later is
 * ignored, as are revocations and supersessions dated later, so any earlier state can be reproduced.
 */
export function foldLedger(input: readonly TrustRecord[], knownAt: string): LedgerState {
  const records = [...input].filter(record => record.recordedAt <= knownAt).sort(byDateThenId);
  const state: LedgerState = {
    knownAt, records: new Map(records.map(record => [record.id, record])), revoked: new Map(), supersededBy: new Map(),
    admissions: [], decisions: [], adjudications: [], conflicts: [], resolutions: [], drift: [], feedback: [], signoffs: [], assertions: [], relationReviews: [],
  };
  for (const record of records) {
    switch (record.kind) {
      case 'reviewer_admission': state.admissions.push(record); break;
      case 'review_decision': state.decisions.push(record); break;
      case 'relation_adjudication': state.adjudications.push(record); break;
      case 'conflict': state.conflicts.push(record); break;
      case 'conflict_resolution': state.resolutions.push(record); break;
      case 'drift_observation': state.drift.push(record); break;
      case 'feedback_step': state.feedback.push(record); break;
      case 'fixture_signoff': state.signoffs.push(record); break;
      case 'relation_assertion': state.assertions.push(record); break;
      case 'relation_review': state.relationReviews.push(record); break;
      // The earliest revocation is when the target stopped counting.
      case 'revocation': if (!state.revoked.has(record.target)) state.revoked.set(record.target, record); break;
    }
    if ('supersedes' in record) for (const old of record.supersedes) state.supersededBy.set(old, record.id);
  }
  return state;
}

/** Open conflicts: no current resolution by a reviewer admitted for conflicts, and the conflict itself not revoked. */
export function openConflicts(state: LedgerState): WithId<Conflict>[] {
  return state.conflicts.filter(conflict => !state.revoked.has(conflict.id) && !state.resolutions.some(resolution =>
    resolution.conflict === conflict.id && isCurrent(state, resolution.id) && isAdmitted(state, resolution.actor.ref, 'conflicts', resolution.recordedAt)));
}

/** The current settlement of one SEM-02 reference, if an admitted reviewer made one. */
export function adjudicationFor(state: LedgerState, conceptId: string, reference: string): WithId<RelationAdjudication> | undefined {
  return state.adjudications.filter(record => record.conceptId === conceptId && record.reference === reference &&
    isCurrent(state, record.id) && isAdmitted(state, record.actor.ref, 'relations', record.recordedAt)).at(-1);
}

/**
 * Drift still open: not revoked (a false alarm), and the registry still holds the digest that was observed to differ.
 * Once the source excerpt is re-checked and the registry updated, the observation no longer applies.
 */
export function openDrift(state: LedgerState, currentDigest: (sourceId: string) => string | undefined): WithId<DriftObservation>[] {
  return state.drift.filter(record => !state.revoked.has(record.id) && currentDigest(record.sourceId) === record.recordedDigest);
}
