// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  agreedAt, filterGraph, graphHash, graphSelectionFromHash, graphSelectionHash, graphTypeFromHash,
  isSymmetric, knownTypeFromHash, nodeKey, type ViewEdge, type ViewNode,
} from "../src/index.js";

const concept = (id: string, label = id): ViewNode => ({ kind: "concept", id, label, definition: null });
const norm = (id: string): ViewNode => ({ kind: "norm", id, label: id, definition: null });
const edge = (subject: ViewNode, predicate: string, object: ViewNode, over: Partial<ViewEdge> = {}): ViewEdge => ({
  taskKey: `${subject.id}|${predicate}|${object.id}`, subject, object, predicate, validity: "agreed",
  applicability: { mode: "atemporal", from: null, until: null }, humanReviewed: false, truth: null, ...over,
});
const a = concept("A", "Antrag"), b = concept("B", "Bescheid"), c = concept("C", "Frist");
const edges = [edge(a, "triggers", b), edge(b, "related_to", c), edge(a, "governed_by", norm("sgb1_16"))];

describe("filterGraph", () => {
  it("shows every statement without a filter, also those to norms", () => {
    const all = filterGraph(edges);
    expect(all.edges).toEqual(edges);
    expect(all.nodes.map(nodeKey).sort()).toEqual(["concept:A", "concept:B", "concept:C", "norm:sgb1_16"]);
  });
  it("keeps a focus to incident edges and infers no path", () => {
    expect(filterGraph(edges, { focus: "concept:C" }).edges).toEqual([edges[1]]);
  });
  it("combines search and type, and leaves no nodes for an empty result", () => {
    expect(filterGraph(edges, { query: " antrag ", predicate: "triggers" }).edges).toEqual([edges[0]]);
    expect(filterGraph(edges, { query: "nichts davon" })).toEqual({ edges: [], nodes: [] });
  });
  it("includes both dates of a bounded period", () => {
    const bounded = edge(a, "triggers", b, { applicability: { mode: "bounded", from: "2026-07-01", until: "2026-10-22" } });
    expect(["2026-06-30", "2026-07-01", "2026-10-22", "2026-10-23"].map((d) => agreedAt(bounded, d))).toEqual([false, true, true, false]);
  });
  it("leaves unclear periods out of a dated view unless the source brings its own rule", () => {
    const unclear = edge(a, "triggers", b, { validity: "disputed" });
    expect(filterGraph([unclear], { validAt: "2026-10-22" }).edges).toEqual([]);
    expect(filterGraph([unclear], { validAt: "2026-10-22" }, () => true).edges).toEqual([unclear]);
  });
});

describe("links", () => {
  it("round-trips concepts, norms and relations, including delimiters", () => {
    for (const selection of [
      { kind: "node" as const, id: "concept:CONCEPT_A" },
      { kind: "node" as const, id: "norm:SGB I § 66" },
      { kind: "edge" as const, id: "edge:A|related_to|B&type=x#y" },
    ]) expect(graphSelectionFromHash(graphSelectionHash(selection))).toEqual(selection);
  });
  it("keeps the relation type beside the selection and rejects unknown types", () => {
    const hash = graphHash({ kind: "node", id: "concept:A" }, "requires");
    expect(hash).toBe("#concept=A&type=requires");
    expect(graphTypeFromHash(hash)).toBe("requires");
    expect(graphHash(null, "requires")).toBe("#type=requires");
    expect(graphHash(null, "")).toBe("");
    expect(knownTypeFromHash(hash, ["triggers"])).toBe("");
    expect(knownTypeFromHash(hash, ["requires"])).toBe("requires");
  });
  it("selects nothing for page anchors, empty or oversized ids", () => {
    for (const hash of ["", "#graph-selection", "#concept=", `#concept=${"x".repeat(1001)}`])
      expect(graphSelectionFromHash(hash)).toBeNull();
  });
});

it("knows which relation types have no direction", () => {
  expect(["related_to", "close_match", "exact_match"].every(isSymmetric)).toBe(true);
  expect(isSymmetric("requires")).toBe(false);
});
