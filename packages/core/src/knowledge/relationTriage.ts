// SPDX-License-Identifier: Apache-2.0
import { findNormCitations, parseNormTitle } from "../citations/normParser.js";
import type { ModelAssessment } from "../graphPackage/index.js";

interface TriageConcept {
  id: string;
  label: string;
  definition?: string | null;
}

interface TriageNorm {
  key: string;
  fundstelle: string;
  quote?: string;
}

interface TriageRelation {
  id: string;
  s: string;
  p: string;
  o: string;
  evidence?: readonly { kind?: string }[];
}

interface PriorModelReview {
  verdict: string;
  proposal?: { predicate?: string };
  adopted: boolean;
}

export interface RelationTriageRelease {
  concepts: readonly TriageConcept[];
  norms: readonly TriageNorm[];
  relations: readonly TriageRelation[];
  modelAssessments?: readonly (ModelAssessment & { relationId: string })[];
  priorModelReviews?: readonly (PriorModelReview & { relationId: string })[];
}

export const RELATED_TO_BUCKETS = [
  "subsumed_by_sharper_predicate",
  "contested_with_counter_proposal",
  "shared_norm_pair",
  "cross_norm_pair",
  "endpoint_ungrounded",
] as const;

export type RelatedToBucket = typeof RELATED_TO_BUCKETS[number];

const suggestedActions: Record<RelatedToBucket, string> = {
  subsumed_by_sharper_predicate: "Prüfen, ob die präzisere Kante die allgemeine Beziehung vollständig abdeckt.",
  contested_with_counter_proposal: "Modellhinweis anhand der Quellen prüfen und über das Prädikat entscheiden.",
  shared_norm_pair: "Am gemeinsamen Normtext prüfen, welches Prädikat den Zusammenhang beschreibt.",
  cross_norm_pair: "Den Zusammenhang anhand der Normen beider Begriffe prüfen.",
  endpoint_ungrounded: "Für die Begriffe ohne Normbezug nach einer einschlägigen Fundstelle suchen.",
};

const MODEL_NOTICE = "Modellhinweis ohne fachliche Autorität.";
const SYMMETRIC_PREDICATES = new Set(["related_to", "close_match", "exact_match"]);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const conceptNode = (id: string) => `concept:${id}`;

function unorderedPairKey(s: string, o: string): string {
  return JSON.stringify(s <= o ? [s, o] : [o, s]);
}

function indexGraph(release: RelationTriageRelease) {
  const concepts = new Map(release.concepts.map(concept => [conceptNode(concept.id), concept]));
  const norms = new Map(release.norms.map(norm => [`norm:${norm.key}`, norm]));
  const grounding = new Map<string, Set<string>>();
  const degrees = new Map<string, number>();
  for (const { s, p, o } of release.relations) {
    // Degree counts incoming and outgoing endpoints, including governed_by.
    degrees.set(s, (degrees.get(s) ?? 0) + 1);
    degrees.set(o, (degrees.get(o) ?? 0) + 1);
    if (p === "governed_by" && concepts.has(s) && norms.has(o)) {
      const links = grounding.get(s) ?? new Set<string>();
      links.add(o);
      grounding.set(s, links);
    }
  }
  return {
    concepts,
    norms,
    normNodes: (node: string) => [...(grounding.get(node) ?? [])].sort(compare),
    endpointDegree: ({ s, o }: TriageRelation) => (degrees.get(s) ?? 0) + (s === o ? 0 : degrees.get(o) ?? 0),
  };
}

function quoteExcerpt(quote: string): string {
  const normalized = quote.replace(/\s+/gu, " ").trim();
  const characters = Array.from(normalized);
  return characters.length > 280 ? characters.slice(0, 279).join("").trimEnd() + "…" : normalized;
}

