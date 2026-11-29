import { describe, expect, it } from "vitest";
import { releaseForm, type PackageRelation } from "@mappingthelaw/core";
import { draftVote, EMPTY_FORM, PROBLEM_LABELS, type VoteForm } from "../src/index.js";

const rel: PackageRelation = {
  id: "A|requires|B", s: "A", p: "requires", o: "B", applicability: { mode: "atemporal" },
  modelAssessment: { asked: 9, answered: 8, agree: 8, carried: 0, reject: 0, counterProposal: 0 },
  curation: null, expertStatus: "offen",
};
const base: VoteForm = { ...EMPTY_FORM, expertId: "exp-0b9d", statementAccepted: true };
const problems = (form: Partial<VoteForm>) => {
  const result = draftVote({ ...base, ...form }, rel, "vote-x");
  return result.ok ? [] : result.problems;
};

describe("vote draft", () => {
  it("accepts a plain agreement and fills id, relation id, digest and statement", () => {
    const result = draftVote({ ...base, choice: "zustimmen" }, rel, "vote-x");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.vote).toMatchObject({ id: "vote-x", expertId: "exp-0b9d", choice: "zustimmen", statement: "allgemeine-einschaetzung-v1" });
    expect(result.vote.relationId).toBe(releaseForm(rel).id);
    expect(result.vote.relationDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it.each([
    ["no pseudonym", { choice: "zustimmen" as const, expertId: "Max" }, "expert_id_invalid"],
    ["no choice", {}, "choice_missing"],
    ["no consent to the statement", { choice: "zustimmen" as const, statementAccepted: false }, "statement_missing"],
    ["an objection without citation", { choice: "ablehnen" as const }, "citation_required"],
    ["a citation without date", { choice: "ablehnen" as const, fundstelle: "§ 66 SGB I" }, "citation_incomplete"],
    ["a narrowing without description", { choice: "eingrenzen" as const, fundstelle: "§ 66 SGB I", quellenstand: "2026-11-23" }, "scope_required"],
    ["the same relation type as alternative", { choice: "alternative" as const, alternativePredicate: rel.p, fundstelle: "§ 66 SGB I", quellenstand: "2026-11-23" }, "predicate_unchanged"],
    ["case data in the comment", { choice: "zustimmen" as const, comment: "Wohnt in der Musterstraße 12." }, "case_data_suspected"],
  ])("refuses %s", (_, form, expected) => {
    expect(problems(form)).toContain(expected);
  });

  it("has a German label for every problem", () => {
    for (const label of Object.values(PROBLEM_LABELS)) expect(label.length).toBeGreaterThan(10);
  });
});
