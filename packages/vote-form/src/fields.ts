// SPDX-License-Identifier: Apache-2.0
// Which field a problem belongs to, so its message stands there. Pure.
import { looksLikeCaseData } from "@mappingthelaw/core";
import type { DraftProblem, VoteForm } from "./draft.js";

/** The fields in the order of the form. */
const FIELDS = ["choice", "scope", "predicate", "fundstelle", "quellenstand", "comment", "expert", "statement"] as const;
export type Field = (typeof FIELDS)[number];

export function fieldOf(problem: DraftProblem, form: VoteForm): Field {
  switch (problem) {
    case "choice_missing": return "choice";
    case "scope_required": return "scope";
    case "predicate_required":
    case "predicate_unchanged": return "predicate";
    case "citation_required": return "fundstelle";
    case "citation_incomplete": return form.fundstelle.trim() ? "quellenstand" : "fundstelle";
    case "case_data_suspected":
      // The same check as the core's, field by field.
      if (form.choice === "eingrenzen" && looksLikeCaseData(form.scopeNote)) return "scope";
      return looksLikeCaseData(form.fundstelle) ? "fundstelle" : "comment";
    case "statement_missing": return "statement";
    case "expert_id_invalid":
    case "unknown_expert": return "expert";
  }
}

/** Problems in the order of their fields, so a list of them matches the page. */
export function inFieldOrder(problems: readonly DraftProblem[], form: VoteForm): DraftProblem[] {
  const place = (problem: DraftProblem) => FIELDS.indexOf(fieldOf(problem, form));
  return [...problems].sort((a, b) => place(a) - place(b));
}
