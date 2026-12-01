// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { NAMESPACE, type ExportRelease } from "@mappingthelaw/open-data";
import { PREDICATES } from "@mappingthelaw/package-text";
import { describe, expect, it } from "vitest";
import { standardsExports } from "../../../fixtures/synthetic-standards/exports.ts";
import { toNTriples, toTurtle } from "@mappingthelaw/rdf";
import { releaseToRdf, TERMS, vocabularyGraph } from "../src/index.js";

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`../../../data/releases/0.1.0/${name}.json`, import.meta.url), "utf8"));
const release = {
  manifest: read("manifest"), concepts: read("concepts"), norms: read("norms"), relations: read("relations"),
  modelAssessments: read("model-assessments"), expertStatus: read("expert-status"),
} as ExportRelease;
const RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";

describe("release as RDF", () => {
  const graph = releaseToRdf(release);

  it("keeps all 668 relations with one status each and no plain facts", () => {
    const statements = new Set(graph.triples.filter((t) => t.predicate === `${RDF}type` && t.object.value === `${RDF}Statement`).map((t) => t.subject.value));
    expect(statements.size).toBe(668);
    const status = graph.triples.filter((t) => t.predicate === `${NAMESPACE}expertStatus`);
    expect(status.map((t) => t.subject.value).sort()).toEqual([...statements].sort());
    const relationTypes = new Set(Object.keys(PREDICATES).map((p) => NAMESPACE + p));
    expect(graph.triples.filter((t) => relationTypes.has(t.predicate))).toEqual([]);
  });

  it("shows a disputed status, and stops when a status is missing", () => {
    const [first, ...others] = release.expertStatus;
    const disputed = { ...release, expertStatus: [{ ...first!, status: "strittig" }, ...others] };
    expect(toTurtle(releaseToRdf(disputed))).toContain('mtl:expertStatus "strittig"');
    expect(() => releaseToRdf({ ...release, expertStatus: others })).toThrow("No expert status");
  });

  it("refuses a local build without cleared rights", () => {
    expect(() => releaseToRdf({ ...release, manifest: { ...release.manifest, rights: "not-cleared" } })).toThrow("not cleared");
  });

  it("writes the same text each time, with one line per triple in N-Triples", () => {
    expect(toTurtle(releaseToRdf(release))).toBe(toTurtle(graph));
    expect(toNTriples(graph).trimEnd().split("\n")).toHaveLength(graph.triples.length);
  });
});

describe("vocabulary", () => {
  const turtle = toTurtle(vocabularyGraph());

  it("describes every mtl: term used in the release and the PROV example", () => {
    const used = new Set<string>();
    for (const t of releaseToRdf(release).triples) {
      for (const iri of [t.predicate, t.object.kind === "iri" ? t.object.value : ""]) if (iri.startsWith(NAMESPACE)) used.add(iri.slice(NAMESPACE.length));
    }
    const { provenance } = standardsExports();
    expect(provenance).toContain(`@prefix mtl: <${NAMESPACE}> .`);
    for (const match of provenance.matchAll(/ mtl:([A-Za-z_]+)/g)) used.add(match[1]!);
    expect([...used].filter((name) => !Object.hasOwn(TERMS, name))).toEqual([]);
  });

  it("also describes every mtl: term the PROV writer can use", () => {
    const source = readFileSync(new URL("../../../scripts/prov-turtle.mjs", import.meta.url), "utf8");
    const names = [...source.matchAll(/"mtl:([A-Za-z_]+)"/g)].map((match) => match[1]!);
    expect(names.length).toBeGreaterThan(5);
    expect(names.filter((name) => !Object.hasOwn(TERMS, name))).toEqual([]);
  });

  it("explains terms without rules for drawing conclusions", () => {
    const allowed = new Set(["rdfs:label", "rdfs:comment", "rdfs:isDefinedBy", "dcterms:title", "dcterms:license"]);
    const prefixes = Object.entries(vocabularyGraph().prefixes);
    for (const t of vocabularyGraph().triples) {
      const [prefix, namespace] = prefixes.find(([, iri]) => t.predicate.startsWith(iri))!;
      const name = `${prefix}:${t.predicate.slice(namespace.length)}`;
      if (name !== "rdf:type") expect(allowed).toContain(name);
      else expect(t.object.value).toMatch(/^http:\/\/www\.w3\.org\/2002\/07\/owl#(Ontology|Class|ObjectProperty|DatatypeProperty)$/);
    }
    expect(turtle).toContain('rdfs:label "Fachstatus"@de');
  });
});
