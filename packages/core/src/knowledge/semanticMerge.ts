// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Merging duplicate concepts as a redirect. A merge never edits or removes a canonical concept: the retired entry
// stays in its module (so trust-ledger records and pinned model votes still name it) and every view follows
// retired → survivor. A merge rests on a reviewed exact_match edge between the two entries (scripts/semantic-merge.mjs).

export interface ConceptMerge {
  /** The duplicate whose connections move. */
  retired: string;
  /** The entry that carries the concept from now on. */
  into: string;
  /** The trust-ledger relation_assertion (exact_match, reviewed) the merge rests on. */
  decision: string;
  mergedAt: string;
  by: string;
}

/** Problems with a merge table: no self-merge, no entry retired twice, no cycle, every id known. Chains are allowed. */
export function validateMerges(merges: readonly ConceptMerge[], concepts: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const retired = new Set<string>();
  for (const m of merges) {
    if (m.retired === m.into) problems.push(`${m.retired} cannot merge into itself`);
    for (const id of [m.retired, m.into]) if (!concepts.has(id)) problems.push(`unknown concept ${id}`);
    if (retired.has(m.retired)) problems.push(`${m.retired} is merged twice`);
    retired.add(m.retired);
  }
  if (!problems.length) {
    const into = new Map(merges.map(m => [m.retired, m.into]));
    for (const m of merges) {
      const seen = new Set([m.retired]);
      for (let id = m.into; into.has(id); id = into.get(id)!) if (seen.has(id)) { problems.push(`${m.retired} is part of a merge cycle`); break; } else seen.add(id);
    }
  }
  return problems;
}

/**
 * Where each retired concept ends up: a chain (A merged into B, later B into C) is followed to the last survivor,
 * so a group of duplicates collapses into one entry and undoing the later merge restores the earlier state.
 */
export function mergeSurvivors(merges: readonly ConceptMerge[]): Map<string, string> {
  const into = new Map(merges.map(m => [m.retired, m.into]));
  const survivors = new Map<string, string>();
  for (const retired of into.keys()) {
    let id = into.get(retired)!;
    for (let hops = 0; into.has(id) && hops <= into.size; hops++) id = into.get(id)!;
    survivors.set(retired, id);
  }
  return survivors;
}

interface Node { kind: string; id: string }
interface Edge { taskKey: string; subject: Node; object: Node; predicate: string }

/** How one connection travelled: moved to the survivor, folded into an equal connection, or absorbed by the merge. */
export type MergeTrace<E extends Edge> =
  | { kind: 'moved'; edge: E; from: string; to: string }
  | { kind: 'combined'; edge: E; into: string }
  | { kind: 'absorbed'; edge: E };

export type MergedEdge<E extends Edge> = E & {
  /** Endpoints this edge reached through a merge: the retired id and the survivor it now points to. */
  via: { from: string; to: string }[];
  /** Equal connections that the merge folded into this one (same type, same ends after the merge). */
  combined: E[];
};

const symmetric = new Set(['related_to', 'close_match', 'exact_match']);

/**
 * Re-points every edge at a retired concept to its survivor. An edge that becomes equal to another one is folded
 * into it (evidence kept, nothing double-counted); an edge between the two merged entries becomes the merge itself.
 * Edges come back in their input order; nothing is inferred beyond the redirect.
 */
export function applyMerges<E extends Edge>(edges: readonly E[], merges: readonly ConceptMerge[], side: (id: string) => Node & Record<string, unknown>,
  /** A person's reviewed edge: a model edge moved onto the same pair is folded into it, as without a merge (relations.ts). */
  isHuman: (edge: E) => boolean = () => false) {
  const into = mergeSurvivors(merges);
  const trace: MergeTrace<E>[] = [];
  const byKey = new Map<string, MergedEdge<E>>();
  const out: MergedEdge<E>[] = [];
  const point = (n: Node) => n.kind === 'concept' && into.has(n.id) ? side(into.get(n.id)!) : n;
  const touches = (e: E) => [e.subject, e.object].some(n => n.kind === 'concept' && into.has(n.id));
  // Connections that need no redirect are placed first, so an equal connection keeps the survivor's own edge visible.
  const order = edges.map((edge, index) => ({ edge, index })).sort((a, b) => Number(touches(a.edge)) - Number(touches(b.edge)) || a.index - b.index);
  const position = new Map<MergedEdge<E>, number>(), original = new Map<MergedEdge<E>, E>();
  for (const { edge, index } of order) {
    const subject = point(edge.subject), object = point(edge.object);
    const via = [edge.subject, edge.object].filter(n => n.kind === 'concept' && into.has(n.id)).map(n => ({ from: n.id, to: into.get(n.id)! }));
    if (via.length && subject.kind === object.kind && subject.id === object.id) { trace.push({ kind: 'absorbed', edge }); continue; }
    const ends = [`${subject.kind}:${subject.id}`, `${object.kind}:${object.id}`];
    if (symmetric.has(edge.predicate)) ends.sort();
    const identity = `${ends[0]} ${edge.predicate} ${ends[1]}`;
    const twin = byKey.get(identity);
    if (twin) {
      twin.combined.push(edge);
      twin.via.push(...via.filter(v => !twin.via.some(w => w.from === v.from)));
      trace.push({ kind: 'combined', edge, into: twin.taskKey });
      continue;
    }
    const merged = { ...edge, subject, object, via, combined: [] } as MergedEdge<E>;
    byKey.set(identity, merged); out.push(merged); position.set(merged, index); original.set(merged, edge);
    for (const v of via) trace.push({ kind: 'moved', edge, from: v.from, to: v.to });
  }
  const pair = (e: MergedEdge<E>) => [`${e.subject.kind}:${e.subject.id}`, `${e.object.kind}:${e.object.id}`].sort().join(' ');
  const decided = new Map(out.filter(isHuman).map(e => [pair(e), e]));
  const kept = out.filter(e => {
    const human = !isHuman(e) && e.via.length ? decided.get(pair(e)) : undefined;
    if (!human) return true;
    human.combined.push(original.get(e)!, ...e.combined);
    human.via.push(...e.via.filter(v => !human.via.some(w => w.from === v.from)));
    for (const t of trace) if (t.kind === 'moved' && t.edge.taskKey === e.taskKey) Object.assign(t, { kind: 'combined', into: human.taskKey });
    return false;
  });
  return { edges: kept.sort((a, b) => position.get(a)! - position.get(b)!), trace };
}
