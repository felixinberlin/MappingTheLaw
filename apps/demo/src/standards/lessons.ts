// SPDX-License-Identifier: Apache-2.0

interface Lesson {
  purpose: string;
  example: string;
  links: readonly { label: string; href: string }[];
}

export const lessons: Readonly<Record<string, Lesson>> = {
  S1: {
    purpose: "Eine Verwaltungsleistung über ihren Katalogschlüssel wiederfinden.",
    example: "Eine Leistung hat einen Namen im Portal und eine Rechtsgrundlage im Graphen. Der FIM-Schlüssel verbindet den Graphen mit dem Katalogeintrag. Den Bezug zur Rechtsgrundlage belegen wir separat.",
    links: [{ label: "Drei Leistungsbeispiele ansehen", href: "#fim" }, { label: "FIM-Dokumentation der FITKO", href: "https://docs.fitko.de/fim/docs/quer/fimportal/fim_portal_sources/" }],
  },
  S2: {
    purpose: "Festhalten, wie Begriffe aus zwei Vokabularen zusammenpassen.",
    example: "Im synthetischen Beispiel umfasst „Unterlagen einreichen“ mehr Dokumente als „Nachweise abgeben“. Deshalb ist die Zuordnung als ähnlich vorgeschlagen. Eine zweite Zuordnung zeigt, wie eine simulierte Prüfung im TSV festgehalten wird.",
    links: [{ label: "SSSOM 1.0 Spezifikation", href: "https://mapping-commons.github.io/sssom/1.0/spec-model/" }],
  },
  S3: {
    purpose: "Datensätze und Begriffe auf Webseiten maschinenlesbar beschreiben.",
    example: "Eine Datensatzseite könnte Titel, Herausgeber und Download als schema.org Dataset auszeichnen. Suchmaschinen können diese Angaben auslesen.",
    links: [{ label: "Dataset bei schema.org", href: "https://schema.org/Dataset" }],
  },
  S4: {
    purpose: "Ein Gesetz, seine Fassung und eine konkrete Textstelle identifizieren.",
    example: "ELI unterscheidet das Gesetz und die konkrete Fassung. LegalDocML.de beschreibt die Struktur im XML, in der wir etwa § 59 SGB II über seine Elementkennung finden.",
    links: [{ label: "§ 59 SGB II im Graphen ansehen", href: "./explorer/#norm=sgb2_59" }],
  },
  S5: {
    purpose: "Graphdaten als JSON mit eindeutig benannten Begriffen austauschen.",
    example: "Wenn ein anderes Programm eine Relation liest, fällt ihr Prüfstand oft aus einer einfachen Kantenliste heraus. Im JSON-LD-Export reist der Prüfstand mit der beschriebenen Aussage.",
    links: [{ label: "JSON-LD 1.1 beim W3C", href: "https://www.w3.org/TR/json-ld11/" }],
  },
  S6: {
    purpose: "Aussagen mit gemeinsamen Kennungen beschreiben und Begriffe definieren.",
    example: "RDF zerlegt den Graphen in kurze Aussagen aus drei Teilen. Jede Verbindung bleibt ein eigener Eintrag mit Richtung, Fundstelle und Fachstatus. Das OWL-Vokabular erklärt unsere Begriffe, etwa „Fachstatus“.",
    links: [{ label: "Einführung in RDF beim W3C", href: "https://www.w3.org/TR/rdf11-primer/" }, { label: "SKOS-Referenz beim W3C", href: "https://www.w3.org/TR/skos-reference/" }],
  },
  S7: {
    purpose: "Prüfen, ob Graphdaten die erwartete Struktur haben.",
    example: "Eine Regel meldet jede Verbindung ohne Fachstatus. Eine andere meldet einen Einwand ohne Fundstelle. Ob die Fundstelle den Einwand trägt, prüfen weiterhin Fachleute.",
    links: [{ label: "SHACL beim W3C", href: "https://www.w3.org/TR/shacl/" }],
  },
  S8: {
    purpose: "Gezielte Fragen an einen RDF-Graphen stellen.",
    example: "Eine mögliche Prüfabfrage lautet „Welche Relationen verweisen auf § 60 SGB I und haben einen offenen Fachstatus?“ Ihre Treffer können als Arbeitsliste dienen.",
    links: [{ label: "SPARQL 1.1 beim W3C", href: "https://www.w3.org/TR/sparql11-query/" }],
  },
  S9: {
    purpose: "Nachvollziehen, wer eine Aussage in welcher Fassung geprüft hat.",
    example: "Wähle im Beispiel eine neue Fassung. Die früheren Stimmen bleiben mit ihrem ursprünglichen Geltungsbereich und ihren Belegen nachvollziehbar. Für die aktuelle Fassung sind sie veraltet.",
    links: [{ label: "PROV-O Empfehlung des W3C", href: "https://www.w3.org/TR/prov-o/" }],
  },
  S10: {
    purpose: "Verwaltungsleistungen und ihre Nachweisanforderungen austauschen.",
    example: "In einem erfundenen Antragsverfahren könnte CPSV-AP die Leistung beschreiben. CCCEV könnte festhalten, welche Art von Dokument als Nachweis vorgesehen ist.",
    links: [{ label: "Europäische Kernvokabulare und Profile", href: "https://interoperable-europe.ec.europa.eu/collection/semic-support-centre/specifications" }],
  },
  S11: {
    purpose: "Den Graphen in Neo4j einlesen und mit Cypher untersuchen.",
    example: "Eine Abfrage kann Begriffe auflisten, die auf dieselbe Norm verweisen, und den Fachstatus jeder einzelnen Verbindung anzeigen.",
    links: [{ label: "Einführung in Cypher", href: "https://neo4j.com/docs/cypher-manual/current/introduction/" }],
  },
  S12: {
    purpose: "Einen Datensatz in öffentlichen Datenkatalogen auffindbar machen.",
    example: "Ein Katalogeintrag könnte auf den Download einer konkreten Graphversion verweisen und Lizenz und Prüfsumme mitgeben. So lässt sich die gefundene Datei dem veröffentlichten Stand zuordnen.",
    links: [{ label: "DCAT-AP.de mit Beispieldatensätzen", href: "https://www.dcat-ap.de/" }],
  },
  S13: {
    purpose: "Dateipfade und Datenformate für andere Programme dokumentieren.",
    example: "Die OpenAPI-Datei zeigt die Adressen für Graph und Datensatzbeschreibung und benennt die Felder in beiden Antworten.",
    links: [{ label: "OpenAPI-Spezifikation", href: "https://spec.openapis.org/oas/latest.html" }],
  },
  S15: {
    purpose: "RUML beschreibt Regeln als verknüpfte Knoten und kann jeden Schritt mit einer Textstelle verbinden. Im Explorer nutzen wir diese Verweise, um vom Graphen in die Gliederung einer bestimmten Gesetzesfassung zu wechseln.",
    example: "Öffne § 7 SGB II und wähle „RUML-Pfade einblenden“. Neben den Graphverbindungen erscheint der Pfad vom SGB II über Kapitel 2 „Anspruchsvoraussetzungen“ zu § 7 „Leistungsberechtigte“. Ein Klick auf das Kapitel öffnet seinen Anfang im mitgelieferten Gesetzestext. So kannst du auch offline die benachbarten Vorschriften lesen.",
    links: [{ label: "§ 7 SGB II im Explorer öffnen", href: "./explorer/#norm=sgb2_7" }],
  },
  S14: {
    purpose: "Regeln mit Bedingungen, Ausnahmen und Geltungsbereich ausdrücken.",
    example: "In einem erfundenen Verfahren gilt eine Nachweisanforderung bis zu einem Stichtag. Eine Ausnahme greift, wenn der Nachweis bereits vorliegt. Eine Regelbeschreibung hält fest, wann welche Bedingung Vorrang hat.",
    links: [{ label: "LegalRuleML-Spezifikation bei OASIS", href: "https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/os/legalruleml-core-spec-v1.0-os.html" }],
  },
};
