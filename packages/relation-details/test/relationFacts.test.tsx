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

describe("a citation found in the statute text", () => {
  const checked: PackageRelation = {
    ...relation,
    evidence: [{ kind: "authored", fundstelle: "§ 60 Abs. 1 Satz 1 SGB I", url: "https://www.gesetze-im-internet.de/sgb_1/__60.html", quellenstand: "2026-12-02", note: "„Wer Sozialleistungen beantragt oder erhält“" }],
  };
  const text = renderToString(<RelationFacts graph={{ ...graph, relations: [checked] }} relation={checked} />).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  it("shows the quote and never calls the match an expert review", () => {
    expect(text).toContain("Vom Projekt zusammengestellte Belege");
    expect(text).toContain("keine Fachprüfung");
    expect(text).toContain("„Wer Sozialleistungen beantragt oder erhält“");
    expect(text).not.toMatch(/\bGeprüft\b/);
    expect(text).toContain("Kein geprüfter Beleg");
  });
});

describe("a citation that limits the relation", () => {
  const cite = (fundstelle: string, note: string) => ({ kind: "authored" as const, fundstelle, url: null, quellenstand: "2026-12-02", note });
  const textFor = (evidence: PackageRelation["evidence"]) => renderToString(<RelationFacts graph={graph} relation={{ ...relation, evidence }} />)
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  it("stands under its own heading, after the supporting quotes", () => {
    const text = textFor([cite("§ 24 Abs. 2 SGB X", "Ausnahme: „Von der Anhörung kann abgesehen werden“"), cite("§ 24 Abs. 1 SGB X", "„ist diesem Gelegenheit zu geben“")]);
    const order = ["Vom Projekt zusammengestellte Belege", "§ 24 Abs. 1 SGB X", "Ausnahmen und Sonderregeln", "(belegen die Verbindung nicht)", "§ 24 Abs. 2 SGB X"].map((part) => text.indexOf(part));
    expect(order.every((place) => place >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
  it("adds no heading without such a citation, also when a quote only mentions an exception", () => {
    expect(textFor([cite("§ 1 SGB X", "„Ausnahme: gilt nicht“")])).not.toContain("Ausnahmen und Sonderregeln");
  });
});

describe("language of the data", () => {
  const checked: PackageRelation = {
    ...relation,
    evidence: [{ kind: "authored", fundstelle: "§ 60 SGB I", url: null, quellenstand: null, note: "„Wer Sozialleistungen beantragt“" }],
  };
  const html = renderToString(<RelationFacts graph={{ ...graph, relations: [checked] }} relation={checked} />);
  it("marks terms, descriptions, citations and quotations as German, and only them", () => {
    expect(html).toContain('<span lang="de">Frist</span>');
    expect(html).toContain('<dd lang="de">Ein Zeitraum.</dd>');
    expect(html).toContain('<span lang="de">§ 60 SGB I</span>');
    expect(html).toContain('<blockquote class="evidence-note" lang="de">„Wer Sozialleistungen beantragt“</blockquote>');
    expect(html).not.toMatch(/<dd lang="de">[^<]*Keine Beschreibung/);
  });
});
