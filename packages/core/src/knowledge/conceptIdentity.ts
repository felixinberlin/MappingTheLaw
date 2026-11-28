// SPDX-License-Identifier: Apache-2.0
import { mergeSurvivors, type ConceptMerge } from './semanticMerge.js';

/** Build an identity resolver for the supplied graph's concept merges. */
export function conceptIdentity(merges: readonly ConceptMerge[]) {
  const survivors = mergeSurvivors(merges);
  return { canonicalConceptId: (id: string): string => survivors.get(id) ?? id };
}
