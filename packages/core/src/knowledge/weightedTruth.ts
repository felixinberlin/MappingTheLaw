// SPDX-License-Identifier: Apache-2.0
// The weighted relative value of a statement (WG-01, docs/work-items/weighted-graph.md; Félix, 16 November 2026):
// every model vote counts, stronger and newer models count more. A person's decision comes first only when
// `scoring.people` gives that person the legal role (Félix, 16 November 2026: until a lawyer reviews, people check the
// structure and architecture, and the models' votes carry the legal value).
// The value orders statements by how much model support they have. It is not a probability, not a legal review
// and it is never inherited by a neighbouring statement. The numbers of the rule live in
// content/semantic/graph-profiles.json; this file is the only place that applies them, so the generator, the
// comparison and the screens never disagree. Pure: no files, no clock.

export interface TruthReviewer {
  id: string;
  model: string;
  /** Strength tier of the model; its value is looked up in `scoring.strength`. */
  strength: string;
  /** ISO date of the reviewer's main vote; newer votes weigh more. */
  votedAt: string;
  /** Another reviewer from the same provider: the pair is not two independent opinions. */
  sharesProviderWith?: string;
  /**
   * How the weight is set (WG-02, Félix 18 November 2026): `rule` (default) = strength × recency × shared-provider
   * discount × `factor` %; `absolute` = `weight` as typed.
   */
  mode?: 'rule' | 'absolute';
  /** Rule mode: percent of the rule's weight; 100 (default) is the rule itself. */
  factor?: number;
  /** Absolute mode: the weight itself. */
  weight?: number;
  /** false: the reviewer's votes do not count at all, not even as a voter (to see what one model changes). */
  enabled?: boolean;
}

/** What an edition may change about one reviewer; the reviewer itself (model, tier, date) stays in `scoring.reviewers`. */
export type ReviewerTuning = Pick<TruthReviewer, 'id' | 'mode' | 'factor' | 'weight' | 'enabled'>;

/**
 * An edition's own numbers, merged over the shared `scoring` (WG-02): a saved setting changes weights and limits
 * without touching the other editions. Opinions and people's roles are facts about the data and are not tuned here.
 */
export interface ScoringOverride {
  strength?: Readonly<Record<string, number>>;
  recency?: TruthScoring['recency'];
  sharedProvider?: number;
  confidence?: Readonly<Record<string, number>>;
  priorK?: number;
  modelCap?: number;
  bands?: TruthScoring['bands'];
  reviewers?: readonly ReviewerTuning[];
}

export interface TruthScoring {
  strength: Readonly<Record<string, number>>;
  /** Factor for the oldest and the newest vote date among the reviewers; dates between are interpolated. */
  recency: { oldest: number; newest: number };
  sharedProvider: number;
  /** How much of a reviewer's weight supports a statement at each stated confidence. */
  confidence: Readonly<Record<string, number>>;
  /** Weight added to the answers as if it were undecided, so two voters never look like seven. */
  priorK: number;
  /** Highest value model votes alone can reach; 1 is reserved for a person's review. */
  modelCap: number;
  bands: { verified: number; supported: number; uncertain: number };
  reviewers: readonly TruthReviewer[];
  /** Opinion files or folders of them that count for the value only, outside the pinned four-agree round (repository paths). */
  opinions?: readonly string[];
  /**
   * What a person's review means. `legal`: the review decides the statement (value 1 or 0, models cannot overrule it).
   * `structure`: the review is kept and shown, but the value and acceptance come from the model votes alone. Without
   * this map every person decides (the rule before 16 November 2026); with it, a person not listed has the structure role.
   */
  people?: Readonly<Record<string, { role: PersonRole; note?: string }>>;
}

export type PersonRole = 'legal' | 'structure';

/**
 * Whether any of these people decides legally, so their verdict replaces the model value. An edition may keep the
 * older rule (`people: 'all-decide'`) for comparison; otherwise the roles in `scoring.people` apply.
 */
export function peopleDecide(refs: readonly string[], scoring: Pick<TruthScoring, 'people'>, profile?: { people?: PeopleRule }): boolean {
  const people = scoring.people;
  if (!people || profile?.people === 'all-decide') return refs.length > 0;
  return refs.some(ref => Object.prototype.hasOwnProperty.call(people, ref) && people[ref].role === 'legal');
}

/** `all-decide`: every person's review decides (the editions before 16 November 2026); `by-role`: `scoring.people` says who. */
export type PeopleRule = 'all-decide' | 'by-role';

/** A review that does not decide: `keep` leaves the statement in the graph with the models' value, `to-models` returns it to them. */
export type StructureReviews = 'keep' | 'to-models';

interface PeopleOptions {
  people?: PeopleRule;
  structureReviews?: StructureReviews;
  /**
   * Weight factor (0–1) for votes cast on an older text of a concept or norm (state STALE). Absent or 0: stale votes
   * never accept a statement. Félix, 16 November 2026 ("make your best merged graph with all we have now").
   */
  staleWeight?: number;
}

