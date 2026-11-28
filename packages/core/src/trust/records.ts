// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Trust ledger records (docs/features/trust-ledger.md). Each record is immutable and content-addressed: its id is the
// SHA-256 of its canonical JSON without the id. Validation is strict and fail-closed: an unknown kind, a missing
// field or an extra field makes the whole ledger invalid instead of being skipped.
import { digestOf } from './hash.js';

export const RECORD_FORMAT = 'trust-record-v1';

export type ActorRole = 'maintainer' | 'reviewer' | 'automation';
export interface Actor { role: ActorRole; /** Pseudonymous, e.g. "rev-sozialrecht-01"; never a name or address. */ ref: string }

export type ReviewScope = 'claims' | 'relations' | 'conflicts' | 'fixtures';

/** One official source as the reviewer saw it. */
export interface PinnedSource { sourceId: string; contentDigest: string }

interface Base {
  format: typeof RECORD_FORMAT;
  /** ISO date the record was made; it does not exist for evaluations before that day. */
  recordedAt: string;
  actor: Actor;
}

export interface ReviewerAdmission extends Base {
  kind: 'reviewer_admission';
  reviewerId: string;
  /** E.g. "Fachanwältin für Sozialrecht", "Beratungsstelle SGB II (Volljurist)". */
  qualification: string;
  scopes: ReviewScope[];
  validFrom: string;
  validUntil: string | null;
}

export interface ReviewDecision extends Base {
  kind: 'review_decision';
  conceptId: string;
  claimFingerprint: string;
  sources: PinnedSource[];
  verdict: 'endorse' | 'reject' | 'needs_changes';
  rationale: string;
  validFrom: string;
  validUntil: string | null;
  supersedes: string[];
}

export interface RelationAdjudication extends Base {
  kind: 'relation_adjudication';
  /** The concept whose reference is settled. */
  conceptId: string;
  /** The raw reference as SEM-02 reports it (rawId or target). */
  reference: string;
  /** The concept the reference means, or null when it is deliberately no graph link. */
  resolvedTo: string | null;
  rationale: string;
  supersedes: string[];
}

export interface Revocation extends Base {
  kind: 'revocation';
  target: string;
  reason: string;
}

export interface EvidencePosition {
  sourceId: string | null;
  /** The passage relied on. */
  excerpt: string;
  /** True when the excerpt is the source's own words; false for a summary (CONTRIBUTING rule 1: q vs k). */
  verbatim: boolean;
  /** E.g. "BUNDESGESETZ", "BA_FACHLICHE_WEISUNG", "BSG", "LSG". */
  authority: string;
  /** Date of the decision, instruction or version the position rests on. */
  date: string;
  position: string;
}

export interface Conflict extends Base {
  kind: 'conflict';
  conceptId: string;
  question: string;
  positions: EvidencePosition[];
}

export interface ConflictResolution extends Base {
  kind: 'conflict_resolution';
  conflict: string;
  /** Index into the conflict's positions that the reviewer keeps, or null when the question stays open on purpose
   * and the page must show both readings (CONTRIBUTING rule 3). */
  kept: number | null;
  rationale: string;
  /** Regression cases (content/trust/fixtures) that compute the kept reading; required when one is kept. */
  fixtures: string[];
  supersedes: string[];
}

export interface DriftObservation extends Base {
  kind: 'drift_observation';
  sourceId: string;
  recordedDigest: string;
  observation: 'excerpt_mismatch' | 'text_changed';
  /** The snapshot file that observed it, e.g. "drift/2026-10-28.json". */
  snapshot: string;
  observedTextDigest: string;
}

export const FEEDBACK_STAGES = ['received', 'reproduced', 'source_checked', 'decided', 'changed', 'regression_added', 'published', 'declined'] as const;
export type FeedbackStage = (typeof FEEDBACK_STAGES)[number];

