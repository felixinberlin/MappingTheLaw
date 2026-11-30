// SPDX-License-Identifier: Apache-2.0
import type { RdfGraph, RdfTerm, RdfTriple } from "@mappingthelaw/rdf";
import { checkSkos, type SkosLabel, type SkosVocabulary } from "./check.js";

const PREFIXES = {
  rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  skos: "http://www.w3.org/2004/02/skos/core#",
  dcterms: "http://purl.org/dc/terms/",
} as const;

/**
 * Concepts and labels as a graph for `toTurtle` or `toNTriples`. Stops at any
 * error from `checkSkos`. Adds no links between concepts: no broader, narrower,
 * related or matches.
 */
export function skosToGraph(vocabulary: SkosVocabulary): RdfGraph {
  const errors = checkSkos(vocabulary).filter((finding) => finding.level === "error");
  if (errors.length > 0) {
    throw new Error(`Invalid SKOS vocabulary: ${errors.map((e) => `${e.code} (${e.concepts.length > 0 ? `concepts ${e.concepts.join(", ")}` : "scheme"})`).join("; ")}`);
  }

  const triples: RdfTriple[] = [];
  const seen = new Set<string>();
  const add = (subject: string, predicate: string, object: RdfTerm) => {
    const name = JSON.stringify([subject, predicate, object]);
    if (seen.has(name)) return;
    seen.add(name);
    triples.push({ subject: { kind: "iri", value: subject }, predicate, object });
  };
  const iri = (value: string): RdfTerm => ({ kind: "iri", value });
  // Lower case, because "de-AT" and "de-at" are the same language.
  const text = ({ text: value, language }: SkosLabel): RdfTerm =>
    language === undefined ? { kind: "literal", value } : { kind: "literal", value, language: language.toLowerCase() };
  const { rdf, skos, dcterms } = PREFIXES;

  const { scheme, concepts } = vocabulary;
  if (scheme) {
    add(scheme.iri, `${rdf}type`, iri(`${skos}ConceptScheme`));
    for (const title of scheme.titles) add(scheme.iri, `${dcterms}title`, text(title));
    if (scheme.license !== undefined) add(scheme.iri, `${dcterms}license`, iri(scheme.license));
  }
  for (const concept of concepts) {
    add(concept.iri, `${rdf}type`, iri(`${skos}Concept`));
    if (scheme) add(concept.iri, `${skos}inScheme`, iri(scheme.iri));
    if (concept.notation !== undefined) add(concept.iri, `${skos}notation`, { kind: "literal", value: concept.notation });
    for (const label of concept.preferred) add(concept.iri, `${skos}prefLabel`, text(label));
    for (const label of concept.alternative ?? []) add(concept.iri, `${skos}altLabel`, text(label));
    for (const label of concept.hidden ?? []) add(concept.iri, `${skos}hiddenLabel`, text(label));
    for (const definition of concept.definitions ?? []) add(concept.iri, `${skos}definition`, text(definition));
  }
  return { prefixes: PREFIXES, triples };
}
