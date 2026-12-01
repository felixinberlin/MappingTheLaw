// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { releaseToJsonLd, type ExportRelease } from "../src/index.js";

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`../../../data/releases/0.1.0/${name}.json`, import.meta.url), "utf8"));
const release = {
  manifest: read("manifest"), concepts: read("concepts"), norms: read("norms"), relations: read("relations"),
  modelAssessments: read("model-assessments"), expertStatus: read("expert-status"),
} as ExportRelease;

const small = (over: Partial<ExportRelease> = {}): ExportRelease => ({
  manifest: { release: "9.9.9", knownAt: "2026-11-23", domain: "test" },
  concepts: [{ id: "A", label: "=1+1", definition: 'Er sagt "ja",\nalso \\ gut' }, { id: "B", label: "Straße", definition: null }],
  norms: [], modelAssessments: [],
  relations: [{ id: "r1", s: "concept:A", p: "related_to", o: "concept:B", applicability: { mode: "unspecified" }, evidence: [], evidenceStatus: "ausstehend" }],
  expertStatus: [{ relationId: "r1", status: "strittig" }],
  ...over,
});
type Node = Record<string, unknown>;
const graph = (r: ExportRelease) => (releaseToJsonLd(r) as { "@graph": Node[] })["@graph"];

describe("release export", () => {
  it("holds all 668 relations of release 0.1.0 with their expert status", () => {
    const found = graph(release).filter((n) => n["@type"] === "rdf:Statement");
    expect(found).toHaveLength(668);
    expect(found.every((n) => n["mtl:expertStatus"] === "offen")).toBe(true);
  });
  it("stops when a status is missing, and shows a status as it is", () => {
    expect(() => releaseToJsonLd(small({ expertStatus: [] }))).toThrow("No expert status for r1");
    expect(JSON.stringify(releaseToJsonLd(small()))).toContain("strittig");
  });
});

describe("rights", () => {
  it("refuses a local build without cleared rights", () => {
    const local = small();
    expect(() => releaseToJsonLd({ ...local, manifest: { ...local.manifest, rights: "not-cleared" } })).toThrow("not cleared");
  });
});

describe("JSON-LD", () => {
  it("never states a relation as a plain fact", () => {
    const text = JSON.stringify(releaseToJsonLd(release));
    expect(text).not.toMatch(/skos:(related|broader|narrower|closeMatch|exactMatch)/);
    const nodes = graph(release).filter((n) => n["@type"] !== "rdf:Statement");
    expect(nodes.flatMap(Object.keys).filter((key) => /^mtl:(?!knownAt|sourceCheckedOn)/.test(key))).toEqual([]);
  });
  it("points only to nodes of the file, with unique ids", () => {
    const nodes = graph(release);
    const ids = new Set(nodes.map((n) => n["@id"]));
    expect(ids.size).toBe(nodes.length);
    for (const n of nodes.filter((x) => x["@type"] === "rdf:Statement"))
      for (const end of ["rdf:subject", "rdf:object"]) expect(ids.has((n[end] as Node)["@id"])).toBe(true);
  });
});
