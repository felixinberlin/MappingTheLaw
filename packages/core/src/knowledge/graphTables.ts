// SPDX-License-Identifier: Apache-2.0
// Rows of the normalized graph tables (GW-11, scripts/semantic-graph-tables.mjs) as the nodes and statements the
// knowledge screens show. Nothing is copied: a node is joined from the supplied concept or norm table when a
// statement names it, and evidence (model notes, review texts) is a separate table loaded on demand.
// scripts/semantic-graph-tables.test.mjs checks the joined statements equal the former public projection.
import { truthBand, type TruthBand, type TruthScoring } from './weightedTruth.js';

export interface GraphNode { kind: string; id: string; label: string; definition: string | null; url?: string | null }
interface GraphApplicability { mode: string; from: string | null; until: string | null }
interface GraphVote { reviewer: string; entscheidung: string; gilt: string; sicherheit: string; notiz: string }
interface GraphReview { reviewer: string; recordedAt: string; rationale: string }
export interface GraphEvidence { votes: GraphVote[]; reviews: GraphReview[]; proposal?: { by: string; recordedAt: string; rationale: string } }
type GraphRank = 'reviewed' | 'supported' | 'candidate';

/** One statement: subject, predicate, object, its qualifiers and rank, and how each model decided. */
export interface GraphEdge {
  taskKey: string;
  subject: GraphNode;
  object: GraphNode;
  predicate: string;
  rank: GraphRank;
  /** The consensus result of a candidate, kept by a statement accepted by weight (WG-01); four-model support and reviewed statements have none. */
  state?: string;
  /** 0.8 for four-model support (a review tier, not a probability); null otherwise, also for a statement accepted by weight. */
  supportScore: 0.8 | null;
  /** Weighted value of the statement (WG-01, weightedTruth.ts): model support, not a probability; 1 = reviewed by a person. */
  truth: number | null;
  band: TruthBand;
  humanReviewed: boolean;
  /** Reviewed by a person who checks structure, not law (graph-profiles.json, scoring.people): `truth` is the models' value. */
  kept?: 'structure';
  validity: string;
  applicability: GraphApplicability;
  /** Each model's decision in the order of the table's reviewers: ja, nein, "anders: <predicate>", null = no answer. */
  models: (string | null)[];
  endorsedBy: string[];
  /** Endpoints reached through a merge of duplicate concepts (content/semantic/merges.json). */
  via: { from: string; to: string }[];
  /** Equal statements of a merged duplicate, folded into this one; their evidence is under their own id. */
  combined: { taskKey: string; subject: GraphNode; object: GraphNode; humanReviewed: boolean }[];
  /** Who proposed it when nobody has reviewed it yet (a trust-ledger assertion by automation, GW-12). */
  proposedBy?: string;
  /** In a snapshot edition: the release holds it, or our own layer (`layer` names which one). */
  from?: 'release' | 'layer';
  layer?: string;
  /** A person rejected this statement, or replaced it by a reviewed one between the same nodes (candidates only). */
  humanDecision?: HumanDecision;
  /** In a support view (GW-10): how many of the models chose this statement's predicate, and which. */
  support?: { count: number; total: number; models: string[] };
}
interface HumanDecision { verdict: 'rejected' | 'replaced'; by: string[]; predicate?: string }

export interface ConceptTable { knownAt: string; concepts: Record<string, { label: string; definition: string | null }> }
export interface RelationRow {
  id: string; s: string; p: string; o: string; rank: string; state?: string; validity: string;
  applicability: { mode: string; from?: string; until?: string }; models: (string | null)[]; endorsedBy?: string[];
  via?: { from: string; to: string }[]; combined?: { id: string; s: string; o: string; reviewed: boolean }[];
  humanDecision?: { verdict: string; by: string[]; predicate?: string };
  proposedBy?: string;
  kept?: string;
  from?: string;
  layer?: string;
  t?: number;
}

export type GraphNormTable = Readonly<Record<string, { t?: string; q?: string; u?: string } | undefined>>;

/** The rank column as written by the generator; anything else is read as a candidate, never as support. */
const rankOf = (rank: string): GraphRank => (rank === 'reviewed' || rank === 'supported' ? rank : 'candidate');

