// SPDX-License-Identifier: Apache-2.0
// TRUST-02: a semantic claim as of a date, with the evidence gate (TRUST-01) and the trust ledger together.
// REVIEWED means one or more admitted reviewers endorsed exactly this wording and these source texts, nothing more.
import { assessSemanticEvidence, type ClaimMapping, type EvidenceAssessment, type EvidenceIssue, type EvidenceSource, type SemanticConceptEvidenceInput, type SemanticReferenceHygiene } from '../knowledge/evidenceGate.js';
import { digestOf } from './hash.js';
import { adjudicationFor, isAdmitted, openConflicts, openDrift, type LedgerState } from './ledger.js';
import type { ReviewDecision } from './records.js';

/** The fields of a concept that assert something; bookkeeping fields stay out of the fingerprint. */
export interface ClaimConcept extends SemanticConceptEvidenceInput {
  labelDe?: string;
  definitionDe?: string;
  category?: string;
  procedureStage?: string;
  recognitionPhrasesDe?: readonly string[];
  negativeIndicatorsDe?: readonly string[];
  relatedConcepts?: readonly string[];
  legalReferences?: readonly string[];
  crosswalk?: { normKeys?: readonly string[] };
}

/** SHA-256 of what the concept says. Changing one word of it voids every earlier review. */
export function claimFingerprint(concept: ClaimConcept): string {
  return digestOf({
    id: concept.id,
    labelDe: concept.labelDe ?? null,
    definitionDe: concept.definitionDe ?? null,
    category: concept.category ?? null,
    procedureStage: concept.procedureStage ?? null,
    recognitionPhrasesDe: concept.recognitionPhrasesDe ?? [],
    negativeIndicatorsDe: concept.negativeIndicatorsDe ?? [],
    relatedConcepts: concept.relatedConcepts ?? [],
    legalReferences: concept.legalReferences ?? [],
    effectiveFrom: concept.temporalValidity.effectiveFrom,
    effectiveUntil: concept.temporalValidity.effectiveUntil,
    normKeys: concept.crosswalk?.normKeys ?? [],
  });
}

export type ClaimStatus = 'BLOCKED' | 'REVIEW_REQUIRED' | 'REVIEWED';

export type DecisionNotApplied =
  | 'REVOKED' | 'SUPERSEDED' | 'REVIEWER_NOT_ADMITTED' | 'NOT_YET_VALID' | 'EXPIRED'
  | 'FINGERPRINT_CHANGED' | 'SOURCE_CHANGED' | 'SOURCE_NOT_PINNED';

export interface DecisionTrace {
  id: string;
  reviewer: string;
  verdict: ReviewDecision['verdict'];
  recordedAt: string;
  applies: boolean;
  /** Why it does not apply, in the order checked; empty when it applies. */
  reasons: DecisionNotApplied[];
  /** Sources whose text changed since the review, or that the review did not see. */
  sourceIds: string[];
}

export type ClaimIssueCode = EvidenceIssue['code'] | 'OPEN_SOURCE_DRIFT' | 'REJECTED_IN_REVIEW' | 'CHANGES_REQUESTED' | 'TOO_FEW_REVIEWERS';
export interface ClaimIssue { code: ClaimIssueCode; sourceId?: string }

export interface ClaimAssessment {
  conceptId: string;
  /** The legal date the claim is assessed for (valid time). */
  validAt: string;
  /** What the project knew: the ledger as of this day (knowledge time). */
  knownAt: string;
  fingerprint: string;
  status: ClaimStatus;
  issues: ClaimIssue[];
  evidence: EvidenceAssessment;
  decisions: DecisionTrace[];
  /** Distinct reviewers whose endorsement applies. */
  endorsedBy: string[];
}

export interface Registry { sources: readonly EvidenceSource[]; claimMappings: readonly ClaimMapping[] }

export interface ClaimOptions {
  referenceHygiene?: SemanticReferenceHygiene;
  recheckAfterDays?: number;
  /** Distinct endorsing reviewers needed for REVIEWED (default 1; 2 for a four-eyes rule). */
  minReviewers?: number;
  /**
   * Valid time: the legal date asked about (default: the ledger's knownAt). A decision applies when this date lies in
   * its validFrom … validUntil, and the concept's effective window is checked against it. Which decisions exist at all
   * is knowledge time: "what did we know on 1 November about the law on 1 July?" is
   * assessClaim(concept, registry, foldLedger(records, '2026-11-01'), { validAt: '2026-07-01' }).
   */
  validAt?: string;
}

/** The SEM-02 register with every reference an admitted reviewer settled in the ledger marked as decided. */
export function adjudicatedHygiene(hygiene: SemanticReferenceHygiene, state: LedgerState): SemanticReferenceHygiene {
  const settle = <T extends { referencedFrom: readonly string[]; reviewStatus: string; humanDecision?: string | null }>(record: T, reference: string): T => {
    // A record names several referring concepts; it is settled only once every one of them is.
    const decided = record.referencedFrom.map(concept => adjudicationFor(state, concept, reference));
    if (!record.referencedFrom.length || decided.some(entry => !entry)) return record;
    return { ...record, reviewStatus: 'HUMAN_REVIEWED', humanDecision: decided.map(entry => `ledger:${entry!.id}`).join(' ') };
  };
  return {
    ambiguousRawIdMappings: hygiene.ambiguousRawIdMappings.map(record => settle(record, record.rawId)),
    unresolvedReferenceMappings: hygiene.unresolvedReferenceMappings.map(record => settle(record, record.rawId ?? record.target ?? '')),
  };
}