/** Where a saved edition came from (WG-02): the graph it was tuned on, so a later, larger graph can show what moved since. */
export interface EditionOrigin {
  savedAt: string;
  by: string;
  inputDigest: string;
  accepted: number;
  candidates: number;
}

interface EditionOptions extends PeopleOptions {
  /**
   * A vote "anders: q" on a statement also counts as a yes for the statement with predicate q between the same nodes,
   * when we hold it and the reviewer did not vote on it (21 November 2026, weak-edge cleanup: the models' support for
   * the sharper type sat on the vaguer statement and never reached the sharper one). Absent: votes stay where cast.
   */
  carryOtherPredicate?: boolean;
  scoring?: ScoringOverride;
  note?: string;
  madeOn?: EditionOrigin;
}

export type GraphProfile =
  | ({ accept: 'four-agree' } & EditionOptions)
  | ({ accept: 'weighted'; threshold: number; minAnsweredWeight: number; minVoters: number } & EditionOptions)
  /**
   * A whole graph taken over as it is (Félix, 21 November 2026: "be able to change a graph at will in our app"): the
   * statements listed in content/semantic/graph-snapshots/<snapshot>.snapshot.json are the graph, every other one is a candidate.
   * Values still come from our votes; the snapshot decides membership only and is never a review.
   */
  | ({ accept: 'snapshot'; snapshot: string } & EditionOptions);

/** The shared scoring with an edition's override applied; an override for a reviewer the scoring does not know fails. */
export function tunedScoring(scoring: TruthScoring, override?: ScoringOverride): TruthScoring {
  if (!override) return scoring;
  const { reviewers: tuning = [], ...numbers } = override;
  const byId = new Map(tuning.map(t => [t.id, t]));
  for (const id of byId.keys()) if (!scoring.reviewers.some(r => r.id === id)) throw new Error(`Tuning for unknown reviewer ${id}`);
  return { ...scoring, ...numbers, reviewers: scoring.reviewers.map(r => ({ ...r, ...byId.get(r.id), id: r.id })) };
}

export interface TruthVote { reviewer: string; entscheidung: string; sicherheit?: string }
export type HumanVerdict = 'reviewed' | 'rejected' | 'replaced';
export type TruthBand = 'reviewed' | 'verified' | 'supported' | 'uncertain' | 'rejected' | 'none';

