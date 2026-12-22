// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { releaseRelationId } from "@mappingthelaw/core";
import { preview, reviewPackage } from "../data/reviews/round-7/review.mjs";
import round from "../data/reviews/round-7/round-7.json";
import base from "../data/releases/0.5.0/relations.json";
import { createValidators, describeErrors } from "../scripts/schema-validator.mjs";

const validator = createValidators(new URL("../schemas", import.meta.url).pathname);

it("keeps all 28 governed_by proposals valid, non-duplicate and without expert approval", () => {
  const graph = preview();
  for (const [schema, rows] of [["concept", graph.concepts], ["relation", graph.relations]]) {
    const validate = validator(schema);
    for (const row of rows) expect(validate(row), describeErrors(validate.errors).join("\n")).toBe(true);
  }
  expect(round.proposals).toHaveLength(28);
  expect(graph.relations).toHaveLength(base.length + 28);
  expect(graph.concepts).toHaveLength(269);

  const pkg = reviewPackage();
  const all = [...pkg.relations, ...pkg.normLinks];
  expect(all.every(r => r.expertStatus === "offen" && r.evidenceStatus === "ausstehend")).toBe(true);
  for (const { proposal: { s, p, o }, citation, fragment, note } of round.proposals) {
    const id = releaseRelationId(s, p, o);
    expect(p).toBe("governed_by");
    expect(all.find(r => r.id === id)).toMatchObject({
      modelAssessment: { asked: 0 },
      evidence: expect.arrayContaining([expect.objectContaining({ fundstelle: citation, note: "„" + fragment + "“ — " + note })]),
    });
  }
});
