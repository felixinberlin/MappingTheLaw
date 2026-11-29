// SPDX-License-Identifier: Apache-2.0
// Pure presentation logic for the review package. No DOM, no state: every
// function here is unit-tested in test/model.test.ts.

import type { Applicability, GraphPackage, ModelAssessment, PackageNorm, PackageRelation } from "@mappingthelaw/core";
import { predicateInfo } from "./predicates.js";

export function predicateLabel(p: string): string {
  return predicateInfo(p)?.short ?? p;
}

export function conceptLabel(sample: GraphPackage, id: string): string {
  return sample.concepts.find((c) => c.id === id)?.label ?? id;
}

/** The statement experts judge, as one German sentence with quoted labels. */
export function statement(sample: GraphPackage, rel: PackageRelation): string {
  const s = `„${conceptLabel(sample, rel.s)}“`;
  const o = `„${conceptLabel(sample, rel.o)}“`;
  const template = predicateInfo(rel.p)?.sentence ?? `{s} – ${rel.p} – {o}.`;
  return template.replace("{s}", s).replace("{o}", o);
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export function validityText(a: Applicability): string {
  if (a.mode === "atemporal") return "ohne Zeitgrenzen im Datensatz";
  if (a.from && a.until) return `vom ${formatDate(a.from)} bis ${formatDate(a.until)}`;
  if (a.from) return `seit ${formatDate(a.from)}`;
  if (a.until) return `bis ${formatDate(a.until)}`;
  return "Zeitraum nicht erfasst";
}

/** Support: direct agreement plus agreement carried over from a neighbouring question. */
export function modelSupport(m: ModelAssessment): number {
  return m.agree + m.carried;
}

/** Models disagree when not every model that answered supports the relation. */
export function modelsDisagree(m: ModelAssessment): boolean {
  return m.answered > 0 && modelSupport(m) < m.answered;
}

export function modelSummary(m: ModelAssessment): string {
  if (m.answered === 0) return `Keine Antwort von ${m.asked} gefragten Modellen`;
  return `${modelSupport(m)} von ${m.answered} antwortenden Modellen stimmen zu`;
}

/** Breakdown, e.g. "2 stimmen direkt zu · 7 über eine Nachbarfrage · 1 ohne Antwort". */
export function modelBreakdown(m: ModelAssessment): string {
  const parts = [`${m.agree} ${m.agree === 1 ? "stimmt" : "stimmen"} direkt zu`];
  if (m.carried > 0) parts.push(`${m.carried} über eine Nachbarfrage`);
  if (m.reject > 0) parts.push(`${m.reject} ${m.reject === 1 ? "lehnt" : "lehnen"} ab`);
  if (m.counterProposal > 0) parts.push(`${m.counterProposal} ${m.counterProposal === 1 ? "Gegenvorschlag" : "Gegenvorschläge"}`);
  const silent = m.asked - m.answered;
  if (silent > 0) parts.push(`${silent} ohne Antwort`);
  return parts.join(" · ");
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
