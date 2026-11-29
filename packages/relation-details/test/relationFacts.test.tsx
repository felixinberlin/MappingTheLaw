// SPDX-License-Identifier: Apache-2.0
import type { GraphPackage, PackageRelation } from "@mappingthelaw/core";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { RelationFacts } from "../src/index.js";

const relation: PackageRelation = {
  id: "A|requires|B", s: "A", p: "requires", o: "B", applicability: { mode: "unspecified" },
  modelAssessment: { asked: 9, answered: 9, agree: 9, carried: 0, reject: 0, counterProposal: 0 },
  curation: "maintainer", expertStatus: "offen", evidenceStatus: "ausstehend",
  evidence: [{ kind: "model_cited", fundstelle: "§ 60 SGB I", url: null, quellenstand: null }],
};
const graph: GraphPackage = {
  format: "mappingthelaw-sample-v0", package: "Test", scope: "", knownAt: "2026-11-23", source: { repository: "test", commit: "0" }, note: "",
  concepts: [{ id: "A", label: "Antrag", definition: null, paragraphs: [] }, { id: "B", label: "Frist", definition: "Ein Zeitraum.", paragraphs: [] }],
  norms: [], relations: [relation], normLinks: [],
};

describe("relation facts", () => {
  const text = renderToString(<RelationFacts graph={graph} relation={relation} />).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  it("keeps full model agreement and curation apart from the expert status", () => {
    expect(text).toContain("9 von 9 antwortenden Modellen stimmen zu (keine Fachprüfung)");
    expect(text).toContain("vom Projekt gesichtet (keine Fachprüfung)");
    expect(text).toContain("offen · noch keine Stimmen von Fachleuten");
  });
  it("says that a statute named by a model is not checked, and that a period is missing", () => {
    expect(text).toContain("Von Modellen für diese Verbindung genannt");
    expect(text).toContain("Kein geprüfter Beleg");
    expect(text).toContain("Zeitraum nicht erfasst");
  });
});
