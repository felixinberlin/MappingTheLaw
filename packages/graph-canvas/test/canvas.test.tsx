// SPDX-License-Identifier: Apache-2.0
// The canvas parts run on Cytoscape itself, without a browser (headless).
import type { ViewEdge, ViewNode } from "@mappingthelaw/graph-model";
import cytoscape from "cytoscape";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { arrangeGraph } from "../src/arrange.js";
import { buildGraphElements, GraphCanvas, LineSample, RELATION_LOOK } from "../src/index.js";
import { syncElements } from "../src/motion.js";

const node = (kind: string, id: string): ViewNode => ({ kind, id, label: id, definition: null });
const edge = (subject: ViewNode, predicate: string, object: ViewNode, over: Partial<ViewEdge> = {}): ViewEdge => ({
  taskKey: `${subject.id}|${predicate}|${object.id}`, subject, object, predicate, validity: "agreed",
  applicability: { mode: "atemporal", from: null, until: null }, humanReviewed: false, truth: null, ...over,
});
const a = node("concept", "A"), b = node("concept", "B"), law = node("norm", "sgb2_7");
const nodes = [a, b, law];
const edges = [edge(a, "requires", b, { truth: 0.9 }), edge(a, "governed_by", law)];
const labels = { group: (g: { name: string }) => `G:${g.name}`, predicate: (p: string) => `P:${p}` };
const build = (arrangement: "groups" | "network", focus = "") => buildGraphElements(nodes, edges, arrangement, focus, labels);

describe("canvas elements", () => {
  it("draws every node and statement once, in labelled group boxes", () => {
    const cy = cytoscape({ headless: true, elements: build("groups") });
    expect(cy.nodes(":childless").map((n) => n.id()).sort()).toEqual(["concept:A", "concept:B", "norm:sgb2_7"]);
    expect(cy.edges().length).toBe(2);
    expect(cy.nodes(":parent").map((n) => String(n.data("label"))).sort()).toEqual(["G:OTHER", "G:sgb2"]);
  });
  it("marks a value only where the source has one, and no model value as a person's review", () => {
    const [valued, plain] = build("network").filter((e) => "source" in e.data).map((e) => e.data);
    expect(valued).toMatchObject({ truth: 0.9, human: 0 });
    expect(plain).not.toHaveProperty("truth");
  });
  it("writes relation names on the lines of a focus", () => {
    expect(build("groups", "concept:A").filter((e) => "source" in e.data).map((e) => e.data)).toMatchObject([{ relation: "P:requires" }, { relation: "P:governed_by" }]);
  });
});

describe("canvas changes", () => {
  it("removes, adds and keeps elements without starting over", () => {
    const cy = cytoscape({ headless: true, elements: build("network") });
    cy.getElementById("concept:A").position({ x: 7, y: 9 });
    syncElements(cy, buildGraphElements([a, law], [edges[1]!], "network", "", labels), false);
    expect(cy.elements().map((e) => e.id()).sort()).toEqual(["concept:A", "edge:A|governed_by|sgb2_7", "norm:sgb2_7"]);
    expect(cy.getElementById("concept:A").position()).toEqual({ x: 7, y: 9 });
  });
  it("puts a focused concept in the middle", () => {
    const cy = cytoscape({ headless: true, elements: build("groups", "concept:A") });
    arrangeGraph(cy, nodes, edges, "groups", "concept:A", undefined, { fit: false });
    expect(cy.getElementById("concept:A").position()).toEqual({ x: 0, y: 0 });
  });
});

it("names the canvas and draws a sample for every relation look", () => {
  const html = renderToString(<GraphCanvas nodes={nodes} edges={edges} selection={null} onSelect={() => {}} command={{ action: "fit", sequence: 0 }} labels={{ ...labels, canvas: "Graph" }} />);
  expect(html).toContain('role="img" aria-label="Graph"');
  for (const predicate of Object.keys(RELATION_LOOK)) expect(renderToString(<LineSample predicate={predicate} />)).toContain(`var(${RELATION_LOOK[predicate]!.color})`);
});
