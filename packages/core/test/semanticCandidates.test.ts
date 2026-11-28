// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Ported from knowledge without its corpus baseline test, which checks knowledge's data and stays there.
// SEM-08I: machine-suggested relations. Each rule below is a case the first real run got wrong or right on purpose.
import { describe, expect, it } from 'vitest';
import { stems, suggestRelations, type CandidateConcept, type CandidateNorm } from '../src/index.js';

const c = (id: string, labelDe: string, definitionDe = '', legalReferences: string[] = [], relatedConcepts: string[] = []): CandidateConcept => ({ id, rawConceptId: id, labelDe, definitionDe, legalReferences, relatedConcepts });
const norm = (key: string, title: string, quote: string | null = null): CandidateNorm => ({ key, title, quote, url: `https://www.gesetze-im-internet.de/${key}`, sourceId: `SRC_NORM_${key.toUpperCase()}`, contentDigest: 'a'.repeat(64) });
const pair = (result: ReturnType<typeof suggestRelations>, a: string, b: string) => result.candidates.find(x => (x.subject.id === a && x.object.id === b) || (x.subject.id === b && x.object.id === a));
// Filler concepts make the shared paragraphs specific (IDF) and the vocabulary realistic.
const filler = Array.from({ length: 30 }, (_, i) => c(`F${i}`, `Füllbegriff Nummer ${i}`, `Ein anderer Gegenstand ${i} mit eigenen Wörtern wie Fahrrad${i}`, [`§ ${100 + i} SGB XII`]));

