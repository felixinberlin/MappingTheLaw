// SPDX-License-Identifier: Apache-2.0
// Pure, local-first relational knowledge graph linking base concepts across journeys and translations.
// Strict boundary: Zero DOM, zero network, zero storage, zero implicit clock dependencies.

import type { NormalizedProcedureStage, SemanticConcept } from './semanticConcept.js';
import { relationIndex } from './semanticRelations.js';
import { conceptIdentity } from './conceptIdentity.js';
import type { ConceptMerge } from './semanticMerge.js';

/**
 * Mapping between user journey endpoints and immutable base concepts.
 */
export interface JourneyConceptBridge {
  readonly journeyId: string;
  readonly optionId?: string;
  readonly path: string;
  readonly primaryConceptId: string;
  readonly relatedConceptIds: readonly string[];
  readonly stage: NormalizedProcedureStage;
  readonly normKeys: readonly string[];
}

/**
 * Mapping between official letter types and immutable base concepts.
 */
export interface LetterConceptBridge {
  readonly letterArt: string;
  readonly primaryConceptId: string;
  readonly relatedConceptIds: readonly string[];
  readonly normKeys: readonly string[];
}

/** Associates the caller's journey and letter bridges with canonical graph concepts. */
export function createConceptBridgeLookup({
  journeys,
  letters,
  merges,
}: {
  journeys: readonly JourneyConceptBridge[];
  letters: readonly LetterConceptBridge[];
  merges: readonly ConceptMerge[];
}) {
  const { canonicalConceptId } = conceptIdentity(merges);

  /** The concepts a bridge names, following merged duplicates to their survivor and never returning a retired entry. */
  function bridgeConcepts(ids: ReadonlySet<string>, concepts: readonly SemanticConcept[]): readonly SemanticConcept[] {
    const wanted = new Set([...ids].map(canonicalConceptId));
    return concepts.filter(c => canonicalConceptId(c.id) === c.id && (wanted.has(c.id) || wanted.has(c.rawConceptId)));
  }

  /**
   * Retrieves all concepts associated with a given journey screen or option.
   */
  function getConceptsForJourney(
    journeyId: string,
    optionId?: string,
    concepts?: readonly SemanticConcept[]
  ): readonly SemanticConcept[] {
    const matches = journeys.filter(
      b => b.journeyId === journeyId && (!optionId || b.optionId === optionId)
    );

    if (!concepts || matches.length === 0) return [];

    const targetIds = new Set<string>();
    for (const m of matches) {
      targetIds.add(m.primaryConceptId);
      for (const rel of m.relatedConceptIds) targetIds.add(rel);
    }

    return bridgeConcepts(targetIds, concepts);
  }

  /**
   * Finds journey bridges for a given concept ID.
   */
  function getJourneyBridgesForConcept(
    conceptId: string
  ): readonly JourneyConceptBridge[] {
    const id = canonicalConceptId(conceptId);
    return journeys.filter(
      b => [b.primaryConceptId, ...b.relatedConceptIds].some(other => canonicalConceptId(other) === id)
    );
  }

  /**
   * Retrieves all concepts associated with a letter draft type.
   */
  function getConceptsForLetterType(
    letterArt: string,
    concepts: readonly SemanticConcept[]
  ): readonly SemanticConcept[] {
    const bridge = letters.find(b => b.letterArt === letterArt);
    if (!bridge) return [];

    return bridgeConcepts(new Set([bridge.primaryConceptId, ...bridge.relatedConceptIds]), concepts);
  }

  return { getConceptsForJourney, getJourneyBridgesForConcept, getConceptsForLetterType };
}

/**
 * Recursively traverses related concepts in the semantic graph up to a maximum depth.
 */
export function traverseRelatedConcepts(
  startConceptId: string,
  concepts: readonly SemanticConcept[],
  maxDepth = 2
): readonly SemanticConcept[] {
  // One resolution rule (semanticRelations.ts): a raw id shared by several concepts is ambiguous and not followed,
  // instead of whichever concept happened to be indexed last.
  const conceptMap = new Map<string, SemanticConcept>(concepts.map(c => [c.id, c]));
  const index = relationIndex(concepts);
  const resolveId = (reference: string) => { const result = index.resolve(reference); return result.kind === 'resolved' ? result.id : undefined; };

  const visited = new Set<string>();
  const start = resolveId(startConceptId);
  if (!start) return [];
  const queue: { id: string; depth: number }[] = [{ id: start, depth: 0 }];

  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    if (visited.has(id) || depth > maxDepth) continue;
    visited.add(id);

    const current = conceptMap.get(id);
    if (current && depth < maxDepth) {
      for (const rel of current.relatedConcepts) {
        const target = resolveId(rel);
        if (target && !visited.has(target)) queue.push({ id: target, depth: depth + 1 });
      }
    }
  }

  // Exclude start concept itself from return list
  visited.delete(start);
  return Array.from(visited)
    .map(id => conceptMap.get(id))
    .filter((c): c is SemanticConcept => c !== undefined);
}

/**
 * Resolves bilingual glossary translation for a given concept ID.
 */
export function getGlossaryTermForConcept<T extends { conceptId?: string; de: string; en: string }>(
  conceptId: string,
  glossaryTerms: readonly T[]
): T | null {
  return glossaryTerms.find(t => t.conceptId === conceptId) ?? null;
}