/** Joins node keys ("concept:ID", "norm:key") to their rows; the same key always gives the same object. */
export function nodeResolver(table: ConceptTable, norms: GraphNormTable): (key: string) => GraphNode {
  const cache = new Map<string, GraphNode>();
  return key => {
    const known = cache.get(key);
    if (known) return known;
    const at = key.indexOf(':'), kind = key.slice(0, at), id = key.slice(at + 1);
    const row = kind === 'concept' && Object.prototype.hasOwnProperty.call(table.concepts, id) ? table.concepts[id] : undefined;
    const norm = kind === 'norm' && Object.hasOwn(norms, id) ? norms[id] : undefined;
    const node: GraphNode = kind === 'norm'
      ? { kind, id, label: norm?.t ?? id, definition: norm?.q ?? null, url: norm?.u ?? null }
      : { kind, id, label: row?.label ?? id, definition: row?.definition ?? null };
    cache.set(key, node);
    return node;
  };
}

/** Statements as the screens show them, in table order. `bands`: the thresholds of the table's profile header. */
export function graphEdges(rows: readonly RelationRow[], node: (key: string) => GraphNode, bands?: TruthScoring['bands']): GraphEdge[] {
  return rows.map(r => ({
    taskKey: r.id, subject: node(r.s), object: node(r.o), predicate: r.p, rank: rankOf(r.rank), ...(r.state ? { state: r.state } : {}),
    supportScore: rankOf(r.rank) === 'supported' && !r.state ? 0.8 : null,
    // A structure review keeps the statement visible but does not set its band: the models' value does.
    truth: r.t ?? null, band: rankOf(r.rank) === 'reviewed' && !r.kept ? 'reviewed' : bands ? truthBand(r.t ?? null, bands) : 'none',
    humanReviewed: rankOf(r.rank) === 'reviewed', ...(r.kept === 'structure' ? { kept: 'structure' as const } : {}), validity: r.validity,
    applicability: { mode: r.applicability.mode, from: r.applicability.from ?? null, until: r.applicability.until ?? null },
    models: r.models, endorsedBy: r.endorsedBy ?? [], via: r.via ?? [],
    combined: (r.combined ?? []).map(c => ({ taskKey: c.id, subject: node(c.s), object: node(c.o), humanReviewed: c.reviewed })),
    ...(r.proposedBy ? { proposedBy: r.proposedBy } : {}),
    ...(r.from === 'release' ? { from: 'release' as const } : r.from === 'layer' ? { from: 'layer' as const, ...(r.layer ? { layer: r.layer } : {}) } : {}),
    ...(r.humanDecision ? { humanDecision: { verdict: r.humanDecision.verdict === 'rejected' ? 'rejected' : 'replaced', by: r.humanDecision.by, ...(r.humanDecision.predicate ? { predicate: r.humanDecision.predicate } : {}) } } : {}),
  }));
}

export type SupportThreshold = 1 | 2 | 3 | 4;
type SupportMode = 'or' | 'and';

/** Multi-select support filter (GW-10): any combination of thresholds, models (combined by OR/AND), people, and proposers. */
export interface SupportSelection {
  models: string[];
  mode: SupportMode;
  thresholds: SupportThreshold[];
  people: string[];
  proposals: string[];
}

export const EMPTY_SUPPORT: SupportSelection = { models: [], mode: 'or', thresholds: [], people: [], proposals: [] };

/**
 * The support filter (GW-10, Félix 8 November 2026): which statements to show. `default` (or an empty selection)
 * is the published graph (a person endorsed it or four models agreed); `models:N` every statement at least N models
 * chose, under the predicate they chose ("anders: x" counts for x); `model:<id>` what that model chose;
 * `person:<id>` what that person endorsed, rejected or replaced; `proposal:<id>` what that proposer suggested and
 * nobody reviewed yet (GW-12); or a `SupportSelection` combining multiple checkboxes.
 * Statements a person rejected or replaced stay visible and carry `humanDecision`.
 */
export type SupportFilter =
  | 'default'
  | `models:${SupportThreshold}`
  | `model:${string}`
  | `person:${string}`
  | `proposal:${string}`
  | SupportSelection;

