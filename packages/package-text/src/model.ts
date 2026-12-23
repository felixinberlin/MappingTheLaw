// SPDX-License-Identifier: Apache-2.0
// Pure presentation logic for the review package. No DOM, no state: every
// function here is unit-tested in test/model.test.ts.

import type { Applicability, GraphPackage, ModelAssessment, PackageNorm, PackageRelation } from "@mappingthelaw/core";
import { predicateInfo } from "./predicates.js";
import { packageText } from "./text.js";

export function predicateLabel(p: string): string {
  return predicateInfo(p)?.short ?? p;
}

export function conceptLabel(sample: GraphPackage, id: string): string {
  return sample.concepts.find((c) => c.id === id)?.label ?? id;
}

/** The statement experts judge, as one German sentence with quoted labels. */
export function statement(sample: GraphPackage, rel: PackageRelation): string {
  const s = packageText("quoted", { label: conceptLabel(sample, rel.s) });
  const o = packageText("quoted", { label: conceptLabel(sample, rel.o) });
  const template = predicateInfo(rel.p)?.sentence ?? packageText("unknownSentence", { p: rel.p });
  return template.replace("{s}", s).replace("{o}", o);
}

export function formatDate(iso: string): string {
  const [y = "", m = "", d = ""] = iso.split("-");
  return packageText("date", { d, m, y });
}

export function validityText(a: Applicability): string {
  if (a.mode === "atemporal") return packageText("atemporal");
  if (a.from && a.until) return packageText("fromUntil", { from: formatDate(a.from), until: formatDate(a.until) });
  if (a.from) return packageText("since", { from: formatDate(a.from) });
  if (a.until) return packageText("until", { until: formatDate(a.until) });
  return packageText("periodMissing");
}

/** Support: direct agreement plus agreement carried over from a neighbouring question. */
export function modelSupport(m: ModelAssessment): number {
  return m.agree + m.carried;
}

/** Models disagree when not every model that answered supports the relation, in the counted rounds or in a later one. */
export function modelsDisagree(m: ModelAssessment): boolean {
  return (m.answered > 0 && modelSupport(m) < m.answered) || (m.later != null && m.later.agree < m.later.asked);
}

export function modelSummary(m: ModelAssessment): string {
  if (m.answered === 0) return packageText("noAnswer", { asked: m.asked });
  return packageText("support", { support: modelSupport(m), answered: m.answered });
}

/** Breakdown, e.g. "2 stimmen direkt zu · 7 über eine Nachbarfrage · 1 ohne Antwort". */
export function modelBreakdown(m: ModelAssessment): string {
  const parts = [packageText(m.agree === 1 ? "agreeOne" : "agreeMany", { n: m.agree })];
  if (m.carried > 0) parts.push(packageText("carried", { n: m.carried }));
  if (m.reject > 0) parts.push(packageText(m.reject === 1 ? "rejectOne" : "rejectMany", { n: m.reject }));
  if (m.counterProposal > 0) parts.push(packageText(m.counterProposal === 1 ? "counterOne" : "counterMany", { n: m.counterProposal }));
  const silent = m.asked - m.answered;
  if (silent > 0) parts.push(packageText("silent", { n: silent }));
  return parts.join(" · ");
}

/** What a later review round said, e.g. "Runde 11: 0 von 2 Prüfern für diese Verbindung"; null without one. */
export function modelLater({ later }: ModelAssessment): string | null {
  if (!later) return null;
  const n = /^pruefrunde-(\d+)/.exec(later.round)?.[1];
  const counts = { agree: later.agree, asked: later.asked };
  return n ? packageText("laterRound", { n, ...counts }) : packageText("later", counts);
}

/**
 * Review order: relations the models disagree on first (lowest share of
 * agreement first), then the rest; ties by statement, so the order is stable.
 */
export function reviewOrder(sample: GraphPackage): PackageRelation[] {
  const share = (r: PackageRelation) =>
    r.modelAssessment.answered === 0 ? 0 : modelSupport(r.modelAssessment) / r.modelAssessment.answered;
  return [...sample.relations].sort(
    (a, b) => share(a) - share(b) || statement(sample, a).localeCompare(statement(sample, b), "de"),
  );
}

export interface RelationNorms {
  /** Paragraphs a concept of the relation is linked to by governed_by. */
  governing: PackageNorm[];
  /** Other paragraphs the two concepts belong to. */
  other: PackageNorm[];
}

/** Norms of the package for a relation, the governing ones first; each once, in package order. */
export function normsFor(sample: GraphPackage, rel: PackageRelation): RelationNorms {
  const ends = new Set([rel.s, rel.o]);
  const governed = new Set(sample.normLinks.filter((l) => ends.has(l.concept)).map((l) => l.paragraph));
  const paragraphs = new Set(sample.concepts.filter((c) => ends.has(c.id)).flatMap((c) => c.paragraphs));
  return {
    governing: sample.norms.filter((n) => governed.has(n.paragraph)),
    other: sample.norms.filter((n) => paragraphs.has(n.paragraph) && !governed.has(n.paragraph)),
  };
}
