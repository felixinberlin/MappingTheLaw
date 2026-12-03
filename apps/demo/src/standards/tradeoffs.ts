// SPDX-License-Identifier: Apache-2.0
interface Comparison {
  without: string;
  with: string;
  consumers: string;
}

export const tradeoffs: Readonly<Record<string, Comparison>> = {
  S1: {
    without: "Der Graph verweist über Namen und Fundstellen auf Leistungen. Abweichende Namen werden von Hand abgeglichen.",
    with: "Ein FIM-Schlüssel verbindet denselben Leistungseintrag über Kataloge hinweg. Der Bezug zur Norm braucht weiterhin einen Beleg.",
    consumers: "Ein Beratungsportal könnte von einem Thema zu einer Verwaltungsleistung führen. Ein von Hand gepflegter Verweis erfüllt denselben Zweck für einzelne Leistungen.",
  },
  S2: {
    without: "Die Bedeutung einer Zuordnung steht in den jeweiligen Tabellen und muss beim Austausch erneut erklärt werden.",
    with: "SSSOM trägt Zuordnungstyp, Vokabularfassungen, Begründung und Prüfstand in einer austauschbaren Datei mit.",
    consumers: "Ein Formularwerkzeug kann eigene Schlüssel verwenden. Eine SSSOM-Tabelle hilft, geprüfte Feldzuordnungen zwischen Formularfassungen zu vergleichen.",
  },
  S3: {
    without: "Menschen können Titel und Downloads lesen. Suchmaschinen müssen ihre Bedeutung aus der Seite ableiten.",
    with: "Eine Dataset-Beschreibung benennt Fassung, Lizenz und Download ausdrücklich. Ein DefinedTermSet beschreibt die Begriffe.",
    consumers: "Ein Datenportal kann Metadaten für eine veröffentlichte Graphfassung aus dem gleichen Export erzeugen.",
  },
  S4: {
    without: "Eine Fundstelle und ein Link führen zur Norm. Welche Fassung oder welcher Absatz gemeint war, muss gegebenenfalls rekonstruiert werden.",
    with: "ELI benennt Werk und Fassung. LegalDocML.de macht konkrete Absätze und andere Elemente im XML auffindbar.",
    consumers: "Wer ein Normenregister pflegt, kann es gegen gespeichertes XML abgleichen. Eine Anwendung kann anschließend auf die aufgelöste Fundstelle verlinken.",
  },
  S5: {
    without: "Die Release-JSON-Dateien bleiben lesbar. Jedes Werkzeug braucht eigene Regeln für Kennungen und Beziehungen.",
    with: "Ein lokaler Kontext übersetzt die JSON-Schlüssel in RDF-Kennungen. Die exportierte Relation trägt Richtung, Belege und Fachstatus.",
    consumers: "Eine Anwendung kann die Release-Dateien direkt lesen oder dieselbe Fassung als JSON-LD in einem RDF-Werkzeug auswerten.",
  },
  S6: {
    without: "Das Datenmodell steckt in unseren JSON-Schemas und im Code. Andere Graphwerkzeuge brauchen einen Adapter.",
    with: "RDF liefert ein gemeinsames Graphmodell. OWL kann die Begriffe und Eigenschaften des Vokabulars ausdrücken.",
    consumers: "Eine Anwendung kann ihre eigenen Tabellen behalten und eine RDF-Ausgabe für den Austausch mit anderen Werkzeugen ergänzen.",
  },
  S7: {
    without: "Unsere eigenen Prüfungen melden fehlende Felder und ungültige Werte im Release.",
    with: "Veröffentlichte SHACL-Regeln lassen sich von anderen direkt auf die RDF-Ausgabe anwenden.",
    consumers: "Eine Redaktion kann RDF vor dem Austausch mit denselben Regeln prüfen wie der Empfänger. Anwendungstests decken weiterhin die Bedienung ab.",
  },
  S8: {
    without: "Für eine Frage wie offene Relationen pro Norm schreiben wir eine eigene Suche oder ein Skript.",
    with: "Eine SPARQL-Abfrage lässt sich speichern und gegen denselben RDF-Graphen in mehreren Werkzeugen ausführen.",
    consumers: "Eine Redaktion kann mit einer gespeicherten Abfrage ihre Prüfliste aus verschiedenen RDF-Werkzeugen erzeugen.",
  },
  S9: {
    without: "Stimmen und Belege lassen sich aus den Release-Dateien und der Git-Historie nachvollziehen.",
    with: "PROV-O verbindet Prüfer, Stimme, Fassung und Beleg in einer Datei, die andere Werkzeuge lesen können.",
    consumers: "Eine Anwendung könnte den Ursprung eines Prüfhinweises anzeigen, sobald die Provenienz für den ausgewählten Release verfügbar ist.",
  },
  S10: {
    without: "Jedes Portal pflegt seine Bezeichnungen für Leistungen und geforderte Nachweise.",
    with: "CPSV-AP beschreibt die Leistung. CCCEV benennt Anforderungen und mögliche Nachweise in einem gemeinsamen Modell.",
    consumers: "Ein Beratungsportal könnte geprüfte Beschreibungen von Leistungen und Nachweisen mit anderen Portalen austauschen.",
  },
  S11: {
    without: "Die Anwendung nutzt ihre eigenen Graphansichten und Traversierungen.",
    with: "Cypher-Dateien bringen den Release in Neo4j, wo sich zusätzliche Pfad- und Teilgraphabfragen ausführen lassen.",
    consumers: "Wer Pfade in einem Release untersuchen will, kann die Graphansicht nutzen oder den Export in Neo4j importieren.",
  },
  S12: {
    without: "Menschen finden den Release über die Website, GitHub oder einen weitergegebenen Link.",
    with: "DCAT-AP.de beschreibt Download, Lizenz und Fassung so, dass öffentliche Datenkataloge den Release aufnehmen können.",
    consumers: "Eine Website kann direkt auf einen Release verlinken. Ein Katalogeintrag macht ihn zusätzlich über GovData auffindbar.",
  },
  S13: {
    without: "Ein Verbraucher liest die Dateiliste und JSON-Schemas und hält seine Abruflogik selbst aktuell.",
    with: "OpenAPI kann Pfade und Formate in einer maschinenlesbaren Beschreibung zusammenführen.",
    consumers: "Wer gelegentlich eine Datei braucht, kann sie direkt laden. Eine maschinenlesbare Schnittstellenbeschreibung hilft bei regelmäßigen automatisierten Abrufen.",
  },
  S15: {
    without: "Eine Graphverbindung führt zu § 7 SGB II. Wer wissen will, in welchem Kapitel er steht, muss die passende Gesetzesfassung heraussuchen.",
    with: "Der ausgewählte Paragraf bleibt im Graphen sichtbar. Die gestrichelte Linie ergänzt seinen Platz im Gesetz. Dieser Pfad zeigt die Gliederung des Textes. Ob jemand die Voraussetzungen des § 7 erfüllt, erfordert eine eigene Prüfung.",
    consumers: "Andere Anwendungen können dieselben Pfade und Textverweise über das Paket @mappingthelaw/ruml auslesen.",
  },
  S14: {
    without: "Der Graph hält Aussagen, Quellen und Prüfstände fest. Ausführbare Regeln bleiben in der Fachsoftware.",
    with: "LegalRuleML kann geprüfte formale Regeln mit Bedingungen, Ausnahmen und zeitlichem Geltungsbereich austauschbar machen.",
    consumers: "Eine Fachanwendung könnte bestätigte Regeln austauschen, wenn deren Geltungsbereich und Ausnahmen ausdrücklich geprüft sind.",
  },
};
