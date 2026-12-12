// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { releaseRelationId } from "@mappingthelaw/core";
import { assessBase, preview, reviewPackage } from "../data/reviews/round-6/review.mjs";
import ballot from "../data/reviews/round-6/votes.json";
import round from "../data/reviews/round-6/round-6.json";
import base from "../data/releases/0.4.0/relations.json";
import assessments from "../data/releases/0.4.0/model-assessments.json";
import { createValidators, describeErrors } from "../scripts/schema-validator.mjs";

const validator = createValidators(new URL("../schemas", import.meta.url).pathname);

it("counts a single model vote per original related_to, including abstentions", () => {
  const votes = new Map(ballot.votes.map(v => [v.relationId, v.action]));
  expect(votes.size).toBe(141);
  expect([...votes.keys()].sort()).toEqual(base.filter(r => r.p === "related_to").map(r => r.id).sort());
  expect(["approve", "alternative", "abstain"].map(action => ballot.votes.filter(v => v.action === action).length))
    .toEqual([106, 6, 29]);
  const after = assessBase();
  expect(after).toHaveLength(assessments.length);
  for (const [i, old] of assessments.entries()) {
    const action = votes.get(old.relationId);
    const expected = { ...old };
    if (action) expected.asked++;
    if (action === "approve" || action === "alternative") {
      expected.answered++;
      if (action === "approve") expected.agree++;
      else expected.counterProposal++;
      expected.agreement = expected.counterProposal + expected.reject ? "disputed" : "agreed";
    }
    expect(after[i]).toEqual(expected);
  }
});

it("keeps all 24 proposals provisional, without inherited votes or expert approval", () => {
  const graph = preview();
  for (const [schema, rows] of [["concept", graph.concepts], ["relation", graph.relations], ["model-assessment", assessBase()]]) {
    const validate = validator(schema);
    for (const row of rows) expect(validate(row), describeErrors(validate.errors).join("\n")).toBe(true);
  }
  expect(graph.relations).toHaveLength(731);
  expect(graph.concepts).toHaveLength(269);
  const pkg = reviewPackage();
  expect(pkg.relations.filter(r => r.p === "related_to")).toHaveLength(135);
  const all = [...pkg.relations, ...pkg.normLinks];
  expect(all.every(r => r.expertStatus === "offen" && r.evidenceStatus === "ausstehend")).toBe(true);
  expect(round.proposals).toHaveLength(24);
  for (const { base: old, proposal: {s, p, o}, citation, fragment, note } of round.proposals) {
    const id = releaseRelationId(s, p, o);
    if (old) expect(all.some(r => r.id === old)).toBe(false);
    expect(all.find(r => r.id === id)).toMatchObject({ modelAssessment: { asked: 0 },
      evidence: expect.arrayContaining([expect.objectContaining({ fundstelle: citation, note: "„" + fragment + "“ — " + note })]) });
  }
  const residence = pkg.relations.find(r => r.s === "CONCEPT_AUFENTHALTSTITEL_24" && r.o === "CONCEPT_WOHNSITZREGELUNG");
  expect(residence.p).toBe("triggers");
  expect(new Set(residence.evidence.map(e => e.url))).toEqual(new Set([
    "https://www.gesetze-im-internet.de/aufenthg_2004/__12a.html",
    "https://www.gesetze-im-internet.de/aufenthg_2004/__24.html",
  ]));
  const premium = pkg.relations.filter(r => r.s === "CONCEPT_WEITERBILDUNGSPRAEMIE");
  expect(premium).toMatchObject([{p: "requires", o: "CONCEPT_WEITERBILDUNG_87A_ABS1"}]);
});
