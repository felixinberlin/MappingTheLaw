import type { Sample } from "./types.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const OFFICIAL = /^https:\/\/www\.gesetze-im-internet\.de\/sgb_1\/__6[0-7]a?\.html$/;

/**
 * Checks the invariants the demo relies on and returns the sample typed.
 * Throws with a list of every problem found, so a broken snapshot fails
 * loudly in tests and at build time instead of rendering wrong facts.
 */
export function validateSample(input: unknown): Sample {
  const problems: string[] = [];
  const sample = input as Sample;

  if (sample?.format !== "mappingthelaw-sample-v0") problems.push("format: unexpected value");
  if (!DATE.test(sample?.knownAt ?? "")) problems.push("knownAt: not a date");

  const conceptIds = new Set((sample?.concepts ?? []).map((c) => c.id));
  for (const concept of sample?.concepts ?? []) {
    if (!concept.label?.trim()) problems.push(`concept ${concept.id}: label missing`);
  }

  for (const norm of sample?.norms ?? []) {
    if (!OFFICIAL.test(norm.url)) problems.push(`norm ${norm.paragraph}: not an official gesetze-im-internet.de link`);
    if (norm.checkedAt !== null && !DATE.test(norm.checkedAt)) problems.push(`norm ${norm.paragraph}: checkedAt not a date`);
  }

  const ids = new Set<string>();
  for (const rel of sample?.relations ?? []) {
    if (ids.has(rel.id)) problems.push(`relation ${rel.id}: duplicate id`);
    ids.add(rel.id);
    if (!conceptIds.has(rel.s)) problems.push(`relation ${rel.id}: unknown subject ${rel.s}`);
    if (!conceptIds.has(rel.o)) problems.push(`relation ${rel.id}: unknown object ${rel.o}`);
    if (rel.expertStatus !== "offen") problems.push(`relation ${rel.id}: expert status must be "offen" (no expert votes exist)`);
    const m = rel.modelAssessment;
    if (m.agree + m.carried + m.reject + m.counterProposal !== m.answered || m.answered > m.asked) {
      problems.push(`relation ${rel.id}: model counts do not add up`);
    }
    for (const date of [rel.applicability.from, rel.applicability.until]) {
      if (date !== undefined && !DATE.test(date)) problems.push(`relation ${rel.id}: validity date ${date}`);
    }
  }

  const paragraphs = new Set((sample?.norms ?? []).map((n) => n.paragraph));
  for (const link of sample?.normLinks ?? []) {
    if (ids.has(link.id)) problems.push(`norm link ${link.id}: duplicate id`);
    ids.add(link.id);
    if (!conceptIds.has(link.concept)) problems.push(`norm link ${link.id}: unknown concept ${link.concept}`);
    if (!paragraphs.has(link.paragraph)) problems.push(`norm link ${link.id}: paragraph ${link.paragraph} not in the package`);
    if (link.expertStatus !== "offen") problems.push(`norm link ${link.id}: expert status must be "offen" (no expert votes exist)`);
    const m = link.modelAssessment;
    if (m.agree + m.carried + m.reject + m.counterProposal !== m.answered || m.answered > m.asked) {
      problems.push(`norm link ${link.id}: model counts do not add up`);
    }
  }

  if (problems.length > 0) throw new Error(`Invalid sample:\n- ${problems.join("\n- ")}`);
  return sample;
}