describe('relation candidates', () => {
  it('stem German words lightly and drop filler words', () => {
    expect(stems('Die wiederholten Meldeversäumnisse wegen des Termins')).toEqual(['wiederholt', 'meldeversäumniss', 'termin']);
  });

  it('call two concepts with the same label (brackets ignored) a close match, the most important case for an editor', () => {
    const result = suggestRelations([...filler,
      c('W1', 'Widerspruchsbescheid', 'Entscheidung über den Widerspruch', ['§ 85 SGG']),
      c('W2', 'Widerspruchsbescheid', 'Förmliche Entscheidung über einen Widerspruch', ['§ 85 SGG']),
      c('Q1', 'Qualifizierungsgeld', 'Geld während einer Qualifizierung', ['§ 82a SGB III']),
      c('Q2', 'Qualifizierungsgeld (§§ 82a-c SGB III)', 'Leistung bei Qualifizierung im Betrieb', ['§ 82a SGB III']),
    ], [norm('sgg85', '§ 85 SGG')]);
    expect(pair(result, 'W1', 'W2')).toMatchObject({ predicate: 'close_match', level: 'A' });
    expect(pair(result, 'W1', 'W2')!.meaning).toMatch(/scheinen derselbe Begriff zu sein/);
    expect(pair(result, 'Q1', 'Q2')!.predicate).toBe('close_match');
  });

  it('call a concept broader only when it is the head of the other label', () => {
    const result = suggestRelations([...filler,
      c('A', 'Anhörung', 'Gelegenheit zur Äußerung vor der Entscheidung', ['§ 24 SGB X']),
      c('AS', 'Schriftliche Anhörung', 'Äußerung in Schriftform vor einer belastenden Entscheidung', ['§ 24 SGB X']),
      c('AV', 'Anhörung im Verwaltungsverfahren', 'Beteiligte äußern sich vor der Entscheidung', ['§ 24 SGB X']),
      c('U', 'Überprüfungsantrag', 'Antrag auf Prüfung eines bestandskräftigen Bescheids', ['§ 44 SGB X']),
      c('UA', 'Ablehnung Überprüfungsantrag', 'Bescheid, der den Antrag auf Prüfung ablehnt', ['§ 44 SGB X']),
      c('K', 'Kostensenkungsaufforderung', 'Aufforderung, die Unterkunftskosten zu senken', ['§ 22 SGB II']),
      c('KE', 'Einrede gegen Kostensenkungsaufforderung', 'Einwand gegen die Aufforderung zur Senkung', ['§ 22 SGB II']),
      c('KU', 'Kostensenkungsverfahren und Kostensenkungsaufforderung', 'Verfahren zur Senkung der Unterkunftskosten', ['§ 22 SGB II']),
    ], []);
    expect(pair(result, 'A', 'AS')).toMatchObject({ predicate: 'broader_than', subject: { id: 'A' }, object: { id: 'AS' } });
    expect(pair(result, 'A', 'AV')).toMatchObject({ predicate: 'broader_than', subject: { id: 'A' } });
    // A rejection is a kind of decision, not a kind of application; an objection is not a kind of request.
    expect(pair(result, 'U', 'UA')!.predicate).toBe('related_to');
    expect(pair(result, 'K', 'KE')!.predicate).toBe('related_to');
    // "A und B" combines two concepts; it is not narrower than either.
    expect(pair(result, 'K', 'KU')!.predicate).not.toBe('broader_than');
  });

  it('ground a concept in the paragraph it cites, more strongly when the official text uses its words', () => {
    const result = suggestRelations([...filler,
      c('M', 'Wiederholtes Meldeversäumnis', 'Minderung des Grundsicherungsgeldes um 30 Prozent', ['§ 32 Abs. 1 SGB II']),
      c('X', 'Andere Pflicht', 'Etwas ganz anderes', ['§ 32 SGB II']),
    ], [norm('sgb2_32', '§ 32 SGB II', 'Kommen Leistungsberechtigte wiederholt nicht nach, mindert sich das Grundsicherungsgeld jeweils um 30 Prozent.')]);
    const grounded = result.candidates.find(x => x.key === 'M|governed_by|sgb2_32')!;
    expect(grounded).toMatchObject({ level: 'A', object: { kind: 'norm', id: 'sgb2_32' }, sources: [{ sourceId: 'SRC_NORM_SGB2_32' }] });
    expect(grounded.evidence[0]).toMatchObject({ type: 'statute_text', url: 'https://www.gesetze-im-internet.de/sgb2_32' });
    expect(result.candidates.find(x => x.key === 'X|governed_by|sgb2_32')).toMatchObject({ level: 'B', evidence: [{ type: 'cited_paragraph' }] });
  });

  it('weigh a paragraph cited everywhere less than a specific one, and give every candidate its proof', () => {
    const everywhere = [...filler.map(f => ({ ...f, legalReferences: [...(f.legalReferences ?? []), '§ 2 SGB I'] })), c('P', 'Eins', 'Text', ['§ 2 SGB I', '§ 7 SGB II']), c('Q', 'Zwei', 'Wort', ['§ 2 SGB I', '§ 7 SGB II'])];
    const result = suggestRelations(everywhere, [norm('sgb1_2', '§ 2 SGB I'), norm('sgb2_7', '§ 7 SGB II')]);
    const pq = pair(result, 'P', 'Q')!;
    const specificity = Object.fromEntries(pq.evidence.filter(e => e.type === 'shared_paragraph').map(e => [e.type === 'shared_paragraph' && e.paragraph, e.type === 'shared_paragraph' && e.specificity]));
    expect(specificity['§ 7 SGBII']).toBeGreaterThan(specificity['§ 2 SGBI']);
    expect(pq.sources.map(s => s.sourceId).sort()).toEqual(['SRC_NORM_SGB1_2', 'SRC_NORM_SGB2_7']);
    expect(result.candidates.every(x => x.meaning.length > 0 && x.evidence.length > 0)).toBe(true);
  });

  it('measure how many research links the law and text find alone, and give the same result twice', () => {
    const concepts = [...filler, c('R1', 'Erstausstattung Wohnung', 'Möbel und Haushaltsgeräte bei Erstbezug', ['§ 24 Abs. 3 SGB II'], ['R2']), c('R2', 'Erstausstattung Bekleidung', 'Kleidung bei Erstausstattung', ['§ 24 Abs. 3 SGB II'])];
    expect(suggestRelations(concepts, [], { ignoreResearchLinks: true }).evaluation).toEqual({ researchLinks: 1, rediscovered: 1, recall: 1 });
    expect(JSON.stringify(suggestRelations(concepts, []))).toBe(JSON.stringify(suggestRelations([...concepts].reverse(), [])));
  });
});