const BLOCKING_EVIDENCE = (assessment: EvidenceAssessment) => assessment.status === 'BLOCKED';

export function assessClaim(concept: ClaimConcept, registry: Registry, state: LedgerState, options: ClaimOptions = {}): ClaimAssessment {
  const validAt = options.validAt ?? state.knownAt;
  const minReviewers = options.minReviewers ?? 1;
  if (!Number.isInteger(minReviewers) || minReviewers < 1) throw new Error('minReviewers must be a positive integer');
  const fingerprint = claimFingerprint(concept);
  const digestOfSource = new Map(registry.sources.map(source => [source.sourceId, source.contentDigest]));
  const disputes = openConflicts(state).filter(conflict => conflict.conceptId === concept.id)
    .map(conflict => ({ conceptId: conflict.conceptId, sourceIds: conflict.positions.flatMap(position => position.sourceId ? [position.sourceId] : []), status: 'OPEN' as const }));
  const evidence = assessSemanticEvidence(concept, registry, validAt, {
    openDisputes: disputes,
    referenceHygiene: options.referenceHygiene && adjudicatedHygiene(options.referenceHygiene, state),
    recheckAfterDays: options.recheckAfterDays,
  });
  const issues: ClaimIssue[] = evidence.issues.filter(issue => issue.code !== 'LEGAL_REVIEW_REQUIRED');

  // Official sources the claim rests on: a review must have seen each of them as it is now.
  const official = registry.claimMappings.filter(mapping => mapping.conceptId === concept.id && mapping.verificationStatus === 'VERIFIED_OFFICIAL').map(mapping => mapping.sourceId);
  for (const drift of openDrift(state, sourceId => digestOfSource.get(sourceId))) {
    if (official.includes(drift.sourceId) && !issues.some(issue => issue.code === 'OPEN_SOURCE_DRIFT' && issue.sourceId === drift.sourceId)) issues.push({ code: 'OPEN_SOURCE_DRIFT', sourceId: drift.sourceId });
  }

  const decisions: DecisionTrace[] = state.decisions.filter(decision => decision.conceptId === concept.id).map(decision => {
    const reasons: DecisionNotApplied[] = [];
    const sourceIds: string[] = [];
    if (state.revoked.has(decision.id)) reasons.push('REVOKED');
    if (state.supersededBy.has(decision.id)) reasons.push('SUPERSEDED');
    if (!isAdmitted(state, decision.actor.ref, 'claims', decision.recordedAt)) reasons.push('REVIEWER_NOT_ADMITTED');
    if (decision.validFrom > validAt) reasons.push('NOT_YET_VALID');
    if (decision.validUntil !== null && decision.validUntil < validAt) reasons.push('EXPIRED');
    if (decision.claimFingerprint !== fingerprint) reasons.push('FINGERPRINT_CHANGED');
    const changed = decision.sources.filter(pinned => digestOfSource.get(pinned.sourceId) !== pinned.contentDigest).map(pinned => pinned.sourceId);
    if (changed.length) { reasons.push('SOURCE_CHANGED'); sourceIds.push(...changed); }
    const unseen = official.filter(sourceId => !decision.sources.some(pinned => pinned.sourceId === sourceId));
    if (unseen.length) { reasons.push('SOURCE_NOT_PINNED'); sourceIds.push(...unseen); }
    return { id: decision.id, reviewer: decision.actor.ref, verdict: decision.verdict, recordedAt: decision.recordedAt, applies: reasons.length === 0, reasons, sourceIds: [...new Set(sourceIds)].sort() };
  }).sort((a, b) => a.recordedAt.localeCompare(b.recordedAt) || a.id.localeCompare(b.id));

  // Each reviewer counts once, with their latest applicable decision; any objection outweighs endorsements.
  const latest = new Map<string, DecisionTrace>();
  for (const trace of decisions) if (trace.applies) latest.set(trace.reviewer, trace);
  const applicable = [...latest.values()];
  if (applicable.some(trace => trace.verdict === 'reject')) issues.push({ code: 'REJECTED_IN_REVIEW' });
  if (applicable.some(trace => trace.verdict === 'needs_changes')) issues.push({ code: 'CHANGES_REQUESTED' });
  const endorsedBy = applicable.filter(trace => trace.verdict === 'endorse').map(trace => trace.reviewer).sort();
  if (endorsedBy.length > 0 && endorsedBy.length < minReviewers) issues.push({ code: 'TOO_FEW_REVIEWERS' });

  const blocked = BLOCKING_EVIDENCE(evidence) || issues.some(issue => issue.code === 'OPEN_SOURCE_DRIFT' || issue.code === 'REJECTED_IN_REVIEW');
  const reviewed = !blocked && endorsedBy.length >= minReviewers && !issues.some(issue => issue.code === 'CHANGES_REQUESTED');
  if (!blocked && !reviewed) issues.push({ code: 'LEGAL_REVIEW_REQUIRED' });
  issues.sort((a, b) => `${a.code}:${a.sourceId ?? ''}`.localeCompare(`${b.code}:${b.sourceId ?? ''}`));
  return { conceptId: concept.id, validAt, knownAt: state.knownAt, fingerprint, status: blocked ? 'BLOCKED' : reviewed ? 'REVIEWED' : 'REVIEW_REQUIRED', issues, evidence, decisions, endorsedBy };
}
