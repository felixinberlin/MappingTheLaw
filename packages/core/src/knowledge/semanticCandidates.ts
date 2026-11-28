// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// SEM-08I: machine-suggested relations, as many as the evidence supports, each with its meaning and its proof.
// Deterministic and explainable, like a vector index whose every neighbour says why it is a neighbour:
//   - law: both concepts cite the same paragraph (weighted by how specific it is, IDF over all concepts);
//   - text: TF-IDF cosine over label, definition and recognition phrases (light-stemmed words + character n-grams,
//     so German compounds such as "Meldeversäumnis" and "Versäumnis" meet);
//   - statute text: the concept's own words appear in the official excerpt of a paragraph it cites;
//   - research: the original extraction already linked the two (legacy relatedConcepts).
// A candidate is a suggestion for a person, never a relation: accepting it is a relation_review (trust ledger).
import { citedParagraphs } from './semanticWorklist.js';
import { relationIndex } from './semanticRelations.js';

export interface CandidateConcept {
  id: string;
  rawConceptId: string;
  labelDe?: string;
  definitionDe?: string;
  recognitionPhrasesDe?: readonly string[];
  legalReferences?: readonly string[];
  relatedConcepts: readonly string[];
}

/** A paragraph's official source: normen.json key, its title and quote, and the SEM-03 source it becomes. */
export interface CandidateNorm { key: string; title: string; quote: string | null; url: string | null; sourceId: string; contentDigest: string | null }

export type CandidateLevel = 'A' | 'B' | 'C';

export type CandidateEvidence =
  | { type: 'shared_paragraph'; paragraph: string; specificity: number; norms: { key: string; url: string | null }[] }
  | { type: 'shared_terms'; terms: string[]; cosine: number }
  | { type: 'statute_text'; normKey: string; url: string | null; terms: string[] }
  | { type: 'cited_paragraph'; normKey: string; url: string | null }
  | { type: 'research_link' };

export interface RelationCandidate {
  /** Stable for the same pair and predicate, so a reviewer's answer can be matched again. */
  key: string;
  subject: { kind: 'concept'; id: string };
  predicate: 'related_to' | 'broader_than' | 'close_match' | 'governed_by';
  object: { kind: 'concept' | 'norm'; id: string };
  score: number;
  level: CandidateLevel;
  /** Why, in a sentence a reviewer can check. */
  meaning: string;
  evidence: CandidateEvidence[];
  /** The official sources an accepted relation would pin. */
  sources: { sourceId: string; contentDigest: string }[];
}

const STOP = new Set(('aber alle allem also auch auf aus bei beim bis da dabei damit dann das dass dem den der des die dies diese diesem dieser doch durch ein eine einem einen einer eines er es für gegen hat haben im in ist jede jedem jeden jeder jedes kann kein keine mit muss nach nicht noch nur ob oder ohne sich sie sind so soll sowie über um und unter vom von vor wenn werden wird wie zu zum zur zwischen sgb abs satz nr bzw ggf vgl insbesondere als wegen gemäß gem eines einer sowie etwa ihre ihrer seine seiner sein ihr wurde wurden worden war hier dort nicht mehr sehr bereits').split(' '));
const SUFFIXES = ['ungen', 'innen', 'ung', 'en', 'er', 'es', 'em', 'e', 's', 'n'];

/** Lowercase, NFC, letters only, stop words out, one light German suffix off (stems of at least four letters). */
export function stems(text: string): string[] {
  return (text.normalize('NFC').toLowerCase().match(/[a-zäöüß]{3,}/g) ?? []).filter(word => !STOP.has(word)).map(word => {
    for (const suffix of SUFFIXES) if (word.endsWith(suffix) && word.length - suffix.length >= 4) return word.slice(0, -suffix.length);
    return word;
  });
}

const grams = (stem: string) => (stem.length < 7 ? [] : Array.from({ length: stem.length - 4 }, (_, i) => `#${stem.slice(i, i + 5)}`));

interface Vector { weights: Map<string, number>; norm: number; stems: Set<string> }

function vectors(texts: Map<string, string[]>): Map<string, Vector> {
  const df = new Map<string, number>();
  const features = new Map<string, string[]>();
  for (const [id, words] of texts) {
    const list = [...words, ...words.flatMap(grams)];
    features.set(id, list);
    for (const feature of new Set(list)) df.set(feature, (df.get(feature) ?? 0) + 1);
  }
  const n = texts.size;
  const out = new Map<string, Vector>();
  for (const [id, list] of features) {
    const tf = new Map<string, number>();
    for (const feature of list) tf.set(feature, (tf.get(feature) ?? 0) + 1);
    const weights = new Map<string, number>();
    for (const [feature, count] of tf) {
      const idf = Math.log((n + 1) / ((df.get(feature) ?? 0) + 1));
      if (idf > 0) weights.set(feature, (1 + Math.log(count)) * idf);
    }
    out.set(id, { weights, norm: Math.sqrt([...weights.values()].reduce((sum, w) => sum + w * w, 0)), stems: new Set(texts.get(id)) });
  }
  return out;
}

