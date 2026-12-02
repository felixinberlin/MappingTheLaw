// SPDX-License-Identifier: Apache-2.0
import { relationsAt, releaseRelationId } from "@mappingthelaw/core";
import { filterGraph } from "@mappingthelaw/graph-model";
import { releaseToJsonLd } from "@mappingthelaw/open-data";
import { packageView } from "@mappingthelaw/package-view";
import { describe, expect, it } from "vitest";
import { reviewGraph, reviewPackage } from "../data/reviews/brennholz/graph.ts";
import { carrying, delivery, fuel, hardship, storage } from "../data/reviews/brennholz/statements.ts";
import base from "../data/releases/0.1.0/relations.json";
import { createValidators, describeErrors } from "../scripts/schema-validator.mjs";

const validator = createValidators(new URL("../schemas", import.meta.url).pathname);
const graph = reviewGraph();
const pkg = reviewPackage();
const oldApplication = "CONCEPT_SGB2_ANTRAG_EINMONATIG_HEIZKOSTEN";
const relation = (left, p, right) => graph.relations.find(r => r.s === `concept:${left}` && r.p === p && r.o === right);

describe("Brennholz review graph", () => {
  it("uses the exchange schemas and preserves established IDs and expert status", () => {
    for (const [name, rows] of [["concept", graph.concepts], ["norm", graph.norms], ["relation", graph.relations], ["model-assessment", graph.modelAssessments]]) {
      const validate = validator(name);
      for (const row of rows) expect(validate(row), describeErrors(validate.errors).join("\n")).toBe(true);
    }
    const current = new Map(graph.relations.map(row => [row.id, row]));
    expect(graph.relations.every(r => r.id === releaseRelationId(r.s, r.p, r.o))).toBe(true);
    expect(new Set(graph.expertStatus.map(row => row.relationId))).toEqual(new Set(current.keys()));
    expect(graph.expertStatus.every(row => row.status === "offen")).toBe(true);
    expect(base.filter(r => !current.has(r.id))).toHaveLength(2);
    const newIds = graph.relations.filter(r => !base.some(b => b.id === r.id)).map(r => r.id);
    expect(graph.modelAssessments.filter(a => newIds.includes(a.relationId))).toEqual([]);
    const fuelRows = graph.relations.filter(r => r.s === `concept:${fuel}`).map(r => r.id);
    expect(graph.modelAssessments.filter(a => fuelRows.includes(a.relationId))).toEqual([]);
  });

  it("retrieves a specific fuel and hardship norm while leaving delivery and carrying open", () => {
    const matches = filterGraph(packageView(pkg).edges, { query: "Brennholz" });
    expect(matches.nodes.some(c => c.id === fuel)).toBe(true);
    expect(matches.nodes.some(c => c.id === "sgb2_22_1s1")).toBe(true);
    expect(relation(fuel, "governed_by", "norm:sgb2_22_1s1")?.evidenceStatus).toBe("ausstehend");
    expect(relation(fuel, "part_of", "concept:KDU_001")).toBeDefined();
    expect(relation(hardship, "governed_by", "norm:sgb2_21_6")).toBeDefined();
    expect(relation(storage, "related_to", `concept:${delivery}`)).toBeDefined();
    expect(relation(carrying, "related_to", `concept:${hardship}`)).toBeDefined();
    expect(graph.relations.filter(r => [delivery, storage, carrying].includes(r.s.slice(8))).every(r => r.p === "related_to")).toBe(true);
    for (const key of ["sgb5_38", "sgb9_78", "sgb11_36", "sgb12_70"]) {
      expect(graph.norms.find(n => n.key === key)).toMatchObject({ eli: "unresolved", quellenstand: null });
    }
  });

  it("keeps the historic heating-application association out of 2026 paths and exports its dates", () => {
    const historical = relationsAt(graph, "2026-07-01").filter(({ relation }) => [relation.s, relation.o].includes(`concept:${oldApplication}`));
    expect(historical).toHaveLength(2);
    expect(historical.every(r => r.status === "does_not_apply")).toBe(true);
    const exported = releaseToJsonLd(graph)["@graph"].filter(row => row["@type"] === "rdf:Statement");
    const historicalRows = exported.filter(row => historical.some(({ relation }) => row["@id"].endsWith(encodeURIComponent(relation.id))));
    expect(historicalRows).toHaveLength(2);
    expect(historicalRows.every(row => row["mtl:validUntil"]["@value"] === "2023-12-31" && row["mtl:expertStatus"] === "offen")).toBe(true);
  });
});
