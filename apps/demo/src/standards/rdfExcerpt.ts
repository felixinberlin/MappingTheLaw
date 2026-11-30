// SPDX-License-Identifier: Apache-2.0
/** The same relation as in jsonExample.ts. A test compares this excerpt with graph.ttl. */
export const rdfExample = `<https://mappingthelaw.org/id/relation/rel%3Asha256%3A8665e9460ba17f5cf05ca6e78098eb288be30764b9703657d87c1bf5c95e88a1>
  a rdf:Statement ;
  rdf:subject <https://mappingthelaw.org/id/concept/CONCEPT_MITWIRKUNGSPFLICHT> ;
  rdf:predicate mtl:broader_than ;
  rdf:object <https://mappingthelaw.org/id/concept/CONCEPT_ANGABE_TATSACHEN> ;
  mtl:expertStatus "offen" ;
  mtl:evidenceStatus "ausstehend" ;`;