export interface FeedbackStep extends Base {
  kind: 'feedback_step';
  /** Stable id of the report, the digest of its redacted text at intake. */
  report: string;
  stage: FeedbackStage;
  note: string;
  /** What this stage rests on: the redacted text digest, a fixture id, a review decision id, a commit … */
  evidence: string[];
}

export interface FixtureSignoff extends Base {
  kind: 'fixture_signoff';
  fixtureId: string;
  fixtureDigest: string;
  rationale: string;
  validUntil: string | null;
}

/** An endpoint of a typed relation: a canonical concept id, a normen.json key or a SEM-03 source id. */
export interface RelationNode { kind: 'concept' | 'norm' | 'source'; id: string }

/**
 * When a relation applies (valid time). `unspecified` is unknown, never "always": a dated query leaves it out.
 * `atemporal` holds independently of a legal period; `open_ended` from a day on; `bounded` both days inclusive.
 */
export interface RelationApplicability { mode: 'unspecified' | 'atemporal' | 'open_ended' | 'bounded'; from: string | null; until: string | null }

/** SEM-08B: one typed edge as asserted. Its review state is derived from relation_review records, never stored. */
export interface RelationAssertion extends Base {
  kind: 'relation_assertion';
  subject: RelationNode;
  /** An id from content/semantic/relations/predicates.json or predicates-reviewer.json. */
  predicate: string;
  object: RelationNode;
  applicability: RelationApplicability;
  jurisdiction: string | null;
  /** Sources the edge rests on, as they were when asserted; a review applies only while they are unchanged. */
  sources: PinnedSource[];
  rationale: string;
  supersedes: string[];
}

/** A review of one relation assertion by a reviewer admitted for relations. */
export interface RelationReview extends Base {
  kind: 'relation_review';
  assertion: string;
  verdict: 'endorse' | 'reject' | 'needs_changes';
  rationale: string;
  supersedes: string[];
}

export type TrustRecordBody =
  | ReviewerAdmission | ReviewDecision | RelationAdjudication | Revocation | Conflict | ConflictResolution
  | DriftObservation | FeedbackStep | FixtureSignoff | RelationAssertion | RelationReview;

export type TrustRecord = TrustRecordBody & { id: string };
export type TrustRecordKind = TrustRecordBody['kind'];

// ------------------------------------------------------------------------------------------- validation

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const REF = /^[a-z0-9][a-z0-9-]{1,62}$/;

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO.test(value)) return false;
  const day = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(day) && new Date(day).toISOString().slice(0, 10) === value;
}

type Check = (value: unknown) => boolean;
const text: Check = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 4000;
const shortText: Check = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 300;
const date: Check = isIsoDate;
const dateOrNull: Check = value => value === null || isIsoDate(value);
const hex: Check = value => typeof value === 'string' && HEX64.test(value);
const hexList: Check = value => Array.isArray(value) && value.every(hex) && new Set(value).size === value.length;
const id: Check = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,160}$/.test(value);
const oneOf = (...allowed: readonly unknown[]): Check => value => allowed.includes(value);
const list = (item: Check, min = 0): Check => value => Array.isArray(value) && value.length >= min && value.every(item);
const object = (shape: Record<string, Check>): Check => value => {
  if (!isObjectRecord(value)) return false;
  const fields: Record<string, unknown> = value;
  const keys = Object.keys(fields);
  return keys.length === Object.keys(shape).length && keys.every(key => Object.hasOwn(shape, key) && shape[key](fields[key]));
};

const ACTOR = object({ role: oneOf('maintainer', 'reviewer', 'automation'), ref: value => typeof value === 'string' && REF.test(value) });
const BASE = { format: oneOf(RECORD_FORMAT), recordedAt: date, actor: ACTOR, kind: (_: unknown) => true };
const PINNED = object({ sourceId: id, contentDigest: hex });
const NODE = object({ kind: oneOf('concept', 'norm', 'source'), id });
const APPLICABILITY = object({ mode: oneOf('unspecified', 'atemporal', 'open_ended', 'bounded'), from: dateOrNull, until: dateOrNull });
const PREDICATE: Check = value => typeof value === 'string' && /^[a-z][a-z_]{1,40}$/.test(value);
const POSITION = object({ sourceId: value => value === null || id(value), excerpt: text, verbatim: value => typeof value === 'boolean', authority: shortText, date, position: text });

