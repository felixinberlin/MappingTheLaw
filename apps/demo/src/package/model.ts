// Pure presentation logic for the review package. No DOM, no state: every
// function here is unit-tested in test/model.test.ts.

import type { Applicability, ModelAssessment, Sample, SampleNorm, SampleRelation } from "../sample/types.js";

interface PredicateText {
  /** Short label for the list, e.g. "setzt voraus". */
  short: string;
  /** Sentence with placeholders {s} and {o}. */
  sentence: string;
}

const PREDICATES: Record<string, PredicateText> = {
  requires: { short: "setzt voraus", sentence: "{s} setzt {o} voraus." },
  related_to: { short: "hängt zusammen mit", sentence: "{s} hängt mit {o} zusammen." },
  broader_than: { short: "umfasst", sentence: "{s} ist der Oberbegriff zu {o}." },
  part_of: { short: "ist Teil von", sentence: "{s} ist Teil von {o}." },
};

export function predicateLabel(p: string): string {
  return PREDICATES[p]?.short ?? p;
}

export function conceptLabel(sample: Sample, id: string): string {
  return sample.concepts.find((c) => c.id === id)?.label ?? id;
}

/** The statement experts judge, as one German sentence with quoted labels. */
export function statement(sample: Sample, rel: SampleRelation): string {
  const s = `„${conceptLabel(sample, rel.s)}“`;
  const o = `„${conceptLabel(sample, rel.o)}“`;
  const template = PREDICATES[rel.p]?.sentence ?? `{s} – ${rel.p} – {o}.`;
  return template.replace("{s}", s).replace("{o}", o);
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export function validityText(a: Applicability): string {
  if (a.from && a.until) return `vom ${formatDate(a.from)} bis ${formatDate(a.until)}`;
  if (a.from) return `seit ${formatDate(a.from)}`;
  if (a.until) return `bis ${formatDate(a.until)}`;
  return "ohne zeitliche Angabe in den Daten";
}

/** Models disagree when not every model that answered agreed. */
export function modelsDisagree(m: ModelAssessment): boolean {
  return m.answered > 0 && m.agree < m.answered;
}

export function modelSummary(m: ModelAssessment): string {
  if (m.answered === 0) return `Keine Antwort von ${m.asked} gefragten Modellen`;
  return `${m.agree} von ${m.answered} antwortenden Modellen stimmen zu`;
}

/** Breakdown of the answers, e.g. "2 stimmen zu · 7 Gegenvorschläge · 1 ohne Antwort". */
export function modelBreakdown(m: ModelAssessment): string {
  const parts = [`${m.agree} ${m.agree === 1 ? "stimmt" : "stimmen"} zu`];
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
export function reviewOrder(sample: Sample): SampleRelation[] {
  const share = (r: SampleRelation) =>
    r.modelAssessment.answered === 0 ? 0 : r.modelAssessment.agree / r.modelAssessment.answered;
  return [...sample.relations].sort(
    (a, b) => share(a) - share(b) || statement(sample, a).localeCompare(statement(sample, b), "de"),
  );
}

/** Norms of the package that belong to either concept of the relation. */
export function normsFor(sample: Sample, rel: SampleRelation): SampleNorm[] {
  const paragraphs = new Set(
    sample.concepts.filter((c) => c.id === rel.s || c.id === rel.o).flatMap((c) => c.paragraphs),
  );
  return sample.norms.filter((n) => paragraphs.has(n.paragraph));
}