export interface StatementTruth {
  /** Value of the statement under its own predicate, two decimals; null when nobody voted and nobody decided. */
  score: number | null;
  band: TruthBand;
  /** The predicate with the most weighted support and its value; differs from the statement's when models chose another. */
  best: { predicate: string; score: number } | null;
  answeredWeight: number;
  voters: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/**
 * Weight per reviewer id, two decimals: strength tier × recency × shared-provider discount × factor %, or the typed
 * weight in absolute mode; 0 for a reviewer switched off. Recency spans every listed reviewer, switched off or not, so
 * leaving one out never moves the others' weights.
 */
export function reviewerWeights(scoring: TruthScoring): Map<string, number> {
  const days = scoring.reviewers.map(r => day(r.votedAt));
  if (days.some(Number.isNaN)) throw new Error('Invalid reviewer vote date');
  const first = Math.min(...days), span = Math.max(...days) - first;
  const ids = new Set(scoring.reviewers.map(r => r.id));
  if (ids.size !== scoring.reviewers.length) throw new Error('Duplicate reviewer in scoring');
  return new Map(scoring.reviewers.map((r, n) => {
    if (!Object.prototype.hasOwnProperty.call(scoring.strength, r.strength)) throw new Error(`Unknown strength tier for ${r.id}`);
    if (r.sharesProviderWith && !ids.has(r.sharesProviderWith)) throw new Error(`Unknown provider sibling for ${r.id}`);
    const recency = span ? scoring.recency.oldest + (scoring.recency.newest - scoring.recency.oldest) * ((days[n] - first) / span) : scoring.recency.newest;
    return [r.id, tunedWeight(r, scoring.strength[r.strength] * recency * (r.sharesProviderWith ? scoring.sharedProvider : 1))];
  }));
}

function tunedWeight(r: TruthReviewer, rule: number): number {
  if (r.enabled === false) return 0;
  const typed = r.mode === 'absolute' ? r.weight : rule * ((r.factor ?? 100) / 100);
  if (typeof typed !== 'number' || !(typed >= 0) || !Number.isFinite(typed)) throw new Error(`Invalid weight for ${r.id}`);
  return round2(typed);
}

/** Reviewer weights scaled for stale votes (`staleWeight` of the edition), two decimals. */
export function staleWeights(weights: ReadonlyMap<string, number>, factor: number): Map<string, number> {
  if (!(factor >= 0 && factor <= 1)) throw new Error('staleWeight must be between 0 and 1');
  return new Map([...weights].map(([id, w]) => [id, round2(w * factor)]));
}

export const truthBand = (score: number | null, bands: TruthScoring['bands']): TruthBand =>
  score === null ? 'none' : score >= bands.verified ? 'verified' : score >= bands.supported ? 'supported' : score >= bands.uncertain ? 'uncertain' : 'rejected';

/** The predicate a vote speaks for: its own for "ja", the named one for "anders: x", none for "nein". */
export const chosenPredicate = (entscheidung: string, predicate: string): string | null =>
  entscheidung === 'ja' ? predicate : entscheidung.startsWith('anders: ') ? entscheidung.slice('anders: '.length) : null;

/**
 * Value = weighted support for the predicate ÷ (weight of every answer + prior). An answer for another predicate or
 * a "nein" counts in the divisor only. A person's review gives 1, a person's rejection 0; a statement a person
 * replaced keeps its model value for the record (it is never accepted, see `acceptedByWeight`).
 */
export function statementTruth(input: { predicate: string; asked?: string; votes: readonly TruthVote[]; human?: HumanVerdict }, scoring: TruthScoring, weights = reviewerWeights(scoring)): StatementTruth {
  const support = new Map<string, number>();
  let answeredWeight = 0, voters = 0;
  for (const vote of input.votes) {
    const weight = weights.get(vote.reviewer);
    if (weight === undefined) throw new Error(`No weight for reviewer ${vote.reviewer}`);
    // A reviewer weighted 0 (switched off) is not a voter: minVoters never counts a vote that weighs nothing.
    if (weight === 0) continue;
    answeredWeight += weight; voters += 1;
    // "ja" answers the predicate the reviewers were asked about, which a row under an agreed alternative no longer carries.
    const predicate = chosenPredicate(vote.entscheidung, input.asked ?? input.predicate);
    // A vote without a stated confidence (older exports) counts as medium, never as full.
    const confidence = scoring.confidence[vote.sicherheit ?? 'mittel'] ?? scoring.confidence.mittel;
    if (predicate) support.set(predicate, (support.get(predicate) ?? 0) + weight * confidence);
  }
  const value = (predicate: string) => round2(Math.min(scoring.modelCap, (support.get(predicate) ?? 0) / (answeredWeight + scoring.priorK)));
  const top = [...support.keys()].sort((a, b) => value(b) - value(a) || Number(b === input.predicate) - Number(a === input.predicate) || a.localeCompare(b)).at(0);
  const best = top ? { predicate: top, score: value(top) } : null;
  const base = { best, answeredWeight: round2(answeredWeight), voters };
  if (input.human === 'reviewed') return { ...base, score: 1, band: 'reviewed' };
  if (input.human === 'rejected') return { ...base, score: 0, band: 'rejected' };
  const score = voters ? value(input.predicate) : null;
  return { ...base, score, band: truthBand(score, scoring.bands) };
}

/** Whether model weight alone puts a statement into the graph. People decide first; old votes and thin evidence never do. */
export function acceptedByWeight(truth: StatementTruth, profile: GraphProfile, facts: { human?: HumanVerdict; stale: boolean; predicate: string }): boolean {
  if (profile.accept !== 'weighted' || facts.human || truth.score === null) return false;
  if (facts.stale && !(profile.staleWeight && profile.staleWeight > 0)) return false;
  // Two voters are not enough even when both are strong: one of them is often the proposer of the statement.
  return truth.score >= profile.threshold && truth.answeredWeight >= profile.minAnsweredWeight && truth.voters >= profile.minVoters && truth.best?.predicate === facts.predicate;
}

/**
 * Whether enough models answered for their weight to settle a statement either way (the same minimums as acceptance).
 * A statement kept only by a structure review leaves the graph once the votes settle against it (Félix, 16 November
 * 2026: "a multiple agents consensus or almost is enough for me, please correct my errors").
 */
export function votesSettle(truth: StatementTruth, profile: GraphProfile): boolean {
  return profile.accept === 'weighted' && truth.voters >= profile.minVoters && truth.answeredWeight >= profile.minAnsweredWeight;
}

export interface ConceptTruth {
  /** Mean value of the accepted statements that touch the concept; null without any. */
  score: number | null;
  band: TruthBand;
  statements: number;
  /** Plain facts a reader should see next to the value. */
  flags: ('no_norm' | 'nothing_reviewed')[];
}

/** A concept has no votes of its own: its value is derived from its accepted statements and says so. */
export function conceptTruth(conceptId: string, accepted: readonly { s: string; o: string; rank: string; t?: number | null }[], bands: TruthScoring['bands']): ConceptTruth {
  const key = `concept:${conceptId}`;
  const rows = accepted.filter(r => r.s === key || r.o === key);
  const values = rows.flatMap(r => (typeof r.t === 'number' ? [r.t] : []));
  const score = values.length ? round2(values.reduce((sum, v) => sum + v, 0) / values.length) : null;
  const flags: ConceptTruth['flags'] = [];
  if (!rows.some(r => r.s === key && r.o.startsWith('norm:'))) flags.push('no_norm');
  if (!rows.some(r => r.rank === 'reviewed')) flags.push('nothing_reviewed');
  return { score, band: truthBand(score, bands), statements: rows.length, flags };
}