const SHAPES: Record<TrustRecordKind, Record<string, Check>> = {
  reviewer_admission: { ...BASE, reviewerId: value => typeof value === 'string' && REF.test(value), qualification: shortText, scopes: list(oneOf('claims', 'relations', 'conflicts', 'fixtures'), 1), validFrom: date, validUntil: dateOrNull },
  review_decision: { ...BASE, conceptId: id, claimFingerprint: hex, sources: list(PINNED), verdict: oneOf('endorse', 'reject', 'needs_changes'), rationale: text, validFrom: date, validUntil: dateOrNull, supersedes: hexList },
  relation_adjudication: { ...BASE, conceptId: id, reference: shortText, resolvedTo: value => value === null || id(value), rationale: text, supersedes: hexList },
  revocation: { ...BASE, target: hex, reason: text },
  conflict: { ...BASE, conceptId: id, question: text, positions: list(POSITION, 2) },
  conflict_resolution: { ...BASE, conflict: hex, kept: value => value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 0), rationale: text, fixtures: list(id), supersedes: hexList },
  drift_observation: { ...BASE, sourceId: id, recordedDigest: hex, observation: oneOf('excerpt_mismatch', 'text_changed'), snapshot: value => typeof value === 'string' && /^drift\/\d{4}-\d{2}-\d{2}\.json$/.test(value), observedTextDigest: hex },
  feedback_step: { ...BASE, report: hex, stage: oneOf(...FEEDBACK_STAGES), note: text, evidence: list(shortText) },
  fixture_signoff: { ...BASE, fixtureId: id, fixtureDigest: hex, rationale: text, validUntil: dateOrNull },
  relation_assertion: { ...BASE, subject: NODE, predicate: PREDICATE, object: NODE, applicability: APPLICABILITY, jurisdiction: value => value === null || shortText(value), sources: list(PINNED), rationale: text, supersedes: hexList },
  relation_review: { ...BASE, assertion: hex, verdict: oneOf('endorse', 'reject', 'needs_changes'), rationale: text, supersedes: hexList },
};

/** Which actor may write which kind. Admission as reviewer is checked later, against the dated ledger. */
const AUTHORS: Record<TrustRecordKind, readonly ActorRole[]> = {
  reviewer_admission: ['maintainer'],
  review_decision: ['reviewer'],
  relation_adjudication: ['reviewer'],
  revocation: ['maintainer', 'reviewer'],
  conflict: ['maintainer', 'reviewer', 'automation'],
  conflict_resolution: ['reviewer'],
  drift_observation: ['automation'],
  feedback_step: ['maintainer', 'reviewer'],
  fixture_signoff: ['reviewer'],
  // Anyone may propose an edge; only an admitted reviewer may review one.
  relation_assertion: ['maintainer', 'reviewer', 'automation'],
  relation_review: ['reviewer'],
};

/** The id a record body must have. */
export const recordId = (body: TrustRecordBody) => digestOf(body);

/** A plain object (not null, not an array): its fields can be read by name. */
function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isTrustRecordKind(value: unknown): value is TrustRecordKind {
  return typeof value === 'string' && Object.hasOwn(SHAPES, value);
}

/** One problem per unexpected or invalid field of a body, by the kind's shape. */
function shapeProblems(body: Record<string, unknown>, shape: Record<string, Check>): string[] {
  const problems: string[] = [];
  for (const key of Object.keys(body)) if (!Object.hasOwn(shape, key)) problems.push(`unexpected field ${key}`);
  for (const [key, check] of Object.entries(shape)) if (!check(body[key])) problems.push(`invalid ${key}`);
  return problems;
}