const cosine = (a: Vector, b: Vector) => {
  if (!a.norm || !b.norm) return 0;
  let dot = 0;
  const [small, large] = a.weights.size < b.weights.size ? [a, b] : [b, a];
  for (const [feature, weight] of small.weights) dot += weight * (large.weights.get(feature) ?? 0);
  return dot / (a.norm * b.norm);
};

const round = (value: number) => Math.round(value * 1000) / 1000;

export interface CandidateOptions {
  /** Neighbours kept per concept from the text and law signals (default 12). */
  perConcept?: number;
  /** Minimum combined score for a concept pair (default 0.12). */
  minScore?: number;
  /** Leave research links out of the scoring, to measure how many of them the other signals rediscover. */
  ignoreResearchLinks?: boolean;
}

export interface CandidateResult {
  candidates: RelationCandidate[];
  /** How many of the research links the law and text signals alone rediscover (a recall measure, not precision). */
  evaluation: { researchLinks: number; rediscovered: number; recall: number };
}

interface ConceptPairData {
  a: string;
  b: string;
  law: number;
  text: number;
  shared: string[];
  research: boolean;
}

function buildConceptCandidate(
  pair: ConceptPairData,
  byId: Map<string, CandidateConcept>,
  vec: Map<string, Vector>,
  normsOf: Map<string, CandidateNorm[]>,
  paragraphDf: Map<string, number>,
  n: number,
  lnN: number,
  ignoreResearchLinks: boolean,
): RelationCandidate {
  const { a, b, law, text, shared, research: isResearch } = pair;
  const score = round(0.45 * law + 0.4 * text + (isResearch && !ignoreResearchLinks ? 0.15 : 0));
  const specific = law >= 0.5;
  const level: CandidateLevel = specific && text >= 0.15 ? 'A' : specific || (law > 0 && text >= 0.25) ? 'B' : 'C';
  const evidence: CandidateEvidence[] = [];
  for (const paragraph of shared) evidence.push({ type: 'shared_paragraph', paragraph: `§ ${paragraph}`, specificity: round(Math.log(n / paragraphDf.get(paragraph)!) / lnN), norms: (normsOf.get(paragraph) ?? []).map(norm => ({ key: norm.key, url: norm.url })) });
  const sharedStems = [...vec.get(a)!.stems].filter(stem => vec.get(b)!.stems.has(stem)).sort();
  if (text > 0) evidence.push({ type: 'shared_terms', terms: sharedStems.slice(0, 8), cosine: round(text) });
  if (isResearch) evidence.push({ type: 'research_link' });
  // A label contained in another, longer label: the shorter one is the broader concept (a suggestion to check).
  // Text in brackets restates or cites ("Qualifizierungsgeld (§§ 82a-c SGB III)"); it does not narrow a label.
  const bare = (id: string) => (byId.get(id)!.labelDe ?? '').replace(/\([^)]*\)/g, ' ');
  const labelA = new Set(stems(bare(a))), labelB = new Set(stems(bare(b)));
  const within = (x: Set<string>, y: Set<string>) => x.size > 0 && x.size < y.size && [...x].every(stem => y.has(stem));
  // Label words without filler, and the head noun: the first word after any leading adjectives ("Abschließende
  // Bewilligung" → Bewilligung; "Ablehnung des Überprüfungsantrages" → Ablehnung).
  // Adjectives and participles by their endings ("schriftliche", "dauerhafte", "wiederholtes"); "Einrede" is a noun.
  const adjective = (word: string) => /(?:lich|ig|isch|iv|ell|al|bar|los|haft|sam|end|t)(?:e|es|er|en|em)$/.test(word.toLowerCase());
  const words = (label: string) => (label.normalize('NFC').match(/[A-Za-zÄÖÜäöüß]+/g) ?? []).filter(word => !STOP.has(word.toLowerCase()));
  const stemOf = (word: string) => stems(word)[0] ?? word.toLowerCase();
  const headOf = (label: string) => { const list = words(label); const first = list.findIndex(word => !adjective(word)); return stemOf(list[first < 0 ? list.length - 1 : first] ?? ''); };
  // Broader only when the shorter label heads the longer one: its first words with a qualifying phrase after them
  // ("Anhörung im Verwaltungsverfahren", "Wichtiger Grund für Meldeversäumnis"), or its last words with only
  // adjectives before them ("Persönliche Anhörung"). "Ablehnung Überprüfungsantrag" is a kind of Ablehnung.
  const isHeadOf = (short: string, long: string) => {
    // "A und B", "A / B", "A oder B": a combination or another name, not a narrower concept.
    if (/\s(?:und|oder)\s|\//.test(long)) return false;
    const head = words(short).map(stemOf), list = words(long).map(stemOf), raw = words(long);
    if (!head.length || list.length <= head.length) return false;
    if (head.every((stem, i) => list[i] === stem)) return true;
    const offset = list.length - head.length;
    return head.every((stem, i) => list[offset + i] === stem) && raw.slice(0, offset).every(adjective);
  };
  // The same label, or nearly the same text, is a duplicate to merge or tell apart: close_match, the most
  // important kind for an editor. A label inside a longer one is broader only when the texts really differ.
  const sameLabel = labelA.size > 0 && labelA.size === labelB.size && [...labelA].every(stem => labelB.has(stem));
  const labelOf = bare;
  const contains = (within(labelA, labelB) && isHeadOf(labelOf(a), labelOf(b))) || (within(labelB, labelA) && isHeadOf(labelOf(b), labelOf(a)));
  const predicate = sameLabel ? 'close_match' : contains ? 'broader_than' : text >= 0.6 && headOf(labelOf(a)) === headOf(labelOf(b)) ? 'close_match' : 'related_to';
  const [broad, narrow] = predicate === 'broader_than' && within(labelB, labelA) && isHeadOf(labelOf(b), labelOf(a)) ? [b, a] : [a, b];
  const sources = shared.flatMap(paragraph => (normsOf.get(paragraph) ?? []).filter(norm => norm.contentDigest).map(norm => ({ sourceId: norm.sourceId, contentDigest: norm.contentDigest! })));
  const why = [
    shared.length ? `beide zitieren ${shared.map(paragraph => `§ ${paragraph}`).join(', ')}` : '',
    text > 0 && sharedStems.length ? `gemeinsame Begriffe: ${sharedStems.slice(0, 4).join(', ')}` : '',
    isResearch ? 'in der ursprünglichen Recherche verknüpft' : '',
  ].filter(Boolean).join('; ');
  return {
    key: `${broad}|${predicate}|${narrow}`, subject: { kind: 'concept', id: broad }, predicate, object: { kind: 'concept', id: narrow }, score, level,
    meaning: predicate === 'close_match' ? `„${byId.get(a)!.labelDe}“ (${a}) und „${byId.get(b)!.labelDe}“ (${b}) scheinen derselbe Begriff zu sein: ${why}. Zusammenführen oder den Unterschied benennen.` : predicate === 'broader_than' ? `„${byId.get(broad)!.labelDe}“ ist der Oberbegriff von „${byId.get(narrow)!.labelDe}“: ${why}.` : `„${byId.get(a)!.labelDe}“ und „${byId.get(b)!.labelDe}“ gehören zusammen: ${why}.`,
    evidence, sources: [...new Map(sources.map(source => [source.sourceId, source])).values()],
  };
}