/** Editorial questions over the release's stored edges, in waterfall order. */
export function triageRelatedToRelations(release: RelationTriageRelease) {
  const graph = indexGraph(release);
  const assessments = new Map(release.modelAssessments?.map(a => [a.relationId, a]));
  const reviews = new Map(release.priorModelReviews?.map(r => [r.relationId, r]));
  const sharperPairs = new Map<string, TriageRelation[]>();
  const relatedPairs = new Map<string, string[]>();
  const related = release.relations.filter(edge => edge.p === "related_to");
  for (const edge of release.relations) {
    const { s, p, o, id } = edge;
    const pair = unorderedPairKey(s, o);
    if (p === "related_to") {
      const ids = relatedPairs.get(pair) ?? [];
      ids.push(id);
      relatedPairs.set(pair, ids);
    } else if (p !== "governed_by" && graph.concepts.has(s) && graph.concepts.has(o)) {
      const edges = sharperPairs.get(pair) ?? [];
      edges.push(edge);
      sharperPairs.set(pair, edges);
    }
  }

  const bucketCounts: Record<RelatedToBucket, number> = {
    subsumed_by_sharper_predicate: 0,
    contested_with_counter_proposal: 0,
    shared_norm_pair: 0,
    cross_norm_pair: 0,
    endpoint_ungrounded: 0,
  };
  const items = related.map(edge => {
    const { id, s, o } = edge;
    const subjectNorms = graph.normNodes(s);
    const objectNorms = new Set(graph.normNodes(o));
    const sharedNorms = subjectNorms.filter(node => objectNorms.has(node)).map(node => {
      const { key, fundstelle, quote } = graph.norms.get(node)!;
      return { key, fundstelle, quoteExcerpt: quoteExcerpt(quote ?? "") };
    });
    const sharperRelations = (sharperPairs.get(unorderedPairKey(s, o)) ?? []).map(sharper => ({
      relationId: sharper.id,
      predicate: sharper.p,
      direction: sharper.s === s ? "same" as const : "reversed" as const,
    })).sort((a, b) => compare(a.relationId, b.relationId));
    const assessment = assessments.get(id);
    const review = reviews.get(id);
    let bucket: RelatedToBucket;
    if (sharperRelations.length) bucket = "subsumed_by_sharper_predicate";
    else if (assessment && (assessment.counterProposal > 0 || assessment.reject > 0)) bucket = "contested_with_counter_proposal";
    else if (sharedNorms.length) bucket = "shared_norm_pair";
    else if (subjectNorms.length && objectNorms.size) bucket = "cross_norm_pair";
    else bucket = "endpoint_ungrounded";
    bucketCounts[bucket]++;

    return {
      relationId: id, s, o,
      subjectLabel: graph.concepts.get(s)?.label ?? s,
      objectLabel: graph.concepts.get(o)?.label ?? o,
      bucket,
      sharperRelations,
      sharedNorms,
      modelSignal: assessment ? {
        authority: "non_authoritative" as const,
        noticeDe: MODEL_NOTICE,
        counterProposal: assessment.counterProposal,
        reject: assessment.reject,
      } : null,
      ...(review && { priorModelReview: {
        verdict: review.verdict,
        ...(review.proposal?.predicate && { proposal: { predicate: review.proposal.predicate } }),
        adopted: review.adopted,
      } }),
      structuralReach: graph.endpointDegree(edge),
      suggestedActionDe: suggestedActions[bucket],
    };
  });

  items.sort((a, b) => RELATED_TO_BUCKETS.indexOf(a.bucket) - RELATED_TO_BUCKETS.indexOf(b.bucket)
    || b.structuralReach - a.structuralReach || compare(a.relationId, b.relationId));
  return {
    relatedToTotal: related.length,
    bucketCounts,
    items,
    diagnostics: {
      symmetricDuplicateRelatedToIds: [...relatedPairs.values()].filter(ids => ids.length > 1).flat().sort(compare),
      selfLoopRelatedToIds: related.filter(({ s, o }) => s === o).map(({ id }) => id).sort(compare),
    },
  };
}

type Address = ReturnType<typeof parseNormTitle>[number];

function addressKey({ law, paragraph, absatz, satz, nummer, buchstabe }: Address): string {
  return JSON.stringify([law, paragraph, absatz, satz, nummer, buchstabe]);
}

/** Prefer exact addresses, then stored parent provisions. A sibling provision is only a review lead. */
function normMatcher(norms: readonly TriageNorm[]) {
  const index = new Map<string, Set<string>>();
  const section = ({ law, paragraph }: Address) => JSON.stringify([law, paragraph]);
  const subsection = ({ law, paragraph, absatz }: Address) => JSON.stringify([law, paragraph, absatz]);

  for (const norm of norms) {
    for (const address of parseNormTitle(norm.fundstelle)) {
      if (!address.law) continue;
      const keys = [addressKey(address), section(address)];
      if (address.absatz) keys.push(subsection(address));
      for (const key of keys) {
        const matches = index.get(key) ?? new Set<string>();
        matches.add(norm.key);
        index.set(key, matches);
      }
    }
  }

  return (address: Address) => {
    const { law, paragraph, absatz } = address;
    const exact = index.get(addressKey(address));
    if (exact) return { ...address, matchGranularity: "exact" as const, matchedNormKeys: [...exact].sort(compare) };

    const paragraphNorms = index.get(addressKey({ law, paragraph }));
    let fallback = paragraphNorms ?? index.get(section(address));
    if (absatz) {
      const subsectionNorms = index.get(subsection(address));
      if (subsectionNorms) {
        // A stored Absatz covers its sentences. Otherwise show the same Absatz's
        // finer provisions and any whole-paragraph record that also covers the citation.
        fallback = index.get(addressKey({ law, paragraph, absatz }))
          ?? new Set([...subsectionNorms, ...(paragraphNorms ?? [])]);
      }
    }
    return {
      ...address,
      matchGranularity: fallback ? "fallback" as const : null,
      matchedNormKeys: [...(fallback ?? [])].sort(compare),
    };
  };
}

