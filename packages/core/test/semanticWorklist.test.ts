// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Ported from knowledge without its corpus baseline test, which checks knowledge's data and stays there.
import { describe, expect, it } from 'vitest';
import { citedParagraphs, semanticWorklist, type WorklistConcept } from '../src/index.js';

const c = (id: string, relatedConcepts: string[] = [], legalReferences: string[] = [], normKeys: string[] = [], rawConceptId = id): WorklistConcept => ({ id, rawConceptId, relatedConcepts, legalReferences, crosswalk: { normKeys } });

describe('semantic worklist', () => {
  it('reads paragraph and law from citations, without Absatz or Satz', () => {
    expect(citedParagraphs('§ 32 Abs. 1 S. 1 SGB II, FW § 32 Rz. 32.5; § 24 SGB X')).toEqual(['32 SGBII', '24 SGBX']);
    expect(citedParagraphs('§ 31a Abs. 3 SGB II')).toEqual(['31a SGBII']);
    expect(citedParagraphs('Haushaltsfinanzierungsgesetz 2024')).toEqual([]);
  });

  it('finds crosswalks to uncited norms and citations without a crosswalk, and ranks by reach', () => {
    const items = semanticWorklist([
      c('WIEDERHOLT', [], ['§ 32 Abs. 1 SGB II'], ['sgb2_32', 'sgb2_21']),
      c('BELEHRUNG', ['WIEDERHOLT'], ['§ 32 SGB II', '§ 24 SGB X'], ['sgb2_32']),
      c('OHNE', ['WIEDERHOLT'], ['Weisung'], ['sgb2_21']),
    ], { sgb2_32: '§ 32 SGB II', sgb2_21: '§ 21 SGB II', sgb10_24: '§ 24 SGB X' });
    expect(items.map(i => [i.kind, i.subject, i.conceptIds, i.affects])).toEqual([
      // WIEDERHOLT is linked from two concepts, so a decision about it reaches three.
      ['crosswalk_uncited', 'sgb2_21', ['WIEDERHOLT'], 3],
      ['crosswalk_missing', '§ 24 SGBX', ['BELEHRUNG'], 1],
    ]);
  });

  it('lists ambiguous and unresolved references once with every referring concept, and self-links', () => {
    const items = semanticWorklist([c('A', ['DUP', 'LOST', 'A']), c('B', ['DUP']), c('D1', [], [], [], 'DUP'), c('D2', [], [], [], 'DUP')], {});
    expect(items.find(i => i.kind === 'ambiguous_reference')).toMatchObject({ subject: 'DUP', conceptIds: ['A', 'B'] });
    expect(items.find(i => i.kind === 'unresolved_reference')).toMatchObject({ subject: 'LOST', conceptIds: ['A'] });
    expect(items.find(i => i.kind === 'self_link')).toMatchObject({ subject: 'A' });
  });
});
