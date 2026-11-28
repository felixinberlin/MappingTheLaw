// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// SEM-08: what in the research graph most needs a human decision, ranked by how much of the graph it touches.
// Every item is a question for an editor or reviewer, never a fix: nothing here changes a concept, a crosswalk or a
// relation. The detectors are deliberately simple and explained, so a reviewer can see why an item is listed.
import { relationIndex, type RelationConcept } from './semanticRelations.js';

export interface WorklistConcept extends RelationConcept {
  legalReferences?: readonly string[];
  crosswalk?: { normKeys?: readonly string[] };
}

export type WorklistKind = 'ambiguous_reference' | 'unresolved_reference' | 'self_link' | 'crosswalk_uncited' | 'crosswalk_missing';

export interface WorklistItem {
  kind: WorklistKind;
  /** The reference, norm key or paragraph the item is about. */
  subject: string;
  /** Concepts whose wording or evidence the decision touches. */
  conceptIds: string[];
  /** Concepts touched, plus those linking to them: a rough, explained measure of reach, not of legal weight. */
  affects: number;
  why: string;
}

const LAW = '(SGB\\s?(?:XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)|SGG|BGB|AO|ZPO|AufenthG|BerHG|WoGG|BKGG|EStG|GewO|HGB|UStG)';
const CITE = new RegExp(`§\\s*(\\d+[a-z]?)\\b[^§;]*?\\b${LAW}\\b`, 'g');

/** "§ 32 Abs. 1 S. 1 SGB II, § 24 SGB X" → ["32 SGBII", "24 SGBX"]: paragraph and law, without Absatz or Satz. */
export function citedParagraphs(text: string): string[] {
  return [...text.matchAll(CITE)].map(match => `${match[1]} ${match[2].replace(/\s/g, '')}`);
}

const ORDER: Record<WorklistKind, number> = { crosswalk_missing: 0, crosswalk_uncited: 1, self_link: 2, ambiguous_reference: 3, unresolved_reference: 4 };

/**
 * The worklist for the canonical concepts. `normTitles` maps each normen.json key to its title ("§ 21 Abs. 2 SGB II");
 * a key whose title names no paragraph is not judged. Items are sorted by reach, then kind, then subject.
 */
export function semanticWorklist(concepts: readonly WorklistConcept[], normTitles: Readonly<Record<string, string>>): WorklistItem[] {
  const index = relationIndex(concepts);
  // In-degree over uniquely resolved links: how many concepts point to each one.
  const incoming = new Map<string, Set<string>>();
  const ambiguous = new Map<string, { from: Set<string>; candidates: string[] }>();
  const unresolved = new Map<string, Set<string>>();
  const items: WorklistItem[] = [];
  for (const concept of concepts) {
    for (const reference of concept.relatedConcepts) {
      const result = index.resolve(reference);
      if (result.kind === 'resolved') {
        if (result.id === concept.id) items.push({ kind: 'self_link', subject: concept.id, conceptIds: [concept.id], affects: 1, why: 'The concept lists itself as related.' });
        else incoming.set(result.id, (incoming.get(result.id) ?? new Set()).add(concept.id));
      } else if (result.kind === 'ambiguous') {
        const entry = ambiguous.get(reference) ?? { from: new Set(), candidates: result.candidates };
        ambiguous.set(reference, { ...entry, from: entry.from.add(concept.id) });
      } else unresolved.set(reference, (unresolved.get(reference) ?? new Set()).add(concept.id));
    }
  }
  const reach = (ids: readonly string[]) => new Set(ids.flatMap(id => [id, ...(incoming.get(id) ?? [])])).size;
  for (const [reference, { from, candidates }] of ambiguous) {
    const ids = [...from].sort();
    items.push({ kind: 'ambiguous_reference', subject: reference, conceptIds: ids, affects: reach(ids), why: `Means one of ${candidates.join(', ')}; which one is a decision (relation_adjudication), never a guess.` });
  }
  for (const [reference, from] of unresolved) {
    const ids = [...from].sort();
    items.push({ kind: 'unresolved_reference', subject: reference, conceptIds: ids, affects: reach(ids), why: 'Names no concept: add the concept, point to an existing one, or record that it is no graph link.' });
  }

  const paragraphOf = new Map(Object.entries(normTitles).map(([key, title]) => [key, citedParagraphs(title)[0]]));
  const keysOf = new Map<string, string[]>();
  for (const [key, paragraph] of paragraphOf) if (paragraph) keysOf.set(paragraph, [...(keysOf.get(paragraph) ?? []), key]);
  for (const concept of concepts) {
    const cited = new Set((concept.legalReferences ?? []).flatMap(citedParagraphs));
    const keys = concept.crosswalk?.normKeys ?? [];
    if (!cited.size) continue;
    for (const key of keys) {
      const paragraph = paragraphOf.get(key);
      if (paragraph && !cited.has(paragraph)) items.push({ kind: 'crosswalk_uncited', subject: key, conceptIds: [concept.id], affects: reach([concept.id]), why: `Crosswalked to ${normTitles[key]}, which its legal references do not cite (${(concept.legalReferences ?? []).join('; ')}). The provenance registry turns this into an official source for the concept.` });
    }
    const crosswalked = new Set(keys.map(key => paragraphOf.get(key)).filter(Boolean));
    for (const paragraph of cited) {
      if (!crosswalked.has(paragraph) && keysOf.has(paragraph)) items.push({ kind: 'crosswalk_missing', subject: `§ ${paragraph}`, conceptIds: [concept.id], affects: reach([concept.id]), why: `Cites § ${paragraph}, which normen.json has (${keysOf.get(paragraph)!.join(', ')}), but the crosswalk does not link it.` });
    }
  }
  return items.sort((a, b) => b.affects - a.affects || ORDER[a.kind] - ORDER[b.kind] || a.subject.localeCompare(b.subject) || a.conceptIds[0].localeCompare(b.conceptIds[0]));
}
