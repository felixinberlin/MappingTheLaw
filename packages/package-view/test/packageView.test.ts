// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { releaseToPackage, type GraphPackage, type ReleaseFiles } from "@mappingthelaw/core";
import { groupedLayout } from "@mappingthelaw/graph-layout";
import { nodeKey } from "@mappingthelaw/graph-model";
import { describe, expect, it } from "vitest";
import { appliesAt, lawOf, packageView, unknownAt } from "../src/index.js";

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`../../../data/releases/0.1.0/${name}`, import.meta.url), "utf8"));
const release = releaseToPackage({
  manifest: read("manifest.json"), concepts: read("concepts.json"), norms: read("norms.json"),
  relations: read("relations.json"), modelAssessments: read("model-assessments.json"),
} as ReleaseFiles);
const example = JSON.parse(readFileSync(new URL("../../../apps/demo/src/sample/mitwirkung.json", import.meta.url), "utf8")) as GraphPackage;

describe.each([["release 0.1.0", release], ["the example", example]])("package view of %s", (_, graph) => {
  const view = packageView(graph);
  it("shows every relation and every norm link exactly once", () => {
    expect(view.edges.map((e) => e.taskKey).sort()).toEqual([...graph.relations, ...graph.normLinks].map((r) => r.id).sort());
    expect(new Set(view.edges.map((e) => e.taskKey)).size).toBe(view.edges.length);
    for (const edge of view.edges) expect(Boolean(edge.relation) !== Boolean(edge.normLink)).toBe(true);
  });
  it("shows every concept and norm, and places each one", () => {
    expect(view.nodes.length).toBe(graph.concepts.length + graph.norms.length);
    const layout = groupedLayout(view.nodes, view.edges, view.grouping);
    expect([...layout.positions.keys()].sort()).toEqual(view.nodes.map(nodeKey).sort());
  });
  it("never shows model results or curation as a person's review", () => {
    expect(view.edges.some((e) => e.humanReviewed || e.humanDecision)).toBe(false);
  });
  it("marks exactly the statements without a recorded period", () => {
    for (const edge of view.edges) expect(edge.validity === "agreed").toBe(edge.applicability.mode !== "unspecified");
  });
});

it("holds all 668 statements of the release", () => {
  expect(packageView(release).edges).toHaveLength(668);
});

it("recognises the law of every norm of the release", () => {
  expect(release.norms.filter((n) => !lawOf(n.label ?? n.citation)).map((n) => n.label)).toEqual([]);
  expect(["§ 41a Abs. 3 SGB II", "SGB I § 66", "§ 102 SGB X", "§ 5 SGB XII", "§ 86b SGG", "§ 569 BGB", "§ 18 AsylbLG", "§ 7 SGB V", "§ 1 SGB VIII", "Text"].map(lawOf))
    .toEqual(["SGB II", "SGB I", "SGB X", "SGB XII", "SGG", "BGB", "AsylbLG", "SGB V", "SGB VIII", undefined]);
});

it("puts laws with few norms into the shared box", () => {
  const { grouping, nodes, edges } = packageView(release);
  expect(grouping.laws).toContain("SGB II");
  expect(grouping.laws).not.toContain("AsylG");
  const asylG = nodes.find((n) => n.kind === "norm" && grouping.lawGroup(n) === "AsylG")!;
  expect(groupedLayout(nodes, edges, grouping).parent.get(nodeKey(asylG))).toBe("group:norm:other");
});

it("never shows an unknown period as applying, and counts it", () => {
  const { edges } = packageView(release);
  const unknown = edges.filter((e) => e.applicability.mode === "unspecified");
  expect(unknown.length).toBeGreaterThan(0);
  expect(unknown.some((e) => appliesAt(e, "2026-11-29"))).toBe(false);
  expect(unknownAt(edges, "2026-11-29")).toBe(unknown.length);
  expect([appliesAt(edges[0]!, "2026-02-31"), unknownAt(edges, "")]).toEqual([false, 0]);
});

it("keeps a statement whose end is missing from the package", () => {
  const view = packageView({ ...example, concepts: [] });
  expect(view.edges).toHaveLength(example.relations.length + example.normLinks.length);
});
