// SPDX-License-Identifier: Apache-2.0
/** Excerpt of one relation in graph.json. A test compares every field with the export. */
export const jsonExample = {
  "@id": "https://mappingthelaw.org/id/relation/rel%3Asha256%3A8665e9460ba17f5cf05ca6e78098eb288be30764b9703657d87c1bf5c95e88a1",
  "@type": "rdf:Statement",
  "rdf:subject": { "@id": "https://mappingthelaw.org/id/concept/CONCEPT_MITWIRKUNGSPFLICHT" },
  "rdf:predicate": { "@id": "mtl:broader_than" },
  "rdf:object": { "@id": "https://mappingthelaw.org/id/concept/CONCEPT_ANGABE_TATSACHEN" },
  "mtl:expertStatus": "offen",
  "mtl:evidenceStatus": "ausstehend",
  "mtl:evidence": [{
    "mtl:kind": "model_cited",
    "rdfs:label": "§ 60 Abs. 1 SGB I (Mitwirkung)",
    "rdfs:seeAlso": { "@id": "https://www.gesetze-im-internet.de/sgb_1/__60.html" },
    "mtl:sourceCheckedOn": { "@type": "xsd:date", "@value": "2026-10-11" },
  }],
};
