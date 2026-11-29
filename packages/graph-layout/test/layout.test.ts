// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { nodeKey, type ViewEdge, type ViewNode } from "@mappingthelaw/graph-model";
import { categoryGrouping, focusLayout, groupedLayout, lawGroup, type GraphGrouping } from "../src/index.js";

const concept = (id: string): ViewNode => ({ kind: "concept", id, label: id, definition: null });
const norm = (id: string): ViewNode => ({ kind: "norm", id, label: id, definition: null });
const edge = (subject: ViewNode, predicate: string, object: ViewNode): ViewEdge => ({
  taskKey: `${subject.id}|${predicate}|${object.id}`, subject, object, predicate, validity: "agreed",
  applicability: { mode: "atemporal", from: null, until: null }, humanReviewed: false, truth: 0.8,
});
const fact = concept("FACT_1"), doc = concept("DOC_1"), deadline = concept("DEADLINE_1"), plain = concept("PLAIN_1");
const law = norm("sgb2_59"), other = norm("bgb569");
const nodes = [fact, doc, deadline, plain, law, other];
const edges = [edge(doc, "evidence_for", fact), edge(fact, "triggers", deadline), edge(plain, "related_to", fact), edge(fact, "governed_by", law), edge(plain, "governed_by", other)];
const grouping = categoryGrouping({ FACT_1: "FACT", DOC_1: "DOCUMENT_TYPE", DEADLINE_1: "DEADLINE" });

describe("grouped layout", () => {
  const layout = groupedLayout(nodes, edges, grouping);
  it("places every node once, in a group of its kind", () => {
    expect([...layout.positions.keys()].sort()).toEqual(nodes.map(nodeKey).sort());
    expect(new Set([...layout.positions.values()].map((p) => `${p.x},${p.y}`)).size).toBe(nodes.length);
    for (const node of nodes) expect(layout.parent.get(nodeKey(node))).toMatch(new RegExp(`^group:${node.kind}:`));
  });
  it("puts the laws between the concept columns", () => {
    const x = (n: ViewNode) => layout.positions.get(nodeKey(n))!.x;
    expect(x(fact)).toBeLessThan(Math.min(x(law), x(other)));
    expect(x(deadline)).toBeGreaterThan(Math.max(x(law), x(other)));
  });
  it("gives the same positions again", () => {
    expect([...groupedLayout(nodes, edges, grouping).positions]).toEqual([...layout.positions]);
  });
  it("names only groups with members", () => {
    expect(layout.groups.map((g) => g.id).sort()).toEqual([...new Set(layout.parent.values())].sort());
  });
  it("never loses a node whose group no column names, nor a group name with a colon", () => {
    const custom: GraphGrouping = { conceptGroup: (n) => (n === fact ? "a:b" : "unnamed"), lawGroup: () => "unnamed", left: ["a:b"], laws: ["sgb2"], right: [] };
    const result = groupedLayout(nodes, edges, custom);
    expect(result.positions.size).toBe(nodes.length);
    expect(result.groups.map((g) => g.name).sort()).toEqual(["OTHER", "a:b", "other"]);
  });
  it("handles an empty graph, and category names from the prototype chain", () => {
    expect(groupedLayout([], []).positions.size).toBe(0);
    expect(categoryGrouping({}).conceptGroup(concept("constructor"))).toBe("OTHER");
  });
  it("groups norm keys by code", () => {
    expect(["sgb2_11b_2", "sgg86b", "bgb569"].map((id) => lawGroup({ id }))).toEqual(["sgb2", "sgg", "other"]);
  });
});

describe("focus layout", () => {
  const around = edges.filter((e) => e.subject === fact || e.object === fact);
  const { positions, side } = focusLayout(nodeKey(fact), around);
  it("shows what leads to the concept on the left and what follows on the right", () => {
    expect(positions.get(nodeKey(fact))).toEqual({ x: 0, y: 0 });
    expect(side.get(nodeKey(doc))).toBe("left");
    expect(side.get(nodeKey(deadline))).toBe("right");
    expect(side.get(nodeKey(law))).toBe("right");
    expect(side.get(nodeKey(plain))).toBe("left");
    expect(positions.size).toBe(5);
  });
});
