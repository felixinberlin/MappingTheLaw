// SPDX-License-Identifier: Apache-2.0
// Checks labels against the SKOS Reference (https://www.w3.org/TR/skos-reference/,
// sections 4 and 5, read on 30.11.2026). Findings name places, never labels or
// addresses, so a log of a private vocabulary stays private.
import { checkIri, checkLanguage } from "@mappingthelaw/rdf";

export interface SkosLabel {
  text: string;
  /** For example "de" or "de-AT". SKOS treats them as two languages. */
  language?: string;
}

export interface SkosConcept {
  /** Full address, chosen by the caller: https, http or urn. */
  iri: string;
  /** Shown to people. At most one per language. */
  preferred: readonly SkosLabel[];
  /** Other names, also shown to people. */
  alternative?: readonly SkosLabel[];
  /** For search only, for example common typing mistakes. They are still in the file. */
  hidden?: readonly SkosLabel[];
  definitions?: readonly SkosLabel[];
  /** Short code, for example "P1". */
  notation?: string;
}

export interface SkosScheme {
  iri: string;
  titles: readonly SkosLabel[];
  /** Address of the licence. Add one only if you may license the labels. */
  license?: string;
}

export interface SkosVocabulary {
  scheme?: SkosScheme;
  concepts: readonly SkosConcept[];
}

export interface SkosFinding {
  /** Errors stop the export. Warnings are for a person to look at. */
  level: "error" | "warning";
  code:
    | "invalid_address"
    | "invalid_language"
    | "empty_text"
    | "invalid_text"
    | "repeated_address"
    | "label_in_two_roles"
    | "several_preferred_labels"
    | "no_preferred_label"
    | "shared_preferred_label"
    | "shared_notation";
  /** Positions in `concepts`, starting at 0. Empty for the scheme. */
  concepts: readonly number[];
}

/** An absolute web address or URN that is safe to write. */
export function checkAddress(value: string): string {
  if (!/^(https?:\/\/[^/]|urn:[a-z0-9][a-z0-9-]{0,31}:.)/i.test(value)) throw new Error("Expected a web address or a URN.");
  return checkIri(value);
}

const passes = (check: () => unknown) => {
  try {
    check();
    return true;
  } catch {
    return false;
  }
};
/** Language tags do not depend on upper or lower case. */
const tag = (label: SkosLabel) => label.language?.toLowerCase() ?? "";
const key = (label: SkosLabel) => JSON.stringify([tag(label), label.text]);

function group(entries: Iterable<readonly [string, number]>): number[][] {
  const groups = new Map<string, Set<number>>();
  for (const [name, index] of entries) groups.set(name, (groups.get(name) ?? new Set()).add(index));
  return [...groups.values()].filter((found) => found.size > 1).map((found) => [...found]);
}

/** All findings. Never throws for a problem in the texts or addresses. */
export function checkSkos({ scheme, concepts }: SkosVocabulary): SkosFinding[] {
  const findings: SkosFinding[] = [];
  const add = (level: SkosFinding["level"], code: SkosFinding["code"], ...found: number[]) => findings.push({ level, code, concepts: found });

  const checkText = (text: string, ...at: number[]) => {
    if (text.trim() === "") add("error", "empty_text", ...at);
    else if (/[\uD800-\uDFFF]/u.test(text)) add("error", "invalid_text", ...at);
  };
  const checkLabels = (labels: readonly SkosLabel[], ...at: number[]) => {
    for (const label of labels) {
      checkText(label.text, ...at);
      if (label.language !== undefined && !passes(() => checkLanguage(label.language!))) add("error", "invalid_language", ...at);
    }
  };

  if (scheme) {
    if (!passes(() => checkAddress(scheme.iri))) add("error", "invalid_address");
    if (scheme.license !== undefined && !passes(() => checkAddress(scheme.license!))) add("error", "invalid_address");
    checkLabels(scheme.titles);
    // S9: a concept scheme is never a concept.
    concepts.forEach((concept, index) => { if (concept.iri === scheme.iri) add("error", "repeated_address", index); });
  }

  concepts.forEach((concept, index) => {
    const roles = [concept.preferred, concept.alternative ?? [], concept.hidden ?? []];
    if (!passes(() => checkAddress(concept.iri))) add("error", "invalid_address", index);
    checkLabels([...roles.flat(), ...(concept.definitions ?? [])], index);
    if (concept.notation !== undefined) checkText(concept.notation, index);

    // S13: the same text in the same language has only one role.
    const used = roles.flatMap((labels) => [...new Set(labels.map(key))]);
    if (new Set(used).size < used.length) add("error", "label_in_two_roles", index);
    // S14: at most one preferred label per language. The same one twice is one label.
    const preferred = new Map(concept.preferred.map((label) => [key(label), tag(label)]));
    if (new Set(preferred.values()).size < preferred.size) add("error", "several_preferred_labels", index);
    if (concept.preferred.length === 0) add("warning", "no_preferred_label", index);
  });

  for (const found of group(concepts.map((concept, index) => [concept.iri, index] as const))) add("error", "repeated_address", ...found);
  // SKOS allows this. The same word does not mean the same concept, so nothing is merged or linked.
  for (const found of group(concepts.flatMap((concept, index) => concept.preferred.map((label) => [key(label), index] as const)))) {
    add("warning", "shared_preferred_label", ...found);
  }
  // Section 6.5.3: by convention, a code is used once in a scheme.
  if (scheme) {
    for (const found of group(concepts.flatMap((concept, index) => concept.notation === undefined ? [] : [[concept.notation, index] as const]))) {
      add("warning", "shared_notation", ...found);
    }
  }
  return findings;
}
