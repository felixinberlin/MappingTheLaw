// SPDX-License-Identifier: Apache-2.0
// Graph measures the screens arrange the graph by (WG-02, Félix 18 November 2026: "the nodes will reorder and move").
// A statement's weight is its weighted value t (weightedTruth.ts): when the weights of the models change, the values
// change, and so do the order and the pull below. These are drawing aids: they say nothing about the law and are never
// shown as a value of a concept. Pure: no screen, no randomness, the same input gives the same order.

export interface WeightedLink { a: string; b: string; weight: number }

/** The weight a statement pulls with on the map: its value, or a middle value when it has none. */
export const linkWeight = (truth: number | null | undefined): number => (typeof truth === 'number' && truth > 0 ? truth : 0.5);

/**
 * Weighted PageRank on the undirected graph (power iteration, damping 0.85): a node is central when it is linked by
 * strong statements to central nodes. Isolated nodes keep the base share. The scores sum to 1.
 */
export function weightedPageRank(nodes: readonly string[], links: readonly WeightedLink[], { damping = 0.85, rounds = 30 } = {}): Map<string, number> {
  const n = nodes.length;
  if (!n) return new Map();
  const index = new Map(nodes.map((id, i) => [id, i]));
  const out = new Float64Array(n), around: { to: number; weight: number }[][] = nodes.map(() => []);
  for (const { a, b, weight } of links) {
    const i = index.get(a), j = index.get(b);
    if (i === undefined || j === undefined || i === j || !(weight > 0)) continue;
    around[i].push({ to: j, weight }); around[j].push({ to: i, weight });
    out[i] += weight; out[j] += weight;
  }
  let rank = new Float64Array(n).fill(1 / n);
  for (let round = 0; round < rounds; round++) {
    // A node without links hands its share to everyone, so the total stays 1.
    let dangling = 0;
    for (let i = 0; i < n; i++) if (!out[i]) dangling += rank[i];
    const next = new Float64Array(n).fill((1 - damping) / n + (damping * dangling) / n);
    for (let i = 0; i < n; i++) for (const { to, weight } of around[i]) next[to] += (damping * rank[i] * weight) / out[i];
    rank = next;
  }
  return new Map(nodes.map((id, i) => [id, rank[i]]));
}

/**
 * The weighted centre of a node's neighbours (the barycentre heuristic of layered drawing, Sugiyama et al. 1981, with
 * each neighbour counted by the weight of the statement): ordering a row by it shortens and uncrosses lines, and strong
 * statements pull harder than weak ones. A node without placed neighbours keeps its own place.
 */
export function weightedBarycentre(own: { x: number; y: number }, neighbours: readonly { x: number; y: number; weight: number }[]): { x: number; y: number } {
  const total = neighbours.reduce((sum, p) => sum + p.weight, 0);
  if (!(total > 0)) return own;
  return {
    x: neighbours.reduce((sum, p) => sum + p.x * p.weight, 0) / total,
    y: neighbours.reduce((sum, p) => sum + p.y * p.weight, 0) / total,
  };
}

/**
 * Spring of a statement in a force layout: a strong statement is short and stiff, a weak one long and loose. `base` is
 * the length at value 0.6 (the usual acceptance threshold).
 */
export function springFor(truth: number | null | undefined, base = 130): { length: number; elasticity: number } {
  const t = linkWeight(truth);
  return { length: Math.round(base * (1.6 - t)), elasticity: Math.round((0.08 + 0.42 * t) * 100) / 100 };
}