const THRESHOLD_BY_TOKEN = new Map<string, SupportThreshold>([['1', 1], ['2', 2], ['3', 3], ['4', 4]]);

/** Parses `"1"`..`"4"` into a typed `SupportThreshold` without unsafe casts. */
export const parseSupportThreshold = (token: string): SupportThreshold | undefined => THRESHOLD_BY_TOKEN.get(token);

/** Converts a single-filter string or selection object into a normalized `SupportSelection`. */
function normalizeSupportFilter(filter: SupportFilter): SupportSelection {
  if (typeof filter !== 'string') return filter;
  if (filter === 'default') return EMPTY_SUPPORT;
  if (filter.startsWith('models:')) {
    const threshold = parseSupportThreshold(filter.slice('models:'.length));
    return threshold ? { ...EMPTY_SUPPORT, thresholds: [threshold] } : EMPTY_SUPPORT;
  }
  if (filter.startsWith('model:')) return { ...EMPTY_SUPPORT, models: [filter.slice('model:'.length)] };
  if (filter.startsWith('person:')) return { ...EMPTY_SUPPORT, people: [filter.slice('person:'.length)] };
  return { ...EMPTY_SUPPORT, proposals: [filter.slice('proposal:'.length)] };
}

/** True when no checkbox/filter is active and the default published graph is shown. */
export function isDefaultSupport(filter: SupportFilter): boolean {
  const s = normalizeSupportFilter(filter);
  return s.models.length === 0 && s.thresholds.length === 0 && s.people.length === 0 && s.proposals.length === 0;
}

function matchModels(
  chosen: (string | null)[],
  selectedModels: readonly string[],
  mode: SupportMode,
  reviewers: readonly string[],
  allCounts: Map<string, number>,
): string | null {
  if (selectedModels.length === 0) return null;
  const indices = selectedModels.map(id => reviewers.indexOf(id));
  if (mode === 'and') {
    if (indices.some(i => i < 0)) return null;
    const first = chosen[indices[0]];
    return first && indices.every(i => chosen[i] === first) ? first : null;
  }
  const selCounts = new Map<string, number>();
  for (const i of indices) {
    const p = i >= 0 ? chosen[i] : null;
    if (p) selCounts.set(p, (selCounts.get(p) ?? 0) + 1);
  }
  return [...selCounts]
    .sort((a, b) => b[1] - a[1] || (allCounts.get(b[0]) ?? 0) - (allCounts.get(a[0]) ?? 0) || a[0].localeCompare(b[0]))
    .at(0)?.[0] ?? null;
}

function matchSupportEdge(edge: GraphEdge, sel: SupportSelection, reviewers: readonly string[], chosen: (string | null)[]): string | null {
  if (sel.people.some(p => edge.endorsedBy.includes(p) || (edge.humanDecision?.by.includes(p) ?? false))) return edge.predicate;
  if (edge.proposedBy && sel.proposals.includes(edge.proposedBy)) return edge.predicate;
  const allCounts = new Map<string, number>();
  for (const p of chosen) if (p) allCounts.set(p, (allCounts.get(p) ?? 0) + 1);
  if (sel.thresholds.length > 0) {
    const min = Math.min(...sel.thresholds);
    const best = [...allCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).at(0);
    if (best && best[1] >= min) return best[0];
  }
  return matchModels(chosen, sel.models, sel.mode, reviewers, allCounts);
}

export function supportView(filter: SupportFilter, accepted: readonly GraphEdge[], candidates: readonly GraphEdge[], reviewers: readonly string[]): GraphEdge[] {
  const sel = normalizeSupportFilter(filter);
  if (isDefaultSupport(sel)) return [...accepted];
  const all = [...accepted, ...candidates];
  const choices = (e: GraphEdge) => e.models.map(m => (m === 'ja' ? e.predicate : m?.startsWith('anders: ') ? m.slice('anders: '.length) : null));
  return all.flatMap(e => {
    const chosen = choices(e);
    const predicate = matchSupportEdge(e, sel, reviewers, chosen);
    if (!predicate) return [];
    const models = reviewers.filter((_, i) => chosen[i] === predicate);
    return [{ ...e, predicate, support: { count: models.length, total: reviewers.length, models } }];
  });
}
