// SPDX-License-Identifier: Apache-2.0
// A whole graph as an edition (Félix, 21 November 2026: "be able to change a graph at will in our app"). A snapshot is
// the list of our statements another graph holds: an external export (wissengraph v1.0.0, v1.1.0 …) or any edition
// frozen as it is. It decides membership only; values still come from our votes (graphEdition.ts), and nothing here
// is a review or a vote. Statements we do not hold cannot be shown and are counted, never invented: they come in only
// as ledger proposals (scripts/graph-propose.mjs). Pure: no files, no clock.

export const SNAPSHOT_FORMAT = 'semantic-graph-snapshot-v1';

export interface GraphSnapshot {
  format: typeof SNAPSHOT_FORMAT;
  id: string;
  /** Where the graph came from: the file and its SHA-256, the date it was made. */
  source: { file: string; sha256: string; madeAt: string };
  /** Ids of our statements (relations and candidates tables) the graph holds, sorted. */
  statements: string[];
  /** What it held that we cannot show, by reason. */
  notHeld: { unknownStatement: number; unknownNode: number; otherPredicate: number };
}

export interface HeldStatement { id: string; s: string; p: string; o: string }
export interface ForeignRelation { id: string; s: string; p: string; o: string }

/**
 * Our statements a foreign graph holds: by id first, else by subject, predicate and object after our merges (either
 * way round for a symmetric predicate). A foreign statement between nodes we hold under another predicate counts as
 * `otherPredicate`: the snapshot shows what the graph says, so it is not swapped for ours.
 */
export function matchSnapshot(foreign: readonly ForeignRelation[], ours: readonly HeldStatement[],
  { survivor = (id: string) => id, symmetric = new Set<string>(), nodes }: { survivor?: (id: string) => string; symmetric?: ReadonlySet<string>; nodes: ReadonlySet<string> }) {
  const byId = new Map(ours.map(st => [st.id, st])), byTriple = new Map<string, string>(), pairs = new Set<string>();
  for (const st of ours) {
    byTriple.set(`${st.s}|${st.p}|${st.o}`, st.id);
    if (symmetric.has(st.p)) byTriple.set(`${st.o}|${st.p}|${st.s}`, st.id);
    pairs.add(`${st.s}|${st.o}`); pairs.add(`${st.o}|${st.s}`);
  }
  const follow = (key: string) => (key.startsWith('concept:') ? `concept:${survivor(key.slice('concept:'.length))}` : key);
  const held = new Set<string>(), notHeld = { unknownStatement: 0, unknownNode: 0, otherPredicate: 0 };
  for (const row of foreign) {
    const s = follow(row.s), o = follow(row.o);
    const id = byId.has(row.id) ? row.id : byTriple.get(`${s}|${row.p}|${o}`);
    if (id) { held.add(id); continue; }
    if (!nodes.has(s) || !nodes.has(o)) notHeld.unknownNode++;
    else if (pairs.has(`${s}|${o}`)) notHeld.otherPredicate++;
    else notHeld.unknownStatement++;
  }
  return { statements: [...held].sort(), notHeld };
}

/** The nodes a snapshot's graph holds: every end of its statements. */
export function snapshotNodes(statements: readonly HeldStatement[], held: ReadonlySet<string>): Set<string> {
  const nodes = new Set<string>();
  for (const st of statements) if (held.has(st.id)) { nodes.add(st.s); nodes.add(st.o); }
  return nodes;
}

/**
 * Our layer on top of a snapshot: statements that touch at least one node the snapshot's graph does not hold. A
 * statement between two of its nodes is refused, because there the snapshot decides; so is one it already holds and
 * an id we do not know.
 */
export function checkLayer(layer: readonly string[], ours: readonly HeldStatement[], snapshot: ReadonlySet<string>): { statements: string[]; refused: { id: string; reason: 'unknown' | 'in-snapshot' | 'between-snapshot-nodes' }[] } {
  const byId = new Map(ours.map(st => [st.id, st])), nodes = snapshotNodes(ours, snapshot);
  const statements: string[] = [], refused: { id: string; reason: 'unknown' | 'in-snapshot' | 'between-snapshot-nodes' }[] = [];
  for (const id of new Set(layer)) {
    const st = byId.get(id);
    if (!st) refused.push({ id, reason: 'unknown' });
    else if (snapshot.has(id)) refused.push({ id, reason: 'in-snapshot' });
    else if (nodes.has(st.s) && nodes.has(st.o)) refused.push({ id, reason: 'between-snapshot-nodes' });
    else statements.push(id);
  }
  return { statements: statements.sort(), refused };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** A snapshot file read as untrusted input: the shape, a slug id and string statement ids, or an error. */
export function readSnapshot(value: unknown): GraphSnapshot {
  if (!isRecord(value) || value.format !== SNAPSHOT_FORMAT) throw new Error('Not a graph snapshot');
  const { id, source, statements, notHeld } = value;
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(id)) throw new Error('A snapshot id is lower case letters, digits and hyphens');
  if (!isRecord(source) || typeof source.file !== 'string' || typeof source.sha256 !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(String(source.madeAt))) throw new Error(`Snapshot ${id}: invalid source`);
  if (!Array.isArray(statements) || !statements.every(s => typeof s === 'string')) throw new Error(`Snapshot ${id}: invalid statement list`);
  if (!isRecord(notHeld) || !['unknownStatement', 'unknownNode', 'otherPredicate'].every(k => isCount(notHeld[k]))) throw new Error(`Snapshot ${id}: invalid counts`);
  return {
    format: SNAPSHOT_FORMAT, id, source: { file: source.file, sha256: source.sha256, madeAt: String(source.madeAt) }, statements: [...statements],
    notHeld: { unknownStatement: Number(notHeld.unknownStatement), unknownNode: Number(notHeld.unknownNode), otherPredicate: Number(notHeld.otherPredicate) },
  };
}
