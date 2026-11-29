import { describe, expect, it } from "vitest";
import {
  formatDate,
  modelBreakdown,
  modelSummary,
  modelsDisagree,
  normsFor,
  predicateLabel,
  reviewOrder,
  statement,
  validityText,
} from "../src/index.js";
import type { GraphPackage as Sample, PackageRelation as SampleRelation } from "@mappingthelaw/core";

const rel = (id: string, p: string, agree: number, answered: number, extra: Partial<SampleRelation> = {}): SampleRelation => ({
  id,
  s: "A",
  p,
  o: "B",
  applicability: { mode: "atemporal" },
  modelAssessment: { asked: 9, answered, agree, carried: 0, reject: 0, counterProposal: answered - agree },
  curation: null,
  expertStatus: "offen",
  ...extra,
});

const sample: Sample = {
  format: "mappingthelaw-sample-v0",
  package: "Test",
  scope: "§§ 60–67 SGB I",
  knownAt: "2026-11-23",
  source: { repository: "test", commit: "0000000" },
  note: "",
  concepts: [
    { id: "A", label: "Versagung", definition: null, paragraphs: ["66"] },
    { id: "B", label: "Aufforderung zur Mitwirkung", definition: null, paragraphs: ["60", "66"] },
    { id: "C", label: "Anderes", definition: null, paragraphs: ["63"] },
  ],
  norms: [
    { paragraph: "60", citation: "§ 60 SGB I", title: null, url: "https://www.gesetze-im-internet.de/sgb_1/__60.html", checkedAt: null },
    { paragraph: "63", citation: "§ 63 SGB I", title: null, url: "https://www.gesetze-im-internet.de/sgb_1/__63.html", checkedAt: null },
    { paragraph: "66", citation: "§ 66 SGB I", title: null, url: "https://www.gesetze-im-internet.de/sgb_1/__66.html", checkedAt: "2026-10-16" },
  ],
  relations: [],
  normLinks: [],
};

describe("statement", () => {
  it("writes a German sentence with quoted labels", () => {
    expect(statement(sample, rel("r", "requires", 1, 1))).toBe("„Versagung“ setzt „Aufforderung zur Mitwirkung“ voraus.");
    expect(statement(sample, rel("r", "broader_than", 1, 1))).toBe("„Versagung“ ist der Oberbegriff zu „Aufforderung zur Mitwirkung“.");
  });

  it("falls back to the raw relation type it does not know", () => {
    expect(statement(sample, rel("r", "unknown_type", 1, 1))).toBe("„Versagung“ – unknown_type – „Aufforderung zur Mitwirkung“.");
    expect(predicateLabel("unknown_type")).toBe("unknown_type");
  });
});

describe("dates and validity", () => {
  it("formats ISO dates the German way", () => {
    expect(formatDate("2023-01-01")).toBe("01.01.2023");
  });

  it("describes every validity shape", () => {
    expect(validityText({ mode: "open_ended", from: "2023-01-01" })).toBe("seit 01.01.2023");
    expect(validityText({ mode: "bounded", from: "2023-01-01", until: "2024-06-30" })).toBe("vom 01.01.2023 bis 30.06.2024");
    expect(validityText({ mode: "atemporal" })).toBe("ohne Zeitgrenzen im Datensatz");
    expect(validityText({ mode: "unspecified" })).toBe("Zeitraum nicht erfasst");
  });
});

describe("model assessment", () => {
  it("summarises agreement among the models that answered", () => {
    const m = { asked: 9, answered: 8, agree: 8, carried: 0, reject: 0, counterProposal: 0 };
    expect(modelSummary(m)).toBe("8 von 8 antwortenden Modellen stimmen zu");
    expect(modelsDisagree(m)).toBe(false);
  });

  it("breaks down disagreement, including silent models", () => {
    const m = { asked: 9, answered: 9, agree: 2, carried: 0, reject: 0, counterProposal: 7 };
    expect(modelBreakdown(m)).toBe("2 stimmen direkt zu · 7 Gegenvorschläge");
    expect(modelsDisagree(m)).toBe(true);
    expect(modelBreakdown({ asked: 9, answered: 8, agree: 7, carried: 0, reject: 1, counterProposal: 0 })).toBe(
      "7 stimmen direkt zu · 1 lehnt ab · 1 ohne Antwort",
    );
  });

  it("counts support carried over from a neighbouring question as agreement, not disagreement", () => {
    const m = { asked: 9, answered: 9, agree: 2, carried: 7, reject: 0, counterProposal: 0 };
    expect(modelSummary(m)).toBe("9 von 9 antwortenden Modellen stimmen zu");
    expect(modelBreakdown(m)).toBe("2 stimmen direkt zu · 7 über eine Nachbarfrage");
    expect(modelsDisagree(m)).toBe(false);
  });

  it("handles a relation no model answered", () => {
    expect(modelSummary({ asked: 9, answered: 0, agree: 0, carried: 0, reject: 0, counterProposal: 0 })).toBe(
      "Keine Antwort von 9 gefragten Modellen",
    );
  });
});

describe("review order", () => {
  it("puts the strongest disagreement first and keeps ties stable", () => {
    const s = { ...sample, relations: [rel("full", "requires", 8, 8), rel("weak", "requires", 2, 9), rel("mid", "related_to", 5, 9)] };
    expect(reviewOrder(s).map((r) => r.id)).toEqual(["weak", "mid", "full"]);
  });

  it("does not change the input order", () => {
    const relations = [rel("full", "requires", 8, 8), rel("weak", "requires", 2, 9)];
    reviewOrder({ ...sample, relations });
    expect(relations.map((r) => r.id)).toEqual(["full", "weak"]);
  });
});

describe("norms for a relation", () => {
  it("collects the paragraphs of both concepts, once each, in package order", () => {
    const norms = normsFor(sample, rel("r", "requires", 1, 1));
    expect(norms.governing).toEqual([]);
    expect(norms.other.map((n) => n.paragraph)).toEqual(["60", "66"]);
  });

  it("puts paragraphs a concept is governed by first and does not repeat them", () => {
    const link = {
      id: "g",
      concept: "B",
      paragraph: "66",
      applicability: { mode: "atemporal" },
      modelAssessment: { asked: 9, answered: 1, agree: 1, carried: 0, reject: 0, counterProposal: 0 },
      curation: null,
      expertStatus: "offen" as const,
    };
    const norms = normsFor({ ...sample, normLinks: [link] }, rel("r", "requires", 1, 1));
    expect(norms.governing.map((n) => n.paragraph)).toEqual(["66"]);
    expect(norms.other.map((n) => n.paragraph)).toEqual(["60"]);
  });
});