function buildNormCandidates(
  concepts: readonly CandidateConcept[],
  cited: Map<string, Set<string>>,
  normsOf: Map<string, CandidateNorm[]>,
  vec: Map<string, Vector>,
): RelationCandidate[] {
  const candidates: RelationCandidate[] = [];
  for (const concept of concepts) {
    for (const paragraph of [...cited.get(concept.id)!].sort()) for (const norm of normsOf.get(paragraph) ?? []) {
      const quoteStems = new Set(stems(norm.quote ?? ''));
      const terms = [...vec.get(concept.id)!.stems].filter(stem => quoteStems.has(stem) && stem.length >= 5).sort();
      const grounded = terms.length >= 2;
      candidates.push({
        key: `${concept.id}|governed_by|${norm.key}`, subject: { kind: 'concept', id: concept.id }, predicate: 'governed_by', object: { kind: 'norm', id: norm.key },
        score: round(Math.min(1, 0.5 + 0.1 * terms.length)), level: grounded ? 'A' : 'B',
        meaning: grounded ? `„${concept.labelDe}“ beruht auf ${norm.title}: der Begriff zitiert die Vorschrift, und der amtliche Text verwendet seine Begriffe ${terms.slice(0, 4).join(', ')}.` : `„${concept.labelDe}“ zitiert ${norm.title}; der erfasste Auszug verwendet seine Begriffe nicht. Prüfen, ob der Auszug die passende Stelle ist.`,
        evidence: [grounded ? { type: 'statute_text', normKey: norm.key, url: norm.url, terms: terms.slice(0, 8) } : { type: 'cited_paragraph', normKey: norm.key, url: norm.url }],
        sources: norm.contentDigest ? [{ sourceId: norm.sourceId, contentDigest: norm.contentDigest }] : [],
      });
    }
  }
  return candidates;
}

