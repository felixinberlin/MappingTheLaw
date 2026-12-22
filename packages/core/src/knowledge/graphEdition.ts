// SPDX-License-Identifier: Apache-2.0
// Which statements an edition of the graph accepts (WG-01, WG-02; docs/work-items/weighted-graph.md). The table
// generator (scripts/semantic-graph-tables.mjs) and the what-if panel of the Explorer call this one function, so a
// setting tried on screen gives exactly the graph the generator would write with it; a parity test holds them together.
// The facts per statement (votes, a person's review, the consensus state) are fixed; only the profile and the scoring
// change. Acceptance by weight is never a person's review and writes nothing. Pure: no files, no clock.
import {
  acceptedByWeight, peopleDecide, reviewerWeights, staleWeights, statementTruth, votesSettle,
  type GraphProfile, type HumanVerdict, type StatementTruth, type TruthScoring, type TruthVote,
} from './weightedTruth.js';

export interface EditionStatement {
  /** Statement id as in the tables. */
  id: string;
  /** Subject and object node keys (`concept:…`, `norm:…`) and the predicate. */
  s: string; p: string; o: string;
  /** The predicate the reviewers were asked about, when the row now carries an agreed alternative. */
  asked?: string;
  /** Every vote that counts for the value, value-only opinions included. */
  votes: readonly TruthVote[];
  /**
   * `four-agree`: in the consensus projection because four models agreed; `reviewed`: in it because a person reviewed
   * it (`reviewedBy`); `candidate`: outside it (a round assessment or a proposal nobody voted on in the round).
   */
  basis: 'four-agree' | 'reviewed' | 'candidate';
  reviewedBy?: readonly string[];
  /** A person rejected this statement, or replaced it by a reviewed one between the same nodes. */
  decision?: { verdict: Exclude<HumanVerdict, 'reviewed'>; by: readonly string[] };
  /** Consensus state of the round assessment; `STALE` marks votes cast on an older text. */
  state?: string;
}

export interface EditionSettings {
  profile: GraphProfile;
  scoring: TruthScoring;
  /** Predicates without a direction: one statement between two nodes, either way round. */
  symmetric: ReadonlySet<string>;
  /** For a snapshot edition: the ids of the statements it holds (graphSnapshot.ts). */
  snapshot?: ReadonlySet<string>;
  /**
   * For a snapshot edition: statements of our own layer on top of it (graphSnapshot.ts `checkLayer`): each touches a
   * node the snapshot's graph does not hold, so the snapshot still decides between its own nodes.
   */
  layer?: ReadonlySet<string>;
}

export interface EditionRow {
  id: string;
  rank: 'reviewed' | 'supported' | 'candidate';
  /** The weighted value (two decimals), null when nobody voted and nobody decided. */
  t: number | null;
  /** Kept in the graph by a review that does not decide the law (structure role); its value is the models'. */
  kept?: 'structure';
  /** A reviewed statement sent back to the models (profile `to-models`, or voted down). */
  back: boolean;
  /** A candidate the models' weight accepted. */
  promoted: boolean;
  /** In a snapshot edition: whether the snapshot or our layer holds the statement. */
  from?: 'release' | 'layer';
  /** For a statement sent back: its consensus state as a candidate. */
  state?: string;
  truth: StatementTruth;
}

export interface Edition {
  /** Accepted statements in table order: the projection first, then promoted candidates. */
  accepted: EditionRow[];
  /** Statements outside the graph in table order. */
  candidates: EditionRow[];
}

const isStale = (state?: string) => state === 'STALE';

