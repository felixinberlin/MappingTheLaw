import { describe, expect, it } from "vitest";
import { assignColumns, growthOrder, LAYOUT, layoutDiagram, normNodeId, visibleAt, wrap, type DiagramNode } from "../src/diagram/layout.js";
import { modelsDisagree } from "@mappingthelaw/package-text";
import { sample } from "../src/sample/index.js";

const diagram = layoutDiagram(sample);
const byId = new Map(diagram.nodes.map((n) => [n.id, n]));
const overlap = (a: DiagramNode, b: DiagramNode) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("wrap", () => {
  it("breaks at word boundaries within the limit", () => {
    expect(wrap("Aufforderung zur Mitwirkung", 15)).toEqual(["Aufforderung", "zur Mitwirkung"]);
  });

  it("keeps a word longer than the limit whole", () => {
    expect(wrap("Rechtsfolgenbelehrung", 10)).toEqual(["Rechtsfolgenbelehrung"]);
  });
});

describe("layout", () => {
  it("is deterministic", () => {
    expect(layoutDiagram(sample)).toEqual(diagram);
  });

  it("draws one node per paragraph and per concept", () => {
    expect(diagram.nodes.filter((n) => n.kind === "norm")).toHaveLength(sample.norms.length);
    expect(diagram.nodes.filter((n) => n.kind === "concept")).toHaveLength(sample.concepts.length);
  });

  it("draws exactly one edge per relation and per norm link, nothing invented", () => {
    const expected = [...sample.relations.map((r) => r.id), ...sample.normLinks.map((l) => l.id)].sort();
    expect(diagram.edges.map((e) => e.id).sort()).toEqual(expected);
  });

  it("points every edge from subject to object, and norm links from concept to norm", () => {
    for (const rel of sample.relations) {
      const edge = diagram.edges.find((e) => e.id === rel.id)!;
      expect([edge.from, edge.to]).toEqual([rel.s, rel.o]);
    }
    for (const link of sample.normLinks) {
      const edge = diagram.edges.find((e) => e.id === link.id)!;
      expect([edge.from, edge.to]).toEqual([link.concept, normNodeId(link.paragraph)]);
    }
  });

  it("marks symmetric relation types and model disagreement from the data", () => {
    const relatedTo = diagram.edges.filter((e) => e.kind === "relation" && e.label === "hängt zusammen mit");
    expect(relatedTo.length).toBeGreaterThan(0);
    expect(relatedTo.every((e) => e.symmetric)).toBe(true);
    const disagree = sample.relations.filter((r) => modelsDisagree(r.modelAssessment)).length;
    expect(diagram.edges.filter((e) => e.kind === "relation" && e.disagree)).toHaveLength(disagree);
  });

  it("keeps every edge inside the canvas", () => {
    for (const edge of diagram.edges) {
      const numbers = edge.path.match(/-?\d+(\.\d+)?/g)!.map(Number);
      const xs = numbers.filter((_, i) => i % 2 === 0);
      const ys = numbers.filter((_, i) => i % 2 === 1);
      expect(Math.max(...xs), edge.id).toBeLessThanOrEqual(diagram.width);
      expect(Math.min(...xs), edge.id).toBeGreaterThanOrEqual(0);
      expect(Math.max(...ys), edge.id).toBeLessThanOrEqual(diagram.height);
    }
  });

  it("fits every text line inside its box", () => {
    for (const node of diagram.nodes.filter((n) => n.kind === "concept")) {
      for (const line of node.lines) {
        if (line.includes(" ")) expect(line.length * LAYOUT.charWidth, `${node.id}: ${line}`).toBeLessThanOrEqual(node.w - 12);
      }
    }
  });

  it("places no two nodes on top of each other and keeps all inside the canvas", () => {
    for (let i = 0; i < diagram.nodes.length; i++) {
      const a = diagram.nodes[i]!;
      expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= diagram.width && a.y + a.h <= diagram.height, a.id).toBe(true);
      for (let j = i + 1; j < diagram.nodes.length; j++) {
        const b = diagram.nodes[j]!;
        expect(overlap(a, b), `${a.id} / ${b.id}`).toBe(false);
      }
    }
  });

  it("puts concepts under the paragraph they are governed by when the data says so", () => {
    const column = assignColumns(sample);
    expect(column.get("DEC_REFUSAL_SGBI_66")).toBe("SGB I § 66");
    expect(column.get("CONCEPT_NACHHOLUNG_MITWIRKUNG")).toBe("SGB I § 67");
    expect(byId.get("DEC_REFUSAL_SGBI_66")!.x).toBe(byId.get(normNodeId("SGB I § 66"))!.x);
  });
});

describe("growth", () => {
  const order = growthOrder(diagram);

  it("starts with a single concept, the most connected one, in front of the paragraph row", () => {
    const start = visibleAt(diagram, order, 0);
    expect(start.edges).toHaveLength(0);
    expect(start.nodes.filter((n) => n.kind === "concept").map((n) => n.id)).toEqual([order.start]);
    expect(start.nodes.filter((n) => n.kind === "norm")).toHaveLength(sample.norms.length);
    expect([...start.linked]).toEqual([order.start]);
    expect(byId.get(order.start)!.kind).toBe("concept");
  });

  it("adds one edge per step and ends with the whole graph", () => {
    expect(order.edges).toHaveLength(diagram.edges.length);
    expect(new Set(order.edges).size).toBe(diagram.edges.length);
    expect(visibleAt(diagram, order, 3).edges).toHaveLength(3);
    const end = visibleAt(diagram, order, order.edges.length);
    expect(end.edges).toHaveLength(diagram.edges.length);
  });

  it("grows outwards: the first edge touches the start node", () => {
    const firstEdge = diagram.edges.find((e) => e.id === order.edges[0])!;
    expect([firstEdge.from, firstEdge.to]).toContain(order.start);
  });

  it("keeps node positions identical in every step", () => {
    const step = visibleAt(diagram, order, 5);
    for (const node of step.nodes) expect(node).toBe(byId.get(node.id));
  });
});

describe("edges between the same pair of concepts", () => {
  const pairKey = (from: string, to: string) => [from, to].sort().join(" ~ ");
  const groups = new Map<string, typeof diagram.edges>();
  for (const edge of diagram.edges.filter((e) => e.kind === "relation")) {
    const key = pairKey(edge.from, edge.to);
    groups.set(key, [...(groups.get(key) ?? []), edge]);
  }
  const shared = [...groups.values()].filter((g) => g.length > 1);

  it("exist in the sample (otherwise this test proves nothing)", () => {
    expect(shared.length).toBeGreaterThan(0);
  });

  // Same size estimate as the label background in DiagramSvg.
  const labelBox = (e: (typeof diagram.edges)[number]) => {
    const w = e.label.length * 6.2 + 10;
    return { x: e.labelX - w / 2, y: e.labelY - 9, w, h: 18 };
  };

  it("get separate paths and labels whose boxes do not overlap", () => {
    for (const group of shared) {
      expect(new Set(group.map((e) => e.path)).size, group[0]!.id).toBe(group.length);
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const a = labelBox(group[i]!);
          const b = labelBox(group[j]!);
          const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
          expect(overlap, `${group[i]!.id} / ${group[j]!.id}`).toBe(false);
        }
      }
    }
  });
});
