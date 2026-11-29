// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import type { PackageRelation } from "@mappingthelaw/core";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { draftVote, EMPTY_FORM, fieldOf, inFieldOrder, PROBLEM_LABELS, VotePanel, type DraftProblem, type VoteForm } from "../src/index.js";

const rel: PackageRelation = {
  id: "A|requires|B", s: "A", p: "requires", o: "B", applicability: { mode: "atemporal" },
  modelAssessment: { asked: 9, answered: 8, agree: 8, carried: 0, reject: 0, counterProposal: 0 },
  curation: null, expertStatus: "offen",
};
const form = (over: Partial<VoteForm> = {}): VoteForm => ({ ...EMPTY_FORM, expertId: "exp-test", statementAccepted: true, ...over });

describe("form", () => {
  const html = renderToString(<VotePanel rel={rel} idPrefix="t" initiallyOpen />);
  it("offers the four choices as one group of radio buttons, each with a text", () => {
    expect(html.match(/type="radio"[^>]*name="t-choice"|name="t-choice"[^>]*type="radio"/g)).toHaveLength(4);
    expect(html.match(/class="vote-card-text"><strong>[^<]+<\/strong>/g)).toHaveLength(4);
  });
  it("uses each id once and labels point to existing fields", () => {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, target] of html.matchAll(/ for="([^"]+)"/g)) expect(ids).toContain(target);
  });
  it("shows no problems before the first try", () => {
    expect(html).not.toContain("aria-invalid");
    expect(html).not.toContain("vote-summary");
  });
});

describe("problems", () => {
  it("all belong to a field", () => {
    for (const problem of Object.keys(PROBLEM_LABELS) as DraftProblem[]) expect(fieldOf(problem, form()), problem).toBeTruthy();
  });
  it("are listed in the order of the fields", () => {
    const drafted = draftVote(EMPTY_FORM, rel, "x");
    expect(inFieldOrder(drafted.ok ? [] : drafted.problems, EMPTY_FORM)).toEqual(["choice_missing", "expert_id_invalid", "statement_missing"]);
  });
  it("stand where the mistake is", () => {
    const field = (problem: DraftProblem, over: Partial<VoteForm>) => {
      const drafted = draftVote(form(over), rel, "x");
      expect(drafted.ok ? [] : drafted.problems).toContain(problem);
      return fieldOf(problem, form(over));
    };
    const caseData = "Wohnt in der Musterstraße 12.";
    expect(field("citation_incomplete", { choice: "ablehnen", fundstelle: "§ 66 SGB I" })).toBe("quellenstand");
    expect(field("citation_incomplete", { choice: "ablehnen", quellenstand: "2026-11-23" })).toBe("fundstelle");
    expect(field("case_data_suspected", { choice: "zustimmen", comment: caseData })).toBe("comment");
    expect(field("case_data_suspected", { choice: "eingrenzen", scopeNote: caseData, fundstelle: "§ 66 SGB I", quellenstand: "2026-11-23" })).toBe("scope");
    // Text of a hidden field is not part of the vote, so it must not be blamed.
    expect(field("case_data_suspected", { choice: "zustimmen", scopeNote: caseData, comment: caseData })).toBe("comment");
  });
});

it("keeps the content of a vote file, whatever the form looks like", () => {
  expect(draftVote(form({ choice: "eingrenzen", scopeNote: " Nur nach Hinweis. ", fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23", confidence: "hoch" }), rel, "vote-x")).toEqual({
    ok: true,
    vote: JSON.parse(readFileSync(new URL("fixtures/vote.json", import.meta.url), "utf8")) as unknown,
  });
});