/** The decision for every statement, in input order (projection statements first, then candidates). */
export function editionOf(given: readonly EditionStatement[], settings: EditionSettings): Edition {
  const { profile, scoring } = settings;
  const statements = profile.carryOtherPredicate ? carryOtherPredicate(given, settings.symmetric) : given;
  const fresh = reviewerWeights(scoring);
  const stale = profile.staleWeight ? staleWeights(fresh, profile.staleWeight) : fresh;
  // A stale statement is valued with the edition's discounted weights, so its value says the votes are older.
  const value = (st: EditionStatement, staleVotes: boolean, human?: HumanVerdict) =>
    statementTruth({ predicate: st.p, asked: st.asked, votes: st.votes, human }, scoring, staleVotes && profile.staleWeight ? stale : fresh);
  const decides = (refs: readonly string[]) => peopleDecide(refs, scoring, profile);
  if (profile.accept === 'snapshot') return snapshotEdition(statements, settings, value, decides);
  const accepted: EditionRow[] = [], candidates: EditionRow[] = [];
  const humanOf = new Map<string, HumanVerdict | undefined>();
  for (const st of statements) {
    if (st.basis === 'candidate') {
      const human = st.decision && decides(st.decision.by) ? st.decision.verdict : undefined;
      humanOf.set(st.id, human);
      const truth = value(st, isStale(st.state), human);
      candidates.push({ id: st.id, rank: 'candidate', t: truth.score, back: false, promoted: false, truth });
      continue;
    }
    const reviewed = st.basis === 'reviewed';
    const structure = reviewed && !decides(st.reviewedBy ?? []);
    const back = structure && (profile.structureReviews === 'to-models' || votedDown(st, settings, value));
    const human = reviewed && !structure ? 'reviewed' : undefined;
    const truth = value(st, back && isStale(st.state), human);
    const row: EditionRow = { id: st.id, rank: back ? 'candidate' : reviewed ? 'reviewed' : 'supported', t: truth.score, back, promoted: false, truth,
      ...(back ? { state: st.state ?? 'PROPOSED' } : {}), ...(structure && !back ? { kept: 'structure' as const } : {}) };
    humanOf.set(st.id, undefined);
    (back ? candidates : accepted).push(row);
  }
  return promote(statements, accepted, candidates, humanOf, settings);
}

/**
 * Each fresh "anders: q" vote on a statement, carried as a yes to the statement with predicate q between the same nodes
 * (either way round for a symmetric q), unless that reviewer voted there already. Votes on an older text (STALE) stay
 * where they were cast. The vote keeps its confidence; nothing is written, the input is not changed.
 */
export function carryOtherPredicate(statements: readonly EditionStatement[], symmetric: ReadonlySet<string>): EditionStatement[] {
  const byTriple = new Map<string, number>();
  statements.forEach((st, n) => {
    byTriple.set(`${st.s}|${st.p}|${st.o}`, n);
    if (symmetric.has(st.p)) byTriple.set(`${st.o}|${st.p}|${st.s}`, n);
  });
  const extra = new Map<number, TruthVote[]>();
  for (const st of statements) {
    if (isStale(st.state)) continue;
    for (const vote of st.votes) {
      const other = /^anders: ([a-z_]+)$/.exec(vote.entscheidung)?.[1];
      const target = other === undefined ? undefined : byTriple.get(`${st.s}|${other}|${st.o}`);
      if (target === undefined || statements[target] === st) continue;
      const list = extra.get(target) ?? [];
      if (!statements[target].votes.some(v => v.reviewer === vote.reviewer) && !list.some(v => v.reviewer === vote.reviewer)) list.push({ ...vote, entscheidung: 'ja' });
      extra.set(target, list);
    }
  }
  return statements.map((st, n) => (extra.has(n) ? { ...st, votes: [...st.votes, ...extra.get(n)!] } : st));
}

/**
 * A snapshot edition: exactly the listed statements, and those of our layer, are the graph, the projection's first,
 * then the others in table order. Each held row says whether the snapshot or the layer holds it. A listed candidate counts as promoted (the snapshot, not a review, took it in); a structure review stays
 * visible as `kept`. Missing ids fail, so a snapshot is never applied without its list.
 */
function snapshotEdition(statements: readonly EditionStatement[], { snapshot, layer = new Set<string>() }: EditionSettings,
  value: (st: EditionStatement, stale: boolean, human?: HumanVerdict) => StatementTruth, decides: (refs: readonly string[]) => boolean): Edition {
  if (!snapshot) throw new Error('A snapshot edition needs its statement list');
  const accepted: EditionRow[] = [], taken: EditionRow[] = [], candidates: EditionRow[] = [];
  for (const st of statements) {
    const reviewed = st.basis === 'reviewed', structure = reviewed && !decides(st.reviewedBy ?? []);
    const human: HumanVerdict | undefined = reviewed && !structure ? 'reviewed'
      : st.decision && decides(st.decision.by) ? st.decision.verdict : undefined;
    const released = snapshot.has(st.id), held = released || layer.has(st.id);
    const truth = value(st, isStale(st.state), human);
    const row: EditionRow = { id: st.id, rank: !held ? 'candidate' : reviewed ? 'reviewed' : 'supported', t: truth.score, back: false,
      promoted: held && st.basis === 'candidate', truth, ...(held ? { from: released ? 'release' as const : 'layer' as const } : {}),
      ...(held && structure ? { kept: 'structure' as const } : {}),
      ...(!held && st.basis !== 'candidate' ? { back: true, state: st.state ?? 'PROPOSED' } : {}) };
    (!held ? candidates : st.basis === 'candidate' ? taken : accepted).push(row);
  }
  return { accepted: [...accepted, ...taken], candidates };
}

