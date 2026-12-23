// SPDX-License-Identifier: Apache-2.0
// Linked data. Concepts are SKOS concepts. A relation is not written as a plain
// triple, because that would lose its status: each one is an rdf:Statement with
// subject, predicate, object, period, citations and status. SKOS relations
// (skos:related, skos:broader …) are left out on purpose: they would state the
// relation as a fact, and skos:exactMatch even carries over to further concepts.
import { MODEL_NOTE, statements, type ExportRelease } from "./release.js";

/** Placeholder until the project has its own domain, as in the schemas. */
export const BASE = "https://mappingthelaw.org/";
/** The project's own terms, in every RDF format. */
export const NAMESPACE = `${BASE}ns#`;

const iri = (kind: string, id: string) => `${BASE}id/${kind}/${encodeURIComponent(id)}`;
const endIri = (end: string) => iri(end.slice(0, end.indexOf(":")), end.slice(end.indexOf(":") + 1));
const date = (value: string | null | undefined) => (value ? { "@type": "xsd:date", "@value": value } : undefined);

export function releaseToJsonLd(release: ExportRelease): object {
  const scheme = `${BASE}id/release/${release.manifest.release}`;
  return {
    "@context": {
      rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
      skos: "http://www.w3.org/2004/02/skos/core#",
      dcterms: "http://purl.org/dc/terms/",
      rdfs: "http://www.w3.org/2000/01/rdf-schema#",
      xsd: "http://www.w3.org/2001/XMLSchema#",
      mtl: NAMESPACE,
    },
    "@graph": [
      {
        "@id": scheme,
        "@type": "skos:ConceptScheme",
        "dcterms:title": { "@language": "de", "@value": `Mapping the Law, Release ${release.manifest.release}` },
        "dcterms:license": { "@id": "http://creativecommons.org/licenses/by/4.0/" },
        "mtl:knownAt": date(release.manifest.knownAt),
      },
      ...release.concepts.map((c) => ({
        "@id": iri("concept", c.id),
        "@type": "skos:Concept",
        "skos:inScheme": { "@id": scheme },
        "skos:notation": c.id,
        "skos:prefLabel": { "@language": "de", "@value": c.label },
        ...(c.definition ? { "skos:definition": { "@language": "de", "@value": c.definition } } : {}),
      })),
      ...release.norms.map((n) => ({
        "@id": iri("norm", n.key),
        "@type": "mtl:Norm",
        "rdfs:label": { "@language": "de", "@value": n.fundstelle },
        ...(n.url ? { "rdfs:seeAlso": { "@id": n.url } } : {}),
        ...(n.quellenstand ? { "mtl:sourceCheckedOn": date(n.quellenstand) } : {}),
      })),
      ...statements(release).map(({ relation: r, expertStatus, models }) => ({
        "@id": iri("relation", r.id),
        "@type": "rdf:Statement",
        "rdf:subject": { "@id": endIri(r.s) },
        "rdf:predicate": { "@id": `mtl:${r.p}` },
        "rdf:object": { "@id": endIri(r.o) },
        "mtl:expertStatus": expertStatus,
        "mtl:evidenceStatus": r.evidenceStatus,
        "mtl:curatedByProject": Boolean(r.curation),
        "mtl:validityMode": r.applicability.mode,
        ...(r.applicability.from ? { "mtl:validFrom": date(r.applicability.from) } : {}),
        ...(r.applicability.until ? { "mtl:validUntil": date(r.applicability.until) } : {}),
        ...(r.evidence.length > 0
          ? { "mtl:evidence": r.evidence.map((e) => ({ "mtl:kind": e.kind ?? "authored", "rdfs:label": e.fundstelle, ...(e.url ? { "rdfs:seeAlso": { "@id": e.url } } : {}), ...(e.quellenstand ? { "mtl:sourceCheckedOn": date(e.quellenstand) } : {}), ...(e.note ? { "rdfs:comment": { "@language": "de", "@value": e.note } } : {}) })) }
          : {}),
        ...(models
          ? { "mtl:modelResult": {
              "rdfs:comment": { "@language": "de", "@value": MODEL_NOTE },
              "mtl:asked": models.asked, "mtl:answered": models.answered, "mtl:agree": models.agree, "mtl:carried": models.carried,
              "mtl:reject": models.reject, "mtl:counterProposal": models.counterProposal,
            } }
          : {}),
      })),
    ],
  };
}
