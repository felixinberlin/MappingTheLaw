// SPDX-License-Identifier: Apache-2.0
// Describes every mtl: term in the release and PROV exports. It only names and
// explains terms. Axioms such as domain, range, subclass, symmetric, functional
// or disjoint are left out on purpose: programs could draw conclusions from
// them that nobody has reviewed.
import { NAMESPACE } from "@mappingthelaw/open-data";
import { PREDICATES } from "@mappingthelaw/package-text";
import { jsonLdToGraph, type RdfGraph } from "@mappingthelaw/rdf";

export interface VocabularyTerm {
  type: "Class" | "ObjectProperty" | "DatatypeProperty";
  label: string;
  comment: string;
}

const value = (label: string, comment: string): VocabularyTerm => ({ type: "DatatypeProperty", label, comment });
const link = (label: string, comment: string): VocabularyTerm => ({ type: "ObjectProperty", label, comment });

const RELATION_TYPES = Object.fromEntries(Object.entries(PREDICATES).map(([id, info]) => [
  id, link(info.short, `${info.description} Aus dieser Beziehungsart wird nichts abgeleitet.`),
]));

/** Local name → description. */
export const TERMS: Readonly<Record<string, VocabularyTerm>> = {
  ...RELATION_TYPES,
  Norm: { type: "Class", label: "Norm", comment: "Eine gesetzliche Vorschrift oder ein Teil davon, auf die der Graph verweist." },
  knownAt: value("Datenstand", "Datenstand des Releases."),
  sourceCheckedOn: value("Quellenstand", "Erfasster Quellenstand. Das Datum belegt keine Fachprüfung."),
  expertStatus: value("Fachstatus", "Aus den Stimmen von Fachleuten abgeleiteter Status. Ergebnisse von Modellen ändern ihn nicht."),
  evidenceStatus: value("Prüfstand der Belege", "Gibt an, ob die Belege der Verbindung geprüft sind."),
  curatedByProject: value("vom Projekt gesichtet", "Das Projekt hat die Verbindung gesichtet. Das ist keine Fachprüfung."),
  validityMode: value("Art der Geltung", "Form der erfassten zeitlichen Geltung. „unspecified“ heißt: nicht festgelegt."),
  validFrom: value("gilt ab", "Erster Tag der erfassten Geltung."),
  validUntil: value("gilt bis", "Ende der erfassten Geltung."),
  evidence: link("Beleg", "Für die Verbindung erfasste Fundstelle. Ihre Art steht in mtl:kind."),
  kind: value("Art des Belegs", "„model_cited“: von einem Sprachmodell genannt. „concept_norm“: Norm eines verbundenen Begriffs als Hinweis. „authored“: am Gesetzestext geprüft. Keine dieser Arten ist ein Fachstatus."),
  modelResult: link("Modellergebnis", "Gezählte Antworten von Sprachmodellen. Keine Fachprüfung und keine Wahrscheinlichkeit."),
  asked: value("gefragt", "Anzahl der gefragten Modelle."),
  answered: value("geantwortet", "Anzahl der Modelle, die geantwortet haben."),
  agree: value("zugestimmt", "Anzahl der zustimmenden Antworten."),
  carried: value("übernommen", "Anzahl der Antworten, die aus einer verwandten Frage zu denselben Begriffen übernommen wurden."),
  reject: value("abgelehnt", "Anzahl der ablehnenden Antworten."),
  counterProposal: value("Gegenvorschlag", "Anzahl der Antworten mit einer anderen Beziehungsart."),
  choice: value("Auswahl", "Auswahl in einer Fachstimme."),
  sequence: value("Reihenfolge", "Platz der Stimme in der Reihenfolge des Releases."),
  synthetic: value("erfunden", "Kennzeichnet erfundene Testdaten. Sie sind keine echte Prüfung."),
  timeSource: value("Herkunft der Zeitangabe", "Gibt an, woher der Zeitpunkt stammt, etwa aus einem Git-Commit oder aus Testdaten."),
  gitCommit: value("Git-Commit", "Commit, mit dem die Stimme aufgenommen wurde."),
  normKey: value("Normschlüssel", "Schlüssel der zitierten Norm im Graphen."),
  recordKind: value("Art des Eintrags", "Art eines Eintrags im Prüfprotokoll."),
  recordedOn: value("eingetragen am", "Tag, an dem der Eintrag im Prüfprotokoll erfasst wurde."),
  verdict: value("Ergebnis", "Im Prüfprotokoll erfasstes Ergebnis. Es ist kein Fachstatus."),
  revokes: link("widerruft", "Verweist auf den widerrufenen Eintrag im Prüfprotokoll."),
};

export function vocabularyGraph(): RdfGraph {
  const german = (text: string) => ({ "@language": "de", "@value": text });
  const ontology = NAMESPACE.slice(0, -1);
  return jsonLdToGraph({
    "@context": {
      rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
      rdfs: "http://www.w3.org/2000/01/rdf-schema#",
      owl: "http://www.w3.org/2002/07/owl#",
      dcterms: "http://purl.org/dc/terms/",
      mtl: NAMESPACE,
    },
    "@graph": [
      {
        "@id": ontology,
        "@type": "owl:Ontology",
        "dcterms:title": german("Vokabular von Mapping the Law"),
        "dcterms:license": { "@id": "http://creativecommons.org/licenses/by/4.0/" },
        "rdfs:comment": german("Erklärt die eigenen Begriffe der Exporte. Es enthält keine Regeln für rechtliche Schlüsse. Die Adressen sind vorläufig."),
      },
      ...Object.keys(TERMS).sort().map((name) => ({
        "@id": `mtl:${name}`,
        "@type": `owl:${TERMS[name]!.type}`,
        "rdfs:label": german(TERMS[name]!.label),
        "rdfs:comment": german(TERMS[name]!.comment),
        "rdfs:isDefinedBy": { "@id": ontology },
      })),
    ],
  });
}