export function discoverUngroundedNormCandidates(release: RelationTriageRelease) {
  const graph = indexGraph(release);
  const matchNorm = normMatcher(release.norms);
  const blocked = new Map<string, number>();
  for (const { s, p, o } of release.relations) {
    if (p !== "related_to") continue;
    for (const node of new Set([s, o])) blocked.set(node, (blocked.get(node) ?? 0) + 1);
  }

  return release.concepts.flatMap(({ id, label, definition }) => {
    const node = conceptNode(id);
    if (graph.normNodes(node).length) return [];
    // Parse the fields separately so a citation cannot span the label and definition.
    const citations = findNormCitations([{ page: 1, text: label }, { page: 2, text: definition ?? "" }])
      .map(({ page, quote, addresses, following }) => ({
        field: page === 1 ? "label" as const : "definition" as const,
        quote,
        following,
        addresses: addresses.map(matchNorm),
      }));
    if (!citations.length) return [];
    return [{
      conceptId: id, label, citations,
      blockedRelatedToCount: blocked.get(node) ?? 0,
      matchedNormKeys: [...new Set(citations.flatMap(c => c.addresses.flatMap(a => a.matchedNormKeys)))].sort(compare),
    }];
  }).sort((a, b) => b.blockedRelatedToCount - a.blockedRelatedToCount
    || b.matchedNormKeys.length - a.matchedNormKeys.length || compare(a.conceptId, b.conceptId));
}

export interface CentralityReviewOptions {
  alreadyReviewedRelationIds?: Iterable<string>;
  includeRelatedTo?: boolean;
}

/** Cross-book bridges join endpoints with known, disjoint sets of laws. */
export function buildCentralityReviewQueue(release: RelationTriageRelease, options: CentralityReviewOptions = {}) {
  const graph = indexGraph(release);
  const reviewed = new Set(options.alreadyReviewedRelationIds);
  const lawsByNorm = new Map([...graph.norms].map(([node, norm]) => [
    node, parseNormTitle(norm.fundstelle).flatMap(({ law }) => law ? [law] : []),
  ]));
  const lawsFor = (node: string) => new Set(
    (graph.norms.has(node) ? [node] : graph.normNodes(node)).flatMap(norm => lawsByNorm.get(norm) ?? []),
  );

  const items = release.relations.filter(({ id, p }) => !reviewed.has(id) && (options.includeRelatedTo || p !== "related_to"))
    .map(edge => {
      const { id, s, p, o } = edge;
      const subjectLaws = lawsFor(s);
      const objectLaws = lawsFor(o);
      const crossLawBookBridge = subjectLaws.size > 0 && objectLaws.size > 0
        && [...subjectLaws].every(law => !objectLaws.has(law));
      const isDirectionalConceptEdge = graph.concepts.has(s) && graph.concepts.has(o)
        && p !== "governed_by" && !SYMMETRIC_PREDICATES.has(p);
      const hasAuthoredEvidence = edge.evidence?.some(({ kind }) => kind === "authored") ?? false;
      const endpointDegree = graph.endpointDegree(edge);
      const score = endpointDegree + (crossLawBookBridge ? 15 : 0)
        + (isDirectionalConceptEdge ? 10 : 0) + (hasAuthoredEvidence ? 5 : 0);
      return {
        relationId: id, s, p, o, score, endpointDegree, crossLawBookBridge, isDirectionalConceptEdge, hasAuthoredEvidence,
        subjectLabel: graph.concepts.get(s)?.label ?? graph.norms.get(s)?.fundstelle ?? s,
        objectLabel: graph.concepts.get(o)?.label ?? graph.norms.get(o)?.fundstelle ?? o,
      };
    }).sort((a, b) => b.score - a.score || compare(a.relationId, b.relationId));

  return {
    disclaimerDe: "Strukturelle Reichweite im Graphen — keine fachliche Gewichtung, keine Wahrscheinlichkeit und keine Rechtsprüfung.",
    items,
  };
}
