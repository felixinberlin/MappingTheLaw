// SPDX-License-Identifier: Apache-2.0
// Every generated link is followed: into the graph of release 0.1.0 and back
// into the example.
import { readFileSync } from "node:fs";
import { releaseToPackage, type GraphPackage, type ReleaseFiles } from "@mappingthelaw/core";
import { edgeKey, graphSelectionFromHash, nodeKey } from "@mappingthelaw/graph-model";
import { packageView } from "@mappingthelaw/package-view";
import { describe, expect, it } from "vitest";
import { graphLinks, listHash, listLinks, listTarget, pageOfHash, relationsOfNorm } from "../src/index.js";

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));
const file = (name: string) => read(`data/releases/0.1.0/${name}.json`);
const release = releaseToPackage({
  manifest: file("manifest"), concepts: file("concepts"), norms: file("norms"), relations: file("relations"), modelAssessments: file("model-assessments"),
} as ReleaseFiles);
const example = read("apps/demo/src/sample/mitwirkung.json") as GraphPackage;
const graph = packageView(release);
const inGraph = new Set([...graph.nodes.map(nodeKey), ...graph.edges.map(edgeKey)]);

describe.each([["example", example], ["release", release]] as const)("links from the %s into the graph", (source, shown) => {
  const links = graphLinks(shown, source);
  const opens = (hash: string) => inGraph.has(graphSelectionFromHash(hash)?.id ?? "");
  it("all open something that is there", () => {
    expect(shown.relations.filter((r) => !opens(links.relation(r)))).toEqual([]);
    expect(shown.concepts.filter((c) => !opens(links.concept(c.id)))).toEqual([]);
    expect(shown.norms.flatMap(links.norms).filter((l) => !opens(l.hash))).toEqual([]);
  });
  it("reach the same statement, not just any", () => {
    for (const relation of shown.relations) {
      const edge = graph.edges.find((e) => edgeKey(e) === graphSelectionFromHash(links.relation(relation))!.id)!;
      expect([edge.subject.id, edge.predicate, edge.object.id]).toEqual([relation.s, relation.p, relation.o]);
    }
  });
});

it("links norms of the example by their key, each key once", () => {
  const links = graphLinks(example, "example");
  const hashes = example.norms.flatMap(links.norms).map((l) => l.hash);
  expect(hashes.length).toBe(new Set(example.normLinks.map((l) => l.normKey)).size);
  expect(new Set(hashes).size).toBe(hashes.length);
  expect(links.norms({ paragraph: "unbekannt", citation: "", title: null, url: null, checkedAt: null })).toEqual([]);
});

describe("links back into the list", () => {
  const back = listLinks(example);
  it("exist for exactly the relations of the example, and open the same one", () => {
    const found = release.relations.flatMap((r) => back.relation(r.id) ?? []);
    expect(found).toHaveLength(example.relations.length);
    for (const relation of release.relations) {
      const target = listTarget(back.relation(relation.id) ?? "");
      if (!target || !("relation" in target)) continue;
      const opened = example.relations.find((r) => r.id === target.relation)!;
      expect([opened.s, opened.p, opened.o]).toEqual([relation.s, relation.p, relation.o]);
    }
  });
  it("open a norm only where the list then shows relations", () => {
    const targets = release.norms.flatMap((n) => back.norm(n.paragraph) ?? []).map(listTarget);
    // §§ 61–64 and 65a are in the release, but no concept of the example is governed by them.
    expect(targets).toEqual(["60", "65", "66", "67"].map((p) => ({ norm: `SGB I § ${p}` })));
    for (const target of targets) expect(relationsOfNorm(example, (target as { norm: string }).norm).length).toBeGreaterThan(0);
    expect([back.norm("unbekannt"), back.relation("unbekannt")]).toEqual([null, null]);
  });
});

describe("list addresses", () => {
  it("can be read back, also with special characters", () => {
    for (const target of [{ relation: "A|requires|B&norm=x#y" }, { norm: "SGB I § 66" }, { form: true as const }]) expect(listTarget(listHash(target))).toEqual(target);
  });
  it("name their page and ignore what they do not know", () => {
    expect([pageOfHash("#paket&norm=x"), pageOfHash("#diagramm"), pageOfHash("")]).toEqual(["paket", "diagramm", ""]);
    for (const hash of ["", "#paket", "#paket&x=1", "#paket&norm=", "#diagramm&norm=x", `#paket&relation=${"x".repeat(1001)}`]) expect(listTarget(hash)).toBeNull();
  });
});