/** The same field rules as shapeProblems, as a type guard: a body that passes is a TrustRecordBody of its kind. */
function isTrustRecordBody(body: Record<string, unknown>): body is Record<string, unknown> & TrustRecordBody {
  return isTrustRecordKind(body.kind) && shapeProblems(body, SHAPES[body.kind]).length === 0;
}

/** A record either passes every check and comes back typed, or it comes back with its problems. */
export type RecordCheck = { ok: true; record: TrustRecord } | { ok: false; problems: string[] };

/** Checks one record and, when it is well-formed and its id matches its content, returns it as a TrustRecord. */
export function checkRecord(value: unknown): RecordCheck {
  if (!isObjectRecord(value)) return { ok: false, problems: ['not an object'] };
  const { id: claimed, ...body } = value;
  if (!isTrustRecordKind(body.kind)) return { ok: false, problems: [`unknown kind ${String(body.kind)}`] };
  const fieldProblems = shapeProblems(body, SHAPES[body.kind]);
  if (fieldProblems.length) return { ok: false, problems: fieldProblems };
  // Passes when the field checks above pass; it is the type proof for the checks that follow.
  if (!isTrustRecordBody(body)) return { ok: false, problems: ['invalid record'] };
  const record = body;
  const problems: string[] = [];
  if (!AUTHORS[record.kind].includes(record.actor.role)) problems.push(`${record.actor.role} may not write ${record.kind}`);
  // Only these two kinds carry both dates (the shapes above are exact), so the kind names them.
  if ((record.kind === 'reviewer_admission' || record.kind === 'review_decision') && record.validUntil !== null && record.validUntil < record.validFrom) problems.push('validUntil before validFrom');
  if (record.kind === 'reviewer_admission' && new Set(record.scopes).size !== record.scopes.length) problems.push('duplicate scope');
  if (record.kind === 'review_decision' && new Set(record.sources.map(source => source.sourceId)).size !== record.sources.length) problems.push('duplicate pinned source');
  if (record.kind === 'review_decision' && record.verdict === 'endorse' && record.sources.length === 0) problems.push('an endorsement needs at least one pinned source');
  if (record.kind === 'conflict_resolution' && record.kept !== null && record.fixtures.length === 0) problems.push('keeping one reading needs a regression case that computes it');
  if (record.kind === 'relation_assertion') {
    const { mode, from, until } = record.applicability;
    if ((mode === 'unspecified' || mode === 'atemporal') && (from !== null || until !== null)) problems.push(`${mode} applicability has no dates`);
    if (mode === 'open_ended' && (from === null || until !== null)) problems.push('open_ended applicability needs from and no until');
    if (mode === 'bounded' && (from === null || until === null || until < from)) problems.push('bounded applicability needs from ≤ until');
    if (record.subject.kind === record.object.kind && record.subject.id === record.object.id) problems.push('a relation cannot point to itself');
    if (new Set(record.sources.map(source => source.sourceId)).size !== record.sources.length) problems.push('duplicate pinned source');
  }
  const expectedId = recordId(record);
  if (claimed !== expectedId) problems.push('id does not match content');
  if (problems.length) return { ok: false, problems };
  return { ok: true, record: { ...record, id: expectedId } };
}

/** Problems with one record, empty when it is well-formed and its id matches its content. */
export function validateRecord(value: unknown): string[] {
  const check = checkRecord(value);
  return check.ok ? [] : check.problems;
}

/** Seals a record body with its content id. */
export function sealRecord<T extends TrustRecordBody>(body: T): T & { id: string } {
  const problems = validateRecord({ ...body, id: recordId(body) });
  if (problems.length) throw new Error(`Invalid trust record: ${problems.join('; ')}`);
  return { ...body, id: recordId(body) };
}

export interface PredicateDefinition { id: string; description: string; subjectKinds: RelationNode['kind'][]; objectKinds: RelationNode['kind'][]; symmetric: boolean }
