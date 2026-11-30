// SPDX-License-Identifier: Apache-2.0
import { pfannkuchen } from "../../../../fixtures/pfannkuchen/vocabulary.ts";

export interface PancakeMatch {
  notation: string;
  definition: string;
  how: "bevorzugte Bezeichnung" | "andere Bezeichnung" | "verborgene Bezeichnung";
}

/** Finds every concept with exactly this label. Hidden labels help to search but are never shown. */
export function findPancakes(query: string): PancakeMatch[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [];
  return pfannkuchen.concepts.flatMap((concept) => {
    const has = (labels: typeof concept.preferred = []) => labels.some((label) => label.text.toLowerCase() === wanted);
    const how = has(concept.preferred) ? "bevorzugte Bezeichnung"
      : has(concept.alternative) ? "andere Bezeichnung"
      : has(concept.hidden) ? "verborgene Bezeichnung" : undefined;
    return how ? [{ notation: concept.notation ?? "", definition: concept.definitions?.[0]?.text ?? "", how }] : [];
  });
}
