// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { releaseToCsv, releaseToCypher, releaseToJsonLd, type ExportRelease } from "../src/index.js";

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

/** Minimal RFC 4180 reader, so the test reads the file as a spreadsheet would. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]];
  let field = "", quoted = false;
  const body = text.replace(/^﻿/, "");
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quoted) {
      if (c === '"' && body[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false; else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { rows.at(-1)!.push(field); field = ""; }
    else if (c === "\r") { rows.at(-1)!.push(field); field = ""; rows.push([]); i++; }
    else field += c;
  }
  return rows.slice(0, -1);
}

describe("every format", () => {
  it("holds all 668 relations of release 0.1.0 with their expert status", () => {
    const [header, ...rows] = parseCsv(releaseToCsv(release)["verbindungen.csv"]);
    expect(rows).toHaveLength(668);
    expect(new Set(rows.map((r) => r.length))).toEqual(new Set([header!.length]));
    expect(new Set(rows.map((r) => r[header!.indexOf("fachstatus")]))).toEqual(new Set(["offen"]));
    expect(rows.every((r) => r[header!.indexOf("von_bezeichnung")] && r[header!.indexOf("zu_bezeichnung")])).toBe(true);

    const found = graph(release).filter((n) => n["@type"] === "rdf:Statement");
    expect(found).toHaveLength(668);
    expect(found.every((n) => n["mtl:expertStatus"] === "offen")).toBe(true);

    const lines = releaseToCypher(release).split("\n").filter((l) => l.startsWith("MATCH"));
    expect(lines).toHaveLength(668);
    expect(lines.every((l) => l.includes("expertStatus: 'offen'"))).toBe(true);
  });
  it.each([["CSV", releaseToCsv], ["JSON-LD", releaseToJsonLd], ["Cypher", releaseToCypher]] as const)("%s stops when a status is missing, and shows a status as it is", (_, write) => {
    expect(() => write(small({ expertStatus: [] }))).toThrow("No expert status for r1");
    expect(JSON.stringify(write(small()))).toContain("strittig");
  });
});

describe("CSV", () => {
  it("keeps quotes, commas and line breaks, and never starts a cell as a formula", () => {
    const rows = parseCsv(releaseToCsv(small())["begriffe.csv"]);
    expect(rows[1]).toEqual(["A", "'=1+1", 'Er sagt "ja",\nalso \\ gut']);
    expect(rows[2]).toEqual(["B", "Straße", ""]);
  });
});

describe("rights", () => {
  it.each([["CSV", releaseToCsv], ["JSON-LD", releaseToJsonLd], ["Cypher", releaseToCypher]] as const)("%s refuses a local build without cleared rights", (_, write) => {
    const local = small();
    expect(() => write({ ...local, manifest: { ...local.manifest, rights: "not-cleared" } })).toThrow("not cleared");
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

describe("Cypher", () => {
  it("cannot be broken out of by a text", () => {
    const text = releaseToCypher(small({ concepts: [{ id: "A", label: "x'}) DETACH DELETE n //\n\\", definition: null }, { id: "B", label: "B", definition: null }] }));
    expect(text).toContain("{label: 'x\\'}) DETACH DELETE n //\\n\\\\'}");
    expect(text.split("\n").filter((l) => l.includes("DETACH"))).toHaveLength(1);
  });
  it("refuses a relation type or kind it cannot write safely", () => {
    const relation = small().relations[0]!;
    expect(() => releaseToCypher(small({ relations: [{ ...relation, p: "x]->(b) DELETE b" }] }))).toThrow("Cypher type");
    expect(() => releaseToCypher(small({ relations: [{ ...relation, o: "other:B" }] }))).toThrow("Unknown kind");
  });
  it("exports Release 0.1.0 deterministically with unique constraints, exact node/edge counts, and no invented ELIs", () => {
    const first = releaseToCypher(release);
    expect(releaseToCypher(release)).toBe(first);
    const lines = first.split("\n");
    expect(lines.filter((l) => l.startsWith("CREATE CONSTRAINT "))).toEqual([
      "CREATE CONSTRAINT concept_id IF NOT EXISTS FOR (c:Concept) REQUIRE c.id IS UNIQUE;",
      "CREATE CONSTRAINT norm_id IF NOT EXISTS FOR (n:Norm) REQUIRE n.id IS UNIQUE;",
    ]);
    expect(lines.filter((l) => l.startsWith("MERGE (n:Concept "))).toHaveLength(262);
    const normLines = lines.filter((l) => l.startsWith("MERGE (n:Norm "));
    expect(normLines).toHaveLength(186);
    expect(normLines.every((l) => !l.includes("unresolved") && !l.includes("eli/"))).toBe(true);
    expect(lines.filter((l) => l.startsWith("MATCH "))).toHaveLength(668);
  });
});
