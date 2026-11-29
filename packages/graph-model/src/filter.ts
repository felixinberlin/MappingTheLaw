// SPDX-License-Identifier: Apache-2.0
// Filtered views of a graph without changing the graph itself.
import { nodeKey, type ViewEdge, type ViewNode } from "./types.js";

/** Whether a statement belongs in the view of a day (YYYY-MM-DD). */
export type HoldsAt<E> = (edge: E, date: string) => boolean;

/** Default rule: only statements whose period is agreed; both dates of a bounded period are included. */
export function agreedAt(edge: ViewEdge, date: string): boolean {
  const { mode, from, until } = edge.applicability;
  return edge.validity === "agreed" && (mode === "atemporal"
    || (mode === "open_ended" && !!from && from <= date)
    || (mode === "bounded" && !!from && !!until && from <= date && date <= until));
}

export interface GraphFilter {
  query?: string;
  predicate?: string;
  validAt?: string;
  focus?: string;
}

/** Filters only explicit statements. A matching node brings its directly connected edges, never inferred paths. */
export function filterGraph<E extends ViewEdge>(
  edges: readonly E[],
  filters: GraphFilter = {},
  holdsAt: HoldsAt<E> = agreedAt,
): { edges: E[]; nodes: ViewNode[] } {
  const q = filters.query?.trim().toLocaleLowerCase("de") ?? "";
  const matches = (n: ViewNode) => `${n.label} ${n.definition ?? ""}`.toLocaleLowerCase("de").includes(q);
  const visible = edges.filter(edge => (!q || matches(edge.subject) || matches(edge.object))
    && (!filters.predicate || edge.predicate === filters.predicate)
    && (!filters.focus || nodeKey(edge.subject) === filters.focus || nodeKey(edge.object) === filters.focus)
    && (!filters.validAt || holdsAt(edge, filters.validAt)));
  const nodes = new Map<string, ViewNode>();
  for (const edge of visible) for (const node of [edge.subject, edge.object]) nodes.set(nodeKey(node), node);
  return { edges: visible, nodes: [...nodes.values()].sort((a, b) => a.label.localeCompare(b.label, "de")) };
}