/**
 * A statement kept only by a structure review leaves the graph once enough fresh votes settle against it (Félix,
 * 16 November 2026: "please correct my errors"). Stale votes settle nothing: they were cast on an older text.
 */
function votedDown(st: EditionStatement, { profile }: EditionSettings, value: (st: EditionStatement, stale: boolean) => StatementTruth): boolean {
  if (isStale(st.state)) return false;
  const truth = value(st, false);
  return votesSettle(truth, profile) && !acceptedByWeight(truth, profile, { stale: false, predicate: st.p });
}

/** Candidates the weight accepts move into the graph, in table order, one statement per subject, predicate and object. */
function promote(statements: readonly EditionStatement[], accepted: EditionRow[], candidates: EditionRow[], humanOf: ReadonlyMap<string, HumanVerdict | undefined>, { profile, symmetric }: EditionSettings): Edition {
  const byId = new Map(statements.map(st => [st.id, st]));
  const triples = (st: EditionStatement) => [`${st.s}|${st.p}|${st.o}`, ...(symmetric.has(st.p) ? [`${st.o}|${st.p}|${st.s}`] : [])];
  const taken = new Set(accepted.flatMap(row => triples(byId.get(row.id)!)));
  const stay: EditionRow[] = [];
  for (const row of candidates) {
    const st = byId.get(row.id)!;
    const state = row.back ? row.state : st.state;
    const fits = acceptedByWeight(row.truth, profile, { human: humanOf.get(row.id), stale: isStale(state), predicate: st.p });
    if (!fits || triples(st).some(key => taken.has(key))) { stay.push(row); continue; }
    for (const key of triples(st)) taken.add(key);
    accepted.push({ ...row, rank: 'supported', promoted: true });
  }
  return { accepted, candidates: stay };
}

/** content/semantic/graph/votes.json: the rule's inputs the table rows do not carry, in decision order (WG-02). */
export interface VotesTable {
  reviewers: readonly string[];
  /** Predicates without a direction, as the generator read them (content/semantic/relations/predicates*.json). */
  symmetric: readonly string[];
  inputDigest: string;
  statements: readonly { id: string; b: string; c: string; asked?: string; state?: string }[];
}

/** The columns of a relations or candidates row the rule reads; `models` in the order of the table's reviewers. */
export interface EditionSourceRow {
  id: string; s: string; p: string; o: string;
  models: readonly (string | null)[];
  endorsedBy?: readonly string[];
  humanDecision?: { verdict: string; by: readonly string[] };
}

const BASES: Readonly<Record<string, EditionStatement['basis']>> = { f: 'four-agree', r: 'reviewed', c: 'candidate' };
const CONFIDENCES: Readonly<Record<string, string>> = { h: 'hoch', m: 'mittel', n: 'niedrig' };

/**
 * Joins votes.json with the rows of both tables into the inputs of `editionOf`, so the Explorer recomputes the same
 * edition the generator wrote. `reviewers`: the reviewer header of the rows' tables; it must be the votes table's.
 * A statement without a row, or tables written by different runs, fail instead of showing a partial graph.
 */
export function editionStatements(votes: VotesTable, rows: Iterable<EditionSourceRow>, reviewers: readonly string[]): EditionStatement[] {
  if (reviewers.join('\u0000') !== votes.reviewers.join('\u0000')) throw new Error('Votes table and graph tables name different reviewers');
  const byId = new Map<string, EditionSourceRow>();
  for (const row of rows) byId.set(row.id, row);
  return votes.statements.map(entry => {
    const row = byId.get(entry.id), basis = Object.hasOwn(BASES, entry.b) ? BASES[entry.b] : undefined;
    if (!row || !basis) throw new Error(`Votes table entry without a statement: ${entry.id}`);
    const cast = votes.reviewers.flatMap((reviewer, n) => {
      const entscheidung = row.models[n], code = entry.c[n];
      if (typeof entscheidung !== 'string') return [];
      return [{ reviewer, entscheidung, ...(Object.hasOwn(CONFIDENCES, code) ? { sicherheit: CONFIDENCES[code] } : {}) }];
    });
    const verdict = row.humanDecision?.verdict, by = row.humanDecision?.by ?? [];
    const decision: EditionStatement['decision'] = verdict === 'rejected' || verdict === 'replaced' ? { verdict, by } : undefined;
    return { id: row.id, s: row.s, p: row.p, o: row.o, ...(entry.asked ? { asked: entry.asked } : {}), votes: cast, basis,
      ...(basis === 'reviewed' ? { reviewedBy: row.endorsedBy ?? [] } : {}), ...(decision && basis === 'candidate' ? { decision } : {}),
      ...(entry.state ? { state: entry.state } : {}) };
  });
}
