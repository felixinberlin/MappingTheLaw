// SPDX-License-Identifier: Apache-2.0
// What-if settings for the weighted graph (WG-02, Félix 18 November 2026: "change the truth value % of each model, as
// well as the max-min or absolute value and see how the graph changes"). One `Tuning` holds every number the rule
// reads. It starts as an edition of content/semantic/graph-profiles.json and turns back into an edition (`profile` plus
// a `scoring` override, weightedTruth.ts), so a setting tried on screen can be proposed and saved as it is. Only the
// differences from the edition are kept for an address or a proposal: a new agent added to the file later gets its rule
// weight (100 %), and settings never name statements, so they stay valid while the graph grows.
// Pure: the profile file is passed in; no files, no clock, no screen.
import type { Edition, EditionRow } from './graphEdition.js';
import type { RelationRow } from './graphTables.js';
import {
  reviewerWeights, truthBand, tunedScoring,
  type GraphProfile, type ReviewerTuning, type ScoringOverride, type TruthBand, type TruthScoring,
} from './weightedTruth.js';

/** content/semantic/graph-profiles.json as the rule reads it. */
export interface ProfilesFile { active: string; profiles: Readonly<Record<string, GraphProfile>>; scoring: TruthScoring }

export interface AgentTuning { mode: 'rule' | 'absolute'; factor: number; weight: number; enabled: boolean }

export interface Tuning {
  threshold: number; minVoters: number; minAnsweredWeight: number; staleWeight: number;
  recencyOldest: number; recencyNewest: number; sharedProvider: number; priorK: number; modelCap: number;
  confidenceHoch: number; confidenceMittel: number; confidenceNiedrig: number;
  agents: Readonly<Record<string, AgentTuning>>;
}
export type RuleKey = Exclude<keyof Tuning, 'agents'>;
type Limit = { min: number; max: number; step: number };

/** Bounds and steps of every number; sliders and the reader of an address or proposal use the same ones. */
export const TUNING_LIMITS: Readonly<Record<RuleKey, Limit>> & { factor: Limit; weight: Limit } = {
  threshold: { min: 0.05, max: 0.95, step: 0.01 }, minVoters: { min: 1, max: 8, step: 1 }, minAnsweredWeight: { min: 0, max: 15, step: 0.5 },
  staleWeight: { min: 0, max: 1, step: 0.05 }, recencyOldest: { min: 0.1, max: 2, step: 0.05 }, recencyNewest: { min: 0.1, max: 2, step: 0.05 },
  sharedProvider: { min: 0.05, max: 1, step: 0.05 }, priorK: { min: 0, max: 6, step: 0.1 }, modelCap: { min: 0.5, max: 0.99, step: 0.01 },
  confidenceHoch: { min: 0, max: 1, step: 0.05 }, confidenceMittel: { min: 0, max: 1, step: 0.05 }, confidenceNiedrig: { min: 0, max: 1, step: 0.05 },
  factor: { min: 0, max: 300, step: 5 }, weight: { min: 0, max: 5, step: 0.05 },
};
/** The rule's numbers in the order the panel shows them. */
export const RULE_KEYS: readonly RuleKey[] = ['threshold', 'minVoters', 'minAnsweredWeight', 'staleWeight', 'recencyOldest', 'recencyNewest',
  'sharedProvider', 'priorK', 'modelCap', 'confidenceHoch', 'confidenceMittel', 'confidenceNiedrig'];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isProfile = (value: unknown): value is GraphProfile => isRecord(value) && (value.accept === 'four-agree'
  || (value.accept === 'snapshot' && typeof value.snapshot === 'string')
  || (value.accept === 'weighted' && typeof value.threshold === 'number' && typeof value.minVoters === 'number' && typeof value.minAnsweredWeight === 'number'));

/**
 * Whether a parsed file has the shape the rule reads (editions, an active one, reviewers with ids). The full check
 * against content/schemas/semantic-graph-profiles.schema.json is content/validate.mjs; this keeps a screen from
 * computing with a file it cannot read.
 */
export function isProfilesFile(value: unknown): value is ProfilesFile {
  if (!isRecord(value) || typeof value.active !== 'string' || !isRecord(value.profiles) || !isRecord(value.scoring)) return false;
  const reviewers = value.scoring.reviewers;
  return Object.hasOwn(value.profiles, value.active) && Object.values(value.profiles).every(isProfile)
    && Array.isArray(reviewers) && reviewers.every(r => isRecord(r) && typeof r.id === 'string');
}

