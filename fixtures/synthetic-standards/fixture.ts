// SPDX-License-Identifier: Apache-2.0
import { relationDigest, releaseRelationId, tallyRelation, type OrderedExpertVote, type VoteChoice } from "@mappingthelaw/core";
import { createTermLink, type SssomMappingSet } from "@mappingthelaw/term-links";
import { syntheticExperts, syntheticPersonas } from "./personas.ts";

export const fixtureVersion = "0.1.0";
const citation = { normKey: "sgb1_60", fundstelle: "§ 60 Abs. 1 Satz 1 Nr. 3 SGB I", quellenstand: "2026-11-29" };
const endpoints = { s: "concept:demo-unterlagen", p: "verweist_auf", o: "norm:sgb1_60" };
const relation = {
  ...endpoints,
  id: releaseRelationId(endpoints.s, endpoints.p, endpoints.o),
  applicability: { mode: "unknown" },
  evidence: [citation],
};
const revised = { ...relation, scope: "Nur für die im Beispiel angeforderten Beweisurkunden." };
type Persona = keyof typeof syntheticPersonas;

function ballot(persona: Persona, choice: VoteChoice, order: number): OrderedExpertVote {
  return {
    order,
    vote: {
      id: `vote-demo-${order}`,
      expertId: syntheticPersonas[persona].id,
      relationId: relation.id,
      relationDigest: relationDigest(relation),
      statement: "Synthetischer Verweis von Unterlagen auf § 60 SGB I",
      choice,
      citation,
    },
  };
}

const first = ballot("advice", "zustimmen", 1);
const second = ballot("law", "zustimmen", 2);
const third = ballot("research", "zustimmen", 3);
const abstention = ballot("administration", "enthalten", 4);
const hint = ballot("guest", "zustimmen", 5);
const objection = ballot("research", "ablehnen", 6);

export const scenarios = [
  { id: "einzelpruefung", label: "Eine menschliche Prüfung", relation, votes: [first] },
  { id: "bestaetigung", label: "Bestätigung mit Enthaltung", relation, votes: [first, second, third, abstention, hint] },
  { id: "widerspruch", label: "Widerspruch mit Fundstelle", relation, votes: [first, second, third, abstention, hint, objection] },
  { id: "neue-fassung", label: "Geänderte Relation", relation: revised, votes: [first, second, third, abstention, hint, objection] },
] as const;

export function assessScenario(scenario: typeof scenarios[number]) {
  return tallyRelation(scenario.relation, scenario.votes, syntheticExperts);
}

const mappingDefaults = {
  objectVocabulary: "testb:vocabulary",
  objectSourceVersion: "2",
  authorId: `demo:${syntheticPersonas.advice.id}`,
  mappingDate: citation.quellenstand,
};

export const mappings: SssomMappingSet = {
  mappingSetId: "https://example.invalid/demo/mappings",
  mappingSetVersion: fixtureVersion,
  mappingSetTitle: "Synthetische Zuordnungen für Mapping the Law",
  license: "https://creativecommons.org/licenses/by/4.0/",
  subjectSource: "testa:vocabulary",
  subjectSourceVersion: "1",
  mappingDate: citation.quellenstand,
  curieMap: {
    testa: "https://example.invalid/demo/vocab/a/",
    testb: "https://example.invalid/demo/vocab/b/",
    demo: "https://example.invalid/demo/persona/",
  },
  links: [
    createTermLink({
      ...mappingDefaults,
      subjectId: "testa:unterlagen-einreichen",
      subjectLabel: "Unterlagen einreichen",
      predicate: "close",
      objectId: "testb:nachweise-abgeben",
      objectLabel: "Nachweise abgeben",
      reason: "Unterlagen umfasst im Beispiel auch Dokumente ohne Nachweisfunktion.",
    }),
    createTermLink({
      ...mappingDefaults,
      subjectId: "testa:bescheid-pruefen",
      subjectLabel: "Bescheid prüfen",
      predicate: "exact",
      objectId: "testb:bescheid-pruefung",
      objectLabel: "Bescheidprüfung",
      reason: "Beide Testvokabulare verwenden dieselbe Definition. Die Prüfung ist simuliert.",
      reviewStatus: "reviewed",
      reviewedBy: `demo:${syntheticPersonas.law.id}`,
      reviewedAt: citation.quellenstand,
      reviewedSourceUri: "https://example.invalid/demo/review/bescheid",
    }),
  ],
};