/**
 * Suggests relations between the concepts, and from each concept to the paragraphs it cites. Scores and levels:
 *   law  = specificity of the shared paragraphs (sum of IDF, scaled by ln N, at most 1);
 *   text = cosine of the text vectors;  score = 0.45 law + 0.40 text + 0.15 research link.
 *   A: a specific shared paragraph (law ≥ 0.5) and text ≥ 0.15, or the concept's words in the cited statute text;
 *   B: a specific shared paragraph, or some law and text ≥ 0.25, or a cited paragraph without text overlap;
 *   C: text or research link only.
 */
export function suggestRelations(concepts: readonly CandidateConcept[], norms: readonly CandidateNorm[], options: CandidateOptions = {}): CandidateResult {
  const perConcept = options.perConcept ?? 12;
  const minScore = options.minScore ?? 0.12;
  const n = concepts.length;
  const lnN = Math.log(n);
  const byId = new Map(concepts.map(concept => [concept.id, concept]));
  const texts = new Map(concepts.map(concept => [concept.id, stems([concept.labelDe ?? '', concept.labelDe ?? '', concept.definitionDe ?? '', ...(concept.recognitionPhrasesDe ?? [])].join(' '))]));
  const vec = vectors(texts);
  const cited = new Map(concepts.map(concept => [concept.id, new Set((concept.legalReferences ?? []).flatMap(citedParagraphs))]));
  const paragraphDf = new Map<string, number>();
  for (const set of cited.values()) for (const paragraph of set) paragraphDf.set(paragraph, (paragraphDf.get(paragraph) ?? 0) + 1);
  const normsOf = new Map<string, CandidateNorm[]>();
  for (const norm of norms) {
    const paragraph = citedParagraphs(norm.title)[0];
    if (paragraph) normsOf.set(paragraph, [...(normsOf.get(paragraph) ?? []), norm]);
  }
  const index = relationIndex(concepts);
  const research = new Set<string>();
  for (const concept of concepts) for (const reference of concept.relatedConcepts) {
    const target = index.resolve(reference);
    if (target.kind === 'resolved' && target.id !== concept.id) research.add([concept.id, target.id].sort().join('\u0000'));
  }

  const pairs = new Map<string, { a: string; b: string; law: number; text: number; shared: string[]; research: boolean }>();
  const consider = (a: string, b: string, keep: boolean) => {
    const pair = [a, b].sort();
    const key = pair.join('\u0000');
    if (pairs.has(key) || a === b) return;
    const shared = [...cited.get(pair[0])!].filter(paragraph => cited.get(pair[1])!.has(paragraph)).sort();
    const law = Math.min(1, shared.reduce((sum, paragraph) => sum + Math.log(n / paragraphDf.get(paragraph)!), 0) / lnN);
    const text = cosine(vec.get(pair[0])!, vec.get(pair[1])!);
    const isResearch = research.has(key);
    if (keep || 0.45 * law + 0.4 * text >= minScore) pairs.set(key, { a: pair[0], b: pair[1], law, text, shared, research: isResearch });
  };
  // Nearest neighbours by the law and text signals, then every research link (unless measuring without them).
  for (const concept of concepts) {
    const scored = concepts.filter(other => other.id !== concept.id).map(other => {
      const shared = [...cited.get(concept.id)!].filter(paragraph => cited.get(other.id)!.has(paragraph));
      const law = Math.min(1, shared.reduce((sum, paragraph) => sum + Math.log(n / paragraphDf.get(paragraph)!), 0) / lnN);
      return { id: other.id, score: 0.45 * law + 0.4 * cosine(vec.get(concept.id)!, vec.get(other.id)!) };
    }).filter(entry => entry.score >= minScore).sort((x, y) => y.score - x.score || x.id.localeCompare(y.id)).slice(0, perConcept);
    for (const entry of scored) consider(concept.id, entry.id, false);
  }
  const rediscovered = [...research].filter(key => pairs.has(key)).length;
  if (!options.ignoreResearchLinks) for (const key of research) { const [a, b] = key.split('\u0000'); consider(a, b, true); }

  const candidates: RelationCandidate[] = [];
  for (const pair of pairs.values()) {
    candidates.push(buildConceptCandidate(pair, byId, vec, normsOf, paragraphDf, n, lnN, !!options.ignoreResearchLinks));
  }

  candidates.push(...buildNormCandidates(concepts, cited, normsOf, vec));
  candidates.sort((x, y) => x.level.localeCompare(y.level) || y.score - x.score || x.key.localeCompare(y.key));
  return { candidates, evaluation: { researchLinks: research.size, rediscovered, recall: research.size ? round(rediscovered / research.size) : 0 } };
}
