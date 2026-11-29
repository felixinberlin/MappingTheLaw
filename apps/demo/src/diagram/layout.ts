// Deterministic diagram layout for a review package. Pure: same sample in,
// same coordinates out. Positions are computed once for the whole graph, so
// every growth step (see growthOrder) shows nodes at the same place, which
// keeps screenshots and video frames aligned.
//
// Layout: one column per paragraph of the package, the norm on top, the
// concepts below the paragraph they belong to.

import { predicateInfo } from "@mappingthelaw/package-text";
import { modelsDisagree } from "@mappingthelaw/package-text";
import type { Sample } from "../sample/types.js";

export const LAYOUT = {
  margin: 24,
  columnWidth: 176,
  /** Width of a paragraph column without concepts. */
  emptyColumnWidth: 104,
  columnGap: 56,
  normHeight: 44,
  normToConcepts: 96,
  conceptGap: 40,
  lineHeight: 16,
  paddingY: 10,
  maxChars: 20,
  /** Rough width of one character at the concept font size, for the fit test. */
  charWidth: 7.2,
} as const;

export interface DiagramNode {
  id: string;
  kind: "norm" | "concept";
  lines: string[];
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DiagramEdge {
  id: string;
  kind: "relation" | "normLink";
  from: string;
  to: string;
  /** Short German label of the relation type; empty for norm links. */
  label: string;
  symmetric: boolean;
  disagree: boolean;
  /** SVG path from the border of `from` to the border of `to`. */
  path: string;
  /** Where the label sits. */
  labelX: number;
  labelY: number;
}

export interface Diagram {
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export const normNodeId = (paragraph: string) => `norm:${paragraph}`;

/** Greedy word wrap; a single word longer than the limit stays whole. */
export function wrap(text: string, maxChars: number = LAYOUT.maxChars): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Column (paragraph) of each concept. Options are the paragraphs the concept
 * belongs to; if it has governed_by links to some of them, only those count.
 * Concepts with fewer options are placed first, each into its least loaded
 * option (ties: earlier paragraph), so crowded paragraphs spread out.
 */
export function assignColumns(sample: Sample): Map<string, string> {
  const order = sample.norms.map((n) => n.paragraph);
  const load = new Map(order.map((p) => [p, 0]));
  const linked = new Map<string, Set<string>>();
  for (const link of sample.normLinks) {
    linked.set(link.concept, (linked.get(link.concept) ?? new Set()).add(link.paragraph));
  }
  const options = (id: string, paragraphs: string[]) => {
    const own = paragraphs.filter((p) => load.has(p));
    const viaLink = own.filter((p) => linked.get(id)?.has(p));
    const chosen = viaLink.length > 0 ? viaLink : own.length > 0 ? own : [order[0]!];
    return chosen.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  };

  const concepts = sample.concepts
    .map((c) => ({ id: c.id, label: c.label, options: options(c.id, c.paragraphs) }))
    .sort((a, b) => a.options.length - b.options.length || a.label.localeCompare(b.label, "de"));

  const column = new Map<string, string>();
  for (const c of concepts) {
    let best = c.options[0]!;
    for (const p of c.options) if (load.get(p)! < load.get(best)!) best = p;
    column.set(c.id, best);
    load.set(best, load.get(best)! + 1);
  }
  return column;
}

export function layoutDiagram(sample: Sample): Diagram {
  const L = LAYOUT;
  const nodes = new Map<string, DiagramNode>();
  const columnX = new Map<string, number>();

  const column = assignColumns(sample);
  const occupied = new Set(column.values());
  let x = L.margin;
  for (const norm of sample.norms) {
    const w = occupied.has(norm.paragraph) ? L.columnWidth : L.emptyColumnWidth;
    columnX.set(norm.paragraph, x);
    nodes.set(normNodeId(norm.paragraph), {
      id: normNodeId(norm.paragraph),
      kind: "norm",
      lines: [norm.label ?? norm.paragraph],
      x,
      y: L.margin,
      w,
      h: L.normHeight,
    });
    x += w + L.columnGap;
  }

  const nextY = new Map(sample.norms.map((n) => [n.paragraph, L.margin + L.normHeight + L.normToConcepts]));
  const concepts = [...sample.concepts].sort(
    (a, b) =>
      sample.norms.findIndex((n) => n.paragraph === column.get(a.id)) -
        sample.norms.findIndex((n) => n.paragraph === column.get(b.id)) || a.label.localeCompare(b.label, "de"),
  );
  for (const concept of concepts) {
    const paragraph = column.get(concept.id)!;
    const lines = wrap(concept.label);
    const h = lines.length * L.lineHeight + 2 * L.paddingY;
    const y = nextY.get(paragraph)!;
    nodes.set(concept.id, { id: concept.id, kind: "concept", lines, x: columnX.get(paragraph)!, y, w: L.columnWidth, h });
    nextY.set(paragraph, y + h + L.conceptGap);
  }

  // Several relations between the same two concepts get parallel curves,
  // spread around the straight line, so their labels do not overlap.
  const pairKey = (a: string, b: string) => (a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`);
  const pairSize = new Map<string, number>();
  for (const rel of sample.relations) pairSize.set(pairKey(rel.s, rel.o), (pairSize.get(pairKey(rel.s, rel.o)) ?? 0) + 1);
  const pairSeen = new Map<string, number>();
  const offsetFor = (s: string, o: string) => {
    const key = pairKey(s, o);
    const index = pairSeen.get(key) ?? 0;
    pairSeen.set(key, index + 1);
    return (index - ((pairSize.get(key) ?? 1) - 1) / 2) * PAIR_SPACING;
  };

  const edges: DiagramEdge[] = [
    ...sample.relations.map((rel) => {
      const info = predicateInfo(rel.p);
      return route(nodes.get(rel.s)!, nodes.get(rel.o)!, offsetFor(rel.s, rel.o), {
        id: rel.id,
        kind: "relation" as const,
        from: rel.s,
        to: rel.o,
        label: info?.short ?? rel.p,
        symmetric: info?.symmetric ?? false,
        disagree: modelsDisagree(rel.modelAssessment),
      });
    }),
    ...sample.normLinks.map((link) =>
      route(nodes.get(link.concept)!, nodes.get(normNodeId(link.paragraph))!, 0, {
        id: link.id,
        kind: "normLink" as const,
        from: link.concept,
        to: normNodeId(link.paragraph),
        label: "",
        symmetric: false,
        disagree: modelsDisagree(link.modelAssessment),
      }),
    ),
  ];

  const all = [...nodes.values()];
  return {
    // Room on the right for edges that bend out of the last column.
    width: Math.max(...all.map((n) => n.x + n.w)) + L.columnGap + L.margin,
    height: Math.max(...all.map((n) => n.y + n.h)) + L.margin,
    nodes: all,
    edges,
  };
}

type EdgeBase = Omit<DiagramEdge, "path" | "labelX" | "labelY">;

/** Distance between parallel curves of relations that share both concepts. */
const PAIR_SPACING = 40;

/** Point where the line from the centre of `n` towards (tx, ty) leaves its box. */
function border(n: DiagramNode, tx: number, ty: number): [number, number] {
  const cx = n.x + n.w / 2;
  const cy = n.y + n.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const scale = 1 / Math.max(Math.abs(dx) / (n.w / 2), Math.abs(dy) / (n.h / 2));
  return [cx + dx * scale, cy + dy * scale];
}

const round = (v: number) => Math.round(v * 10) / 10;

function route(a: DiagramNode, b: DiagramNode, offset: number, base: EdgeBase): DiagramEdge {
  const sameColumn = a.x === b.x;
  if (sameColumn) {
    // Nodes stacked in one column: bend out to the right so the edge does not
    // run through the boxes between them. The farther apart, the wider the
    // bend, so stacked edges fan out; parallel relations bend further.
    const x = a.x + a.w;
    const y1 = a.y + a.h / 2;
    const y2 = b.y + b.h / 2;
    const bulge = x + 18 + Math.min(LAYOUT.columnGap + 40, Math.abs(y2 - y1) * 0.18) + Math.abs(offset) + offset / 2;
    return {
      ...base,
      path: `M ${round(x)} ${round(y1)} C ${round(bulge)} ${round(y1)}, ${round(bulge)} ${round(y2)}, ${round(x)} ${round(y2)}`,
      labelX: round(bulge - 6),
      // Labels are wide and low: parallel relations stack them vertically.
      labelY: round((y1 + y2) / 2 + offset * 0.75),
    };
  }
  const [x1, y1] = border(a, b.x + b.w / 2, b.y + b.h / 2);
  const [x2, y2] = border(b, a.x + a.w / 2, a.y + a.h / 2);
  if (offset === 0) {
    return {
      ...base,
      path: `M ${round(x1)} ${round(y1)} L ${round(x2)} ${round(y2)}`,
      labelX: round((x1 + x2) / 2),
      labelY: round((y1 + y2) / 2),
    };
  }
  // Quadratic curve whose middle sits `offset` px beside the straight line.
  // The side is fixed by the pair, not by the edge direction, so edges in
  // opposite directions still spread apart.
  const flip = base.from < base.to ? 1 : -1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const nx = (-dy / length) * flip;
  const ny = (dx / length) * flip;
  const cx = (x1 + x2) / 2 + nx * offset * 2;
  const cy = (y1 + y2) / 2 + ny * offset * 2;
  return {
    ...base,
    path: `M ${round(x1)} ${round(y1)} Q ${round(cx)} ${round(cy)} ${round(x2)} ${round(y2)}`,
    labelX: round((x1 + 2 * cx + x2) / 4),
    labelY: round((y1 + 2 * cy + y2) / 4),
  };
}

/**
 * Order in which the graph grows, one edge per step: start from the concept
 * with the most connections, then add edges breadth-first by distance from it
 * (ties: by edge id). Step 0 shows that single node.
 */
export function growthOrder(diagram: Diagram): { start: string; edges: string[] } {
  const degree = new Map<string, number>();
  const neighbours = new Map<string, string[]>();
  for (const e of diagram.edges) {
    for (const [x, y] of [
      [e.from, e.to],
      [e.to, e.from],
    ] as const) {
      degree.set(x, (degree.get(x) ?? 0) + 1);
      neighbours.set(x, [...(neighbours.get(x) ?? []), y]);
    }
  }
  const label = (id: string) => diagram.nodes.find((n) => n.id === id)?.lines.join(" ") ?? id;
  const concepts = diagram.nodes.filter((n) => n.kind === "concept").map((n) => n.id);
  const start = [...concepts].sort(
    (a, b) => (degree.get(b) ?? 0) - (degree.get(a) ?? 0) || label(a).localeCompare(label(b), "de"),
  )[0]!;

  const distance = new Map<string, number>([[start, 0]]);
  const queue = [start];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const next of [...(neighbours.get(current) ?? [])].sort()) {
      if (!distance.has(next)) {
        distance.set(next, distance.get(current)! + 1);
        queue.push(next);
      }
    }
  }
  // Edges in parts of the graph not connected to the start come last.
  const far = Number.MAX_SAFE_INTEGER;
  const near = (e: DiagramEdge) => Math.min(distance.get(e.from) ?? far, distance.get(e.to) ?? far);
  const farEnd = (e: DiagramEdge) => Math.max(distance.get(e.from) ?? far, distance.get(e.to) ?? far);
  const edges = [...diagram.edges]
    .sort((a, b) => near(a) - near(b) || farEnd(a) - farEnd(b) || a.id.localeCompare(b.id))
    .map((e) => e.id);
  return { start, edges };
}

/**
 * Nodes and edges visible after `step` growth steps (0 = only the start
 * concept). The row of paragraphs is always shown as the frame; `linked`
 * names the nodes that already take part in a shown edge (or the start).
 */
export function visibleAt(diagram: Diagram, order: { start: string; edges: string[] }, step: number) {
  const shown = new Set(order.edges.slice(0, Math.max(0, step)));
  const edges = diagram.edges.filter((e) => shown.has(e.id));
  const linked = new Set([order.start, ...edges.flatMap((e) => [e.from, e.to])]);
  const nodes = diagram.nodes.filter((n) => n.kind === "norm" || linked.has(n.id));
  return { nodes, edges, linked };
}
