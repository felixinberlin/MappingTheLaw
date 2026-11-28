// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import {
  conceptIdentity, createConceptBridgeLookup, getGlossaryTermForConcept,
  nodeResolver, traverseRelatedConcepts,
  type SemanticConcept,
} from '../src/index.js';

function concept(id: string, rawConceptId = id, relatedConcepts: string[] = []): SemanticConcept {
  return {
    id, rawConceptId, relatedConcepts, sourceRow: 0, labelDe: id, definitionDe: '',
    category: 'LEGAL_CONCEPT', rawCategory: 'LEGAL_CONCEPT', procedureStage: 'REQUEST',
    rawProcedureStage: 'REQUEST', recognitionPhrasesDe: [], negativeIndicatorsDe: [],
    legalReferences: [], rawLegalReferences: '', sourceIds: [], sourceCitations: [],
    temporalValidity: {
      effectiveFrom: null, effectiveUntil: null, rawEffectiveFrom: '', rawEffectiveUntil: '',
    },
    notebookReviewStatus: 'NEEDS_REVIEW', legalReviewStatus: 'NEEDS_REVIEW',
    crosswalk: { documentTypeId: null, canonicalFactId: null, normKeys: [] },
  };
}

const merge = { retired: 'old', into: 'current', decision: 'test', mergedAt: '2026-11-01', by: 'editor' };
const journey = {
  journeyId: 'help', optionId: 'request', path: '/request', primaryConceptId: 'old',
  relatedConceptIds: ['support'], stage: 'REQUEST', normKeys: ['sgb1_60'],
} as const;
const letter = {
  letterArt: 'request', primaryConceptId: 'old', relatedConceptIds: [], normKeys: ['sgb1_60'],
} as const;
const concepts = [concept('old'), concept('current'), concept('support-1', 'support')];

describe('graph inputs', () => {
  it('follows merge chains and keeps separate resolvers independent', () => {
    const next = { ...merge, retired: 'current', into: 'latest' };
    const one = conceptIdentity([merge, next]);
    const two = conceptIdentity([merge]);
    expect(one.canonicalConceptId('old')).toBe('latest');
    expect(two.canonicalConceptId('old')).toBe('current');
    expect(one.canonicalConceptId('other')).toBe('other');
  });

  it('finds the supplied journey and its concepts, skipping retired entries', () => {
    const lookup = createConceptBridgeLookup({ journeys: [journey], letters: [], merges: [merge] });
    expect(lookup.getConceptsForJourney('help', 'request', concepts)).toEqual(concepts.slice(1));
    expect(lookup.getConceptsForJourney('help', undefined, concepts)).toEqual(concepts.slice(1));
    expect(lookup.getConceptsForJourney('help', 'other', concepts)).toEqual([]);
    expect(lookup.getJourneyBridgesForConcept('current')).toEqual([journey]);
    expect(lookup.getJourneyBridgesForConcept('old')).toEqual([journey]);
  });

  it('finds letter concepts only in the supplied lookup', () => {
    const lookup = createConceptBridgeLookup({ journeys: [], letters: [letter], merges: [merge] });
    const empty = createConceptBridgeLookup({ journeys: [], letters: [], merges: [] });
    expect(lookup.getConceptsForLetterType('request', concepts)).toEqual([concepts[1]]);
    expect(empty.getConceptsForLetterType('request', concepts)).toEqual([]);
  });

  it('joins caller-supplied norm data and returns the cached node for each key', () => {
    const table = { knownAt: '2026-11-01', concepts: { current: { label: 'Mitwirkung', definition: null } } };
    const first = nodeResolver(table, { sgb1_60: { t: '§ 60 SGB I', q: 'Test', u: 'https://example.invalid/60' } });
    const second = nodeResolver(table, {});
    expect(first('concept:current')).toMatchObject({ label: 'Mitwirkung', definition: null });
    expect(first('norm:sgb1_60')).toMatchObject({ label: '§ 60 SGB I', definition: 'Test', url: 'https://example.invalid/60' });
    expect(first('norm:sgb1_60')).toBe(first('norm:sgb1_60'));
    expect(second('norm:sgb1_60')).toMatchObject({ label: 'sgb1_60', definition: null, url: null });
  });
});

describe('graph traversal and glossary', () => {
  it('traverses multiple hops up to the requested depth, excluding the starting node', () => {
    const graph = [concept('A', 'A', ['B']), concept('B', 'B', ['C']), concept('C', 'C', ['A'])];
    expect(traverseRelatedConcepts('A', graph, 1).map(c => c.id)).toEqual(['B']);
    expect(traverseRelatedConcepts('A', graph, 3).map(c => c.id)).toEqual(['B', 'C']);
  });

  it('ignores ambiguous raw IDs and gives canonical IDs precedence', () => {
    const graph = [
      concept('START', 'START', ['DUP', 'ONE']),
      concept('DUP_1', 'DUP'), concept('DUP_2', 'DUP'),
      concept('ONE_1', 'ONE'), concept('ONE', 'OTHER'),
    ];
    expect(traverseRelatedConcepts('START', graph, 1).map(c => c.id)).toEqual(['ONE']);
  });

  it('returns the bilingual glossary entry for an ID', () => {
    const term = { conceptId: 'current', de: 'Mitwirkung', en: 'Cooperation' };
    expect(getGlossaryTermForConcept('current', [term])).toBe(term);
    expect(getGlossaryTermForConcept('other', [term])).toBeNull();
  });
});