/** The weighted defaults a four-agree edition starts from when tuned. */
const WEIGHTED_DEFAULTS = { threshold: 0.6, minVoters: 3, minAnsweredWeight: 3 };

const editionOfFile = (file: ProfilesFile, editionId = file.active) => {
  if (!Object.hasOwn(file.profiles, editionId)) throw new Error(`Unknown graph profile: ${editionId}`);
  return file.profiles[editionId];
};

/** An edition of the file as a `Tuning`. */
export function baseTuning(file: ProfilesFile, editionId = file.active): Tuning {
  const profile = editionOfFile(file, editionId), s = tunedScoring(file.scoring, profile.scoring), weights = reviewerWeights(s);
  const weighted = profile.accept === 'weighted' ? profile : WEIGHTED_DEFAULTS;
  return {
    threshold: weighted.threshold, minVoters: weighted.minVoters, minAnsweredWeight: weighted.minAnsweredWeight,
    staleWeight: profile.staleWeight ?? 0, recencyOldest: s.recency.oldest, recencyNewest: s.recency.newest,
    sharedProvider: s.sharedProvider, priorK: s.priorK, modelCap: s.modelCap,
    confidenceHoch: s.confidence.hoch, confidenceMittel: s.confidence.mittel, confidenceNiedrig: s.confidence.niedrig,
    agents: Object.fromEntries(s.reviewers.map(r => [r.id, {
      mode: r.mode ?? 'rule', factor: r.factor ?? 100, weight: r.weight ?? weights.get(r.id) ?? 0, enabled: r.enabled !== false,
    }])),
  };
}

/** The numbers an edition saved from these settings carries over the shared scoring. */
export function scoringOverride(file: ProfilesFile, tuning: Tuning): ScoringOverride {
  const reviewers: ReviewerTuning[] = file.scoring.reviewers.map(({ id }) => {
    const a = tuning.agents[id];
    return { id, mode: a.mode, ...(a.mode === 'absolute' ? { weight: a.weight } : { factor: a.factor }), ...(a.enabled ? {} : { enabled: false }) };
  });
  return {
    recency: { oldest: tuning.recencyOldest, newest: tuning.recencyNewest }, sharedProvider: tuning.sharedProvider,
    priorK: tuning.priorK, modelCap: tuning.modelCap,
    confidence: { hoch: tuning.confidenceHoch, mittel: tuning.confidenceMittel, niedrig: tuning.confidenceNiedrig },
    reviewers,
  };
}

/**
 * The edition these settings make, built on `editionId` (its people rule and structure reviews stay): a weighted
 * profile with the tuned limits and a scoring override, and the scoring the rule applies.
 */
export function tunedEdition(file: ProfilesFile, tuning: Tuning, editionId = file.active): { profile: GraphProfile; scoring: TruthScoring; override: ScoringOverride } {
  const { threshold, minVoters, minAnsweredWeight, staleWeight } = tuning;
  const override = scoringOverride(file, tuning), base = editionOfFile(file, editionId);
  // A snapshot keeps its list: tuning moves the values of its statements, not which ones it holds.
  const profile: GraphProfile = base.accept === 'snapshot' ? { ...base } : { ...base, accept: 'weighted', threshold, minVoters, minAnsweredWeight };
  // The new edition carries its own numbers; the base edition's override, note and origin are not its own.
  delete profile.scoring; delete profile.note; delete profile.madeOn; delete profile.staleWeight;
  if (staleWeight) profile.staleWeight = staleWeight;
  return { profile, scoring: tunedScoring(file.scoring, override), override };
}

export interface AgentShare { id: string; weight: number; share: number }

/** Each agent's weight under these settings and its share of the total weight of all agents, in percent (one decimal). */
export function agentShares(file: ProfilesFile, tuning: Tuning): AgentShare[] {
  const weights = reviewerWeights(tunedEdition(file, tuning).scoring);
  const total = [...weights.values()].reduce((sum, w) => sum + w, 0);
  return file.scoring.reviewers.map(({ id }) => {
    const weight = weights.get(id) ?? 0;
    return { id, weight, share: total ? Math.round((weight / total) * 1000) / 10 : 0 };
  });
}

