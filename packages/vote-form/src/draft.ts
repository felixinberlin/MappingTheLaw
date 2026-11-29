// SPDX-License-Identifier: Apache-2.0
// The vote an expert drafts in the demo: built and checked with the core's
// rules, in the release's form of the relation, so votes:check and the
// release compute the same relation id and digest. Pure: no DOM, no clock.

import {
  relationDigest,
  releaseRelationId,
  validateVote,
  type ExpertVote,
  type VoteProblem,
  type VoteRelation,
} from "@mappingthelaw/core";
import type { PackageRelation } from "@mappingthelaw/core";

export const STATEMENT_ID = "allgemeine-einschaetzung-v1";

export const STATEMENT_TEXT =
  "Ich gebe eine allgemeine fachliche Einschätzung zu einer abstrakten Verbindung ab, in eigener Verantwortung und nicht für meinen Arbeitgeber oder Auftraggeber. Ich mache keine Angaben aus konkreten Fällen und verwende keine Informationen, die einer Verschwiegenheitspflicht unterliegen. Meine Einschätzung ist keine Rechtsberatung im Einzelfall. Ich bin einverstanden, dass sie unter meinem Pseudonym veröffentlicht wird, und kann diese Einwilligung jederzeit widerrufen.";

export type Choice = "zustimmen" | "eingrenzen" | "ablehnen" | "alternative" | "enthalten";

export interface VoteForm {
  expertId: string;
  choice: Choice | "";
  scopeNote: string;
  alternativePredicate: string;
  fundstelle: string;
  quellenstand: string;
  comment: string;
  confidence: "" | "hoch" | "mittel" | "niedrig";
  statementAccepted: boolean;
}

export const EMPTY_FORM: VoteForm = {
  expertId: "",
  choice: "",
  scopeNote: "",
  alternativePredicate: "",
  fundstelle: "",
  quellenstand: "",
  comment: "",
  confidence: "",
  statementAccepted: false,
};

export type DraftProblem = VoteProblem | "expert_id_invalid" | "choice_missing" | "statement_missing";

export const PROBLEM_LABELS: Record<DraftProblem, string> = {
  expert_id_invalid: "Pseudonym in der Form exp-… angeben (Kleinbuchstaben, Ziffern, Bindestrich).",
  choice_missing: "Eine Einschätzung wählen.",
  statement_missing: "Der Erklärung zur Stimme zustimmen.",
  citation_required: "Ein Einwand braucht eine Fundstelle.",
  citation_incomplete: "Fundstelle und Quellenstand (Datum) angeben.",
  predicate_required: "Welche Beziehung stimmt stattdessen?",
  predicate_unchanged: "Die vorgeschlagene Beziehung ist dieselbe wie bisher.",
  scope_required: "Beschreiben, wofür die Verbindung nur gilt.",
  case_data_suspected: "Der Text sieht nach Angaben aus einem Einzelfall aus (Nummer, Anschrift, Geburtsdatum, Telefon …). Bitte nur allgemein formulieren.",
  unknown_expert: "Das Pseudonym ist nicht im Register.",
};

/** The applicability as a release writes it (see scripts/build-release.mjs). */
function releaseApplicability(a: PackageRelation["applicability"]): VoteRelation["applicability"] {
  if (a.mode === "open_ended" && a.from) return { mode: "open_ended", from: a.from };
  if (a.mode === "bounded" && a.from && a.until) return { mode: "bounded", from: a.from, until: a.until };
  if (a.mode === "atemporal") return { mode: "atemporal" };
  return { mode: "unspecified" };
}

/** The relation in its release form: endpoints "concept:…", citations as the release keeps them. */
export function releaseForm(rel: PackageRelation): VoteRelation {
  const s = rel.s.includes(":") ? rel.s : `concept:${rel.s}`;
  const o = rel.o.includes(":") ? rel.o : `concept:${rel.o}`;
  return {
    id: rel.id.startsWith("rel:sha256:") ? rel.id : releaseRelationId(s, rel.p, o),
    s,
    p: rel.p,
    o,
    applicability: releaseApplicability(rel.applicability),
    evidence: (rel.evidence ?? []).map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })),
  };
}

const EXPERT_ID = /^exp-[a-z0-9][a-z0-9-]*$/;

/** Builds the vote file content, or lists every problem in German. */
export function draftVote(
  form: VoteForm,
  rel: PackageRelation,
  voteId: string,
): { ok: true; vote: ExpertVote & Record<string, unknown> } | { ok: false; problems: DraftProblem[] } {
  const problems: DraftProblem[] = [];
  if (!EXPERT_ID.test(form.expertId.trim())) problems.push("expert_id_invalid");
  if (!form.choice) problems.push("choice_missing");
  if (!form.statementAccepted) problems.push("statement_missing");
  const relation = releaseForm(rel);
  const citation = form.fundstelle.trim() || form.quellenstand.trim()
    ? { fundstelle: form.fundstelle.trim(), quellenstand: form.quellenstand.trim() }
    : undefined;
  const fields = {
    choice: (form.choice || "zustimmen") as Choice,
    ...(citation ? { citation } : {}),
    ...(form.choice === "alternative" && form.alternativePredicate ? { alternativePredicate: form.alternativePredicate } : {}),
    ...(form.choice === "eingrenzen" && form.scopeNote.trim() ? { scopeNote: form.scopeNote.trim() } : {}),
    ...(form.comment.trim() ? { comment: form.comment.trim() } : {}),
  };
  if (form.choice) problems.push(...validateVote(fields, relation));
  if (problems.length > 0) return { ok: false, problems: [...new Set(problems)] };
  return {
    ok: true,
    vote: {
      id: voteId,
      relationId: relation.id,
      relationDigest: relationDigest(relation),
      expertId: form.expertId.trim(),
      ...fields,
      ...(form.confidence ? { confidence: form.confidence } : {}),
      statement: STATEMENT_ID,
    },
  };
}