const clamp = (limit: Limit, value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(limit.max, Math.max(limit.min, value)) : undefined;
const entries = (value: unknown): Map<string, unknown> =>
  new Map(typeof value === 'object' && value !== null && !Array.isArray(value) ? Object.entries(value) : []);

/** Only what differs from the edition; empty when nothing changed. */
export function tuningDiff(file: ProfilesFile, tuning: Tuning, editionId = file.active): Record<string, unknown> {
  const base = baseTuning(file, editionId), out: Record<string, unknown> = {}, agents: Record<string, Partial<AgentTuning>> = {};
  for (const key of RULE_KEYS) if (base[key] !== tuning[key]) out[key] = tuning[key];
  for (const [id, b] of Object.entries(base.agents)) {
    const was = entries(b), changed = Object.fromEntries(Object.entries(tuning.agents[id]).filter(([k, v]) => was.get(k) !== v));
    if (Object.keys(changed).length) agents[id] = changed;
  }
  if (Object.keys(agents).length) out.agents = agents;
  return out;
}

/** Settings from untrusted differences (an address, a proposal file): unknown keys are dropped, numbers clamped. */
export function tuningFromDiff(file: ProfilesFile, diff: unknown, editionId = file.active): Tuning {
  const base = baseTuning(file, editionId), raw = entries(diff), given = entries(raw.get('agents'));
  const rules = Object.fromEntries(RULE_KEYS.map(k => [k, clamp(TUNING_LIMITS[k], raw.get(k)) ?? base[k]]));
  const agents = Object.fromEntries(Object.entries(base.agents).map(([id, b]) => {
    const g = entries(given.get(id)), mode = g.get('mode'), enabled = g.get('enabled');
    return [id, { mode: mode === 'rule' || mode === 'absolute' ? mode : b.mode, factor: clamp(TUNING_LIMITS.factor, g.get('factor')) ?? b.factor,
      weight: clamp(TUNING_LIMITS.weight, g.get('weight')) ?? b.weight, enabled: typeof enabled === 'boolean' ? enabled : b.enabled }];
  }));
  return { ...base, ...rules, agents };
}

/** A table row as an edition decided it: rank, value and structure mark from the edition, every other column kept. */
export function placeRow(row: RelationRow, out: EditionRow): RelationRow {
  const placed: RelationRow = { ...row, rank: out.rank };
  delete placed.kept; delete placed.t;
  // A projection statement in the graph has no candidate state, also when the shipped edition had sent it back.
  if (out.rank !== 'candidate' && !out.promoted) delete placed.state;
  if (out.back && out.state) placed.state = out.state;
  if (out.kept) placed.kept = out.kept;
  if (out.t !== null) placed.t = out.t;
  return placed;
}

export interface EditionChange {
  /** Statement ids that enter the graph, that drop out of it, and accepted ones whose band changed. */
  entered: string[];
  dropped: string[];
  rebanded: string[];
}

const bandOf = (row: EditionRow, bands: TruthScoring['bands']): TruthBand => (row.rank === 'reviewed' && !row.kept ? 'reviewed' : truthBand(row.t, bands));

/** What a setting changes against another edition (both computed by `editionOf` from the same statements). */
export function editionChange(before: Edition, after: Edition, bands: { before: TruthScoring['bands']; after: TruthScoring['bands'] }): EditionChange {
  const old = new Map(before.accepted.map(row => [row.id, row])), now = new Set(after.accepted.map(row => row.id));
  return {
    entered: after.accepted.filter(row => !old.has(row.id)).map(row => row.id),
    dropped: before.accepted.filter(row => !now.has(row.id)).map(row => row.id),
    rebanded: after.accepted.filter(row => { const was = old.get(row.id); return was !== undefined && bandOf(was, bands.before) !== bandOf(row, bands.after); }).map(row => row.id),
  };
}

/** The models' values of every statement, accepted or not; a person's legal review (1 or 0) is not a model value. */
export const modelValues = (edition: Edition): number[] =>
  [...edition.accepted, ...edition.candidates].flatMap(row => (row.t === null || (row.rank === 'reviewed' && !row.kept) ? [] : [row.t]));

/** Counts of values in equal bins from 0 to 1; a value of exactly 1 falls into the last bin. */
export function histogram(values: readonly number[], bins = 20): number[] {
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of values) counts[Math.min(bins - 1, Math.max(0, Math.floor(v * bins)))] += 1;
  return counts;
}
