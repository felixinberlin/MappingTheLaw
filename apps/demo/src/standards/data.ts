// SPDX-License-Identifier: Apache-2.0
// Structured German overview data for the #standards page: current state, open gates, evolution (S1-S15), and ecosystem links.

export type StatusKey = "published" | "verified-example" | "verified-pilot" | "verified-build" | "tested" | "draft" | "planned";

export const STATUS_LABELS: Record<StatusKey, string> = {
  published: "Beispiele veröffentlicht",
  "verified-example": "Beispiel unabhängig geprüft",
  "verified-pilot": "Offline-Pilot geprüft",
  "verified-build": "Unabhängig geprüft",
  tested: "Lokal getestet",
  draft: "Entwurf",
  planned: "Geplant",
};

export interface PresentCapability {
  id: string;
  title: string;
  status: StatusKey;
  summary: string;
  link?: { href: string; label: string };
}

export interface OpenGate {
  title: string;
  detail: string;
}

export interface StandardItem {
  id: string;
  name: string;
  status: StatusKey;
  today: string;
  nextStep: string;
  evolution: string;
}

export interface StandardLayer {
  id: string;
  title: string;
  question: string;
  items: StandardItem[];
}

export interface EcosystemEntry {
  name: string;
  url?: string;
  standard: string;
  role: string;
  note: string;
}

export interface EcosystemGroup {
  id: string;
  title: string;
  entries: EcosystemEntry[];
}

export const WHAT_WE_HAVE: PresentCapability[] = [
  {
    id: "cap-fim",
    title: "FIM / XDatenfelder (@mappingthelaw/fim)",
    status: "published",
    summary:
      "Drei öffentlich gezeigte Leistungsbeispiele mit Link zur Rechtsgrundlage, lokales CLI (npm run fim) mit XRepository-Codelisten-Abgleich (15.074 Einträge) und Feldvorschlägen. Ein lokaler Auszug ordnet 83 Leistungen 73 von 186 Normen zu (52 mit Status „gold“); eine breitere Veröffentlichung wartet auf geklärte Nutzungsrechte.",
    link: { href: "#fim", label: "FIM-Beispiele ansehen" },
  },
  {
    id: "cap-eli",
    title: "ELI, LegalDocML.de & NeuRIS (@mappingthelaw/legaldocml, @mappingthelaw/eli, @mappingthelaw/neuris)",
    status: "tested",
    summary:
      "Offline-Parser und Fassungsvergleich für amtliche RIS-XML-Dateien (LegalDocML.de 1.9 / norm/0.1, inklusive amtliche-abkuerzung und Art.-Nummern), gesetzesübergreifender Korpus-Resolver (--xml-dir) und reine Offline-NeuRIS-Helfer. Geprüfter Einzelbeleg für § 59 SGB II (art-z59) und Offline-Abgleich der gespeicherten SGB-II-Fassung (156 Artikel, Stand 2026-04-16) für alle 71 SGB-II-Normen aus Release 0.1.0; weitere Gesetze und Fassungsunterschiede sind offline mit Testdateien geprüft.",
    link: { href: "./explorer/#norm=sgb2_59", label: "§ 59 SGB II im Graphen öffnen" },
  },
  {
    id: "cap-sssom",
    title: "Begriffszuordnungen / SSSOM (@mappingthelaw/term-links)",
    status: "tested",
    summary:
      "Deterministischer SSSOM-1.0-TSV-Export und -Parser mit Zuordnungstyp (z. B. skos:closeMatch; skos:exactMatch nur nach menschlicher Prüfung), Begründung, Vokabularfassungen und Prüfstand.",
  },
  {
    id: "cap-exports",
    title: "Herkunft, offene Exporte & Referenzanwendung (PROV-O, open-data, ./reference/)",
    status: "tested",
    summary:
      "PROV-O-Turtle-Export für Quellen und Stimmen (npm run export:prov), offene Exporte (CSV, JSON-LD, Cypher in packages/open-data, lokal gegen Release 0.1.0 getestet) sowie die statische Referenzanwendung, die bei offenem Fachstatus bewusst keine Anspruchsantwort gibt.",
    link: { href: "./reference/", label: "Referenzanwendung öffnen" },
  },
];

export const WHAT_IS_MISSING: OpenGate[] = [
  {
    title: "Unabhängige Prüfung durch fremde Werkzeuge (E26)",
    detail:
      "sssom-py und RDFLib lesen die Downloads des synthetischen Beispiels. pySHACL prüft den Aufbau von Release, Beispielstimmen sowie die offiziellen EU-Regeln für CPSV-AP und CCCEV. Neo4j 5.26.34 prüft den Doppel-Import von Release 0.1.0 lokal.",
  },
  {
    title: "Rechte, Zugang & weitere Gesetze (E25 & RIS)",
    detail:
      "Für mehr als die drei FIM-Beispiele braucht es eine Klärung mit der FITKO; für Auszüge aus der XRepository-Codeliste eine Erlaubnis der Herausgeberstelle. Für SGB I und SGB X fehlen noch gespeicherte XML-Dateien, die Prüfung der Fassungszeiträume (welcher Stand an einem Stichtag galt) sowie die Klärung der XML-Profilprüfung (RIS-Erweiterung unter GPL-3.0).",
  },
  {
    title: "Echte Fachstimmen statt Modellentwürfe",
    detail:
      "In Release 0.1.0 hat noch keine Juristin und kein Jurist abgestimmt. Solange bleiben Relationen fachlich offen, skos:exactMatch-Zuordnungen gesperrt und Regelableitungen (LegalRuleML, echte CCCEV-Kriterien) ausgeschlossen.",
  },
  {
    title: "Ausstehende Formate & Veröffentlichung",
    detail:
      "LegalRuleML sowie das feste Release-Tag 0.1.0 und der geprüfte DCAT-AP.de-Katalogeintrag (E7).",
  },
];

export const STANDARD_LAYERS: StandardLayer[] = [
  {
    id: "layer-identity",
    title: "Schicht 1 — Identität",
    question: "Reden wir über dasselbe Gesetz, dieselbe Leistung oder dasselbe Feld?",
    items: [
      {
        id: "S1",
        name: "FIM / XDatenfelder",
        status: "published",
        today: "Drei gold-Beispiele öffentlich im Graphen und unter #fim; CLI mit XRepository-Abgleich und Feldvorschlägen in packages/fim.",
        nextStep: "Nutzungsrechte mit FITKO und GK_FIM klären (E25), dann freigegebene Schemata und Felder für eine erste Leistung prüfen.",
        evolution: "Leistungen (XZuFi) -> geprüfte Felder (XDatenfelder) -> Abläufe (XProzess) -> Hinweise bei geänderten Katalogständen.",
      },
      {
        id: "S15",
        name: "RUML 1.0 – Gesetzespfade",
        status: "tested",
        today: "Der Explorer verknüpft die 114 SGB-II-Normeinträge aus Release 0.2.0 mit den zugehörigen Paragrafen der RUML-Fassung vom 1. Juli 2026. Das Datum dieser Fassung und das Prüfdatum der Graphquelle sind getrennt sichtbar.",
        nextStep: "Bei einer weiteren Fassung prüfen, welche Textstellen und Gliederungspfade sich geändert haben.",
        evolution: "Weitere Gesetzbücher lassen sich anbinden, sobald ihre Pfade und Textverweise geprüft sind.",
      },
      {
        id: "S4",
        name: "ELI & LegalDocML.de",
        status: "verified-pilot",
        today: "Einzelbeleg für § 59 SGB II (art-z59), Offline-Abgleich der gespeicherten SGB-II-XML-Datei für alle 71 SGB-II-Normen, gesetzesübergreifende Korpus-Auflösung, Fassungsvergleich (diffLegalDocMlVersions) und reine Offline-NeuRIS-Parser in @mappingthelaw/neuris; das Release 0.1.0 bleibt noch „unresolved“.",
        nextStep: "Gespeicherte XML-Dateien für SGB I, SGB III und SGB X einlesen, zeitliche Fassungszeiträume prüfen, die Schreibweise einer ELI für einzelne Vorschriften festlegen sowie die XML-Profilprüfung (GPL-3.0-Schema) klären.",
        evolution: "Weitere Sozialgesetzbücher -> automatischer Abgleich von Fassungsunterschieden -> Änderungshinweise für betroffene Relationen.",
      },
      {
        id: "S2",
        name: "SSSOM",
        status: "verified-example",
        today: "Deterministischer SSSOM-1.0-TSV-Export und -Parser in packages/term-links; skos:exactMatch bleibt ohne menschliche Prüfung gesperrt.",
        nextStep: "Das synthetische Beispiel ist mit sssom-py geprüft. Als Nächstes folgt eine echte fachlich geprüfte Begriffszuordnung.",
        evolution: "Prüfschlange für Zuordnungen -> Import fremder Mappings als Vorschläge -> Warnung bei Versionswechsel verknüpfter Vokabulare.",
      },
    ],
  },
  {
    id: "layer-meaning",
    title: "Schicht 2 — Bedeutung",
    question: "Kann ein anderes Programm unsere Aussagen lesen, ohne den Prüfstand zu verlieren?",
    items: [
      {
        id: "S5",
        name: "JSON-LD",
        status: "verified-build",
        today: "Der JSON-LD-Exporter gibt qualifizierte Aussagen samt Prüfstand aus. RDFLib hat alle 668 Verbindungen von Release 0.1.0 geprüft.",
        nextStep: "Den Import in ein weiteres Graphwerkzeug erproben.",
        evolution: "Versionierter, öffentlich erreichbarer JSON-LD-Kontext (mit eigener Domain) -> direkter Austausch mit OO-LD (P6).",
      },
      {
        id: "S6",
        name: "RDF & OWL",
        status: "verified-build",
        today: "Turtle und N-Triples entstehen aus dem JSON-LD-Export. RDFLib findet in allen drei Formaten denselben Graphen. Das Vokabular erklärt alle eigenen Begriffe in den Exporten und enthält keine Regeln für rechtliche Schlüsse. Für eigene Begriffe gibt es einen SKOS-Export, der die Bezeichnungen prüft.",
        nextStep: "Mit SHACL den Aufbau der RDF-Ausgabe prüfen.",
        evolution: "Gemeinsamer RDF-Writer (auch für PROV-O) -> Verknüpfung eigener Klassen mit ELI- und SKOS-Begriffen.",
      },
      {
        id: "S3",
        name: "schema.org",
        status: "verified-build",
        today: "Der lokale Export beschreibt die Veröffentlichung als Dataset und ihre Begriffe als DefinedTermSet. Geprüfte Normverweise können als Legislation erscheinen.",
        nextStep: "Prüfen, ob eine Suchmaschine die Angaben der Datenseite liest.",
        evolution: "Datensatz-Beschreibung -> strukturierte Auszeichnung je Norm- und Begriffsseite -> geprüfte FIM-Leistungen als GovernmentService.",
      },
      {
        id: "S10",
        name: "CPSV-AP & CCCEV",
        status: "verified-example",
        today: "Die reinen Pakete @mappingthelaw/cpsv und @mappingthelaw/cccev erzeugen CPSV-AP-3.1.0- und CCCEV-2.1.0-RDF. Fehlende Pflichtangaben werden gemeldet und nie ergänzt; pySHACL 0.40.2 prüft synthetische Beispiele gegen die festgehaltenen offiziellen EU-SHACL-Regeln.",
        nextStep: "Reale FIM-Leistungen mit belegter zuständiger Stelle und fachlich geprüften Nachweisanforderungen verknüpfen (abhängig von E25 und S2).",
        evolution: "Reale geprüfte Nachweise je Leistung -> Anschluss an europäische OOTS-ähnliche Nachweis-Schnittstellen.",
      },
      {
        id: "S14",
        name: "LegalRuleML",
        status: "planned",
        today: "Kriterien und Abbruchgründe (Bestätigung, Geltungszeit, Ermessen, Overrides) sind mit einem synthetischen OASIS-LegalRuleML-1.0-Beispiel dokumentiert. Ein Code-Paket folgt erst mit fachlich bestätigten Relationen.",
        nextStep: "Sobald Relationen fachlich bestätigt und juristisch für eine Regelform freigegeben sind, das Exportpaket gegen das offizielle OASIS-XSD umsetzen.",
        evolution: "Kleine fachlich geprüfte Regel-Teilmenge -> XML-Schema-Prüfung -> Vergleich mit offenen Regel-Engines (z. B. FörderFunke).",
      },
    ],
  },
  {
    id: "layer-checks",
    title: "Schicht 3 — Prüfung & Abfragen",
    question: "Sind die Daten vollständig, und welche Fragen lassen sich darauf stellen?",
    items: [
      {
        id: "S7",
        name: "SHACL",
        status: "verified-build",
        today: "37 Regeln prüfen den Aufbau von Release und Stimmen. pySHACL nimmt Release 0.1.0 an und lehnt eine leere Datei ab. 73 absichtliche Fehler werden gefunden, mindestens einer je Regel. Die Regeln prüfen die Form und nicht, ob eine Aussage rechtlich stimmt.",
        nextStep: "Die Regeln mit einem zweiten SHACL-Werkzeug ausführen.",
        evolution: "Kombination mit offiziellen EU-Shapes aus S10 -> gemeinsames Experiment mit FörderFunke (P7).",
      },
      {
        id: "S8",
        name: "SPARQL",
        status: "verified-build",
        today: "Fünf SPARQL-1.1-Abfragen im Ordner queries/ laufen lokal mit RDFLib 7.6.0 identisch über Turtle und JSON-LD von Release 0.1.0. Jede Abfrage liest beschriebene Aussagen und gibt den Fachstatus mit aus.",
        nextStep: "Dieselben Abfragen bei Bedarf mit einer zweiten unabhängigen SPARQL-Engine prüfen (E26) und weitere Prüflisten ergänzen.",
        evolution: "Weitere Abfragen für die tägliche Prüfarbeit -> optionale Browser-Abfrageseite auf statischen RDF-Dateien.",
      },
      {
        id: "S11",
        name: "Neo4j / Cypher",
        status: "verified-build",
        today: "Der Cypher-Exporter in packages/open-data besteht den idempotenten Doppel-Import in einem lokalen Neo4j-5.26.34-Container (262 Begriffe, 186 Normen, 668 Relationen samt Fachstatus und Unique-Constraints).",
        nextStep: "Dokumentierte Beispiel-Abfragen für Pfadanalysen ergänzen und bei weiteren Releases erneut importieren.",
        evolution: "Dokumentierte Beispiel-Queries für Pfadanalysen -> optionale Zusatzdatei für geprüfte FIM-Leistungsknoten.",
      },
    ],
  },
  {
    id: "layer-trust",
    title: "Schicht 4 — Herkunft & Zugang",
    question: "Woher stammen die Daten, wie werden sie gefunden und abgerufen?",
    items: [
      {
        id: "S9",
        name: "PROV-O & Versionierung",
        status: "verified-example",
        today: "Das reine Paket @mappingthelaw/prov und npm run export:prov erzeugen PROV-O-Turtle bytegenau für Quellen und Stimmen; Release 0.1.0 enthält noch keine Fachstimmen (0 Tripel).",
        nextStep: "RDFLib 7.6.0 prüft das synthetische Streitfall- und Veraltungsbeispiel samt Gegenproben. Als Nächstes Herkunft für FIM, ELI und Zuordnungen ergänzen.",
        evolution: "Durchgängige Herkunftskette auch für FIM, ELI und SSSOM -> signierte Releases (E7) -> optionale Zeitstempel (P9).",
      },
      {
        id: "S12",
        name: "DCAT-AP.de",
        status: "tested",
        today: "dcatCatalog in packages/open-data erzeugt DCAT-AP.de-3.0-Metadaten samt echten Dateigrößen und SHA-256-Prüfsummen von Release 0.1.0 (ohne dcatde:contributorID). pySHACL 0.40.2 prüft die Basisregeln von DCAT-AP 3.0.0 offline.",
        nextStep: "Feste Download-Adresse über Release-Tag (E7) setzen und Freigabe für den externen DCAT-AP.de-Validator einholen.",
        evolution: "Eigene „Daten“-Seite in der Demo -> Listung in GovData und data.europa.eu.",
      },
      {
        id: "S13",
        name: "OpenAPI",
        status: "verified-build",
        today: "Die OpenAPI-Beschreibung definiert zwei GET-Adressen für die statischen JSON-LD-Downloads des Releases.",
        nextStep: "Die Beschreibung mit einem weiteren Programm zum Abrufen erproben.",
        evolution: "Generierte Client-Typen für Drittprogramme, sobald ein konkreter Abnehmer eine feste Schnittstellenbeschreibung braucht.",
      },
    ],
  },
];

export const ECOSYSTEM_GROUPS: EcosystemGroup[] = [
  {
    id: "eco-official",
    title: "Amtliche Portale & Rechtsdatenbanken",
    entries: [
      {
        name: "RIS / NeuRIS (ris-search, P3)",
        url: "https://github.com/digitalservicebund/ris-search",
        standard: "S4 (ELI & LegalDocML.de)",
        role: "Offizielle Bundesgesetze, Verkündungen und ELI-Fassungskennungen über amtliche XML-Dokumente.",
        note: "Basis für Fassungsvergleiche und Änderungswarnungen. GPL-3.0: nur Datenaustausch, keine Code-Übernahme.",
      },
      {
        name: "FIM-Portal, XRepository, fim-portal-cli (P1) & d-stack-kg (P2)",
        url: "https://github.com/maschinenlesbar-org/fim-portal-cli",
        standard: "S1 (FIM), S10 (CPSV-AP)",
        role: "Verbindung zu amtlichen Leistungsschlüsseln, Rechtsgrundlagen und XDatenfelder-Schemata.",
        note: "Abgleich belegter und vermuteter Links unter Wahrung der Portal-Rechte und ohne AGPL-3.0-Code-Übernahme.",
      },
      {
        name: "Open Legal Data (OLDP, P4)",
        url: "https://github.com/openlegaldata/oldp",
        standard: "S4 (Normen), S9 (Herkunft)",
        role: "Norm-Verweise, Rechtsprechungs-Metadaten und Vergleich der Zitat-Erkennung auf synthetischen Texten.",
        note: "Code unter MIT-Lizenz; die Datenlizenzen der abgerufenen Inhalte werden vor einer Übernahme getrennt geprüft.",
      },
      {
        name: "Law in Progress (P5) & OffeneGesetze",
        url: "https://gitlab.com/nototast/lawinprogress",
        standard: "S4 (Fassungen)",
        role: "Änderungshistorien und Bundesgesetzblatt-Stände auf betroffene Relationen im Graphen abbilden.",
        note: "Zeigt frühzeitig, welche Relationen nach einer Gesetzesänderung neu in die fachliche Prüfschlange müssen.",
      },
      {
        name: "GovData & data.europa.eu (mloda-plugin-govdata, P11)",
        url: "https://github.com/mloda-ai/mloda-plugin-govdata",
        standard: "S12 (DCAT-AP.de)",
        role: "Auffindbarkeit veröffentlichter Releases in öffentlichen Open-Data-Katalogen.",
        note: "Setzt ein festes Release-Tag (E7) und einen extern geprüften Katalogeintrag voraus.",
      },
    ],
  },
  {
    id: "eco-open",
    title: "Offene Regel-, Wissens- & Nachweisprojekte",
    entries: [
      {
        name: "FörderFunke (P7)",
        url: "https://github.com/Citizen-Knowledge-Graph/matching-engine",
        standard: "S7 (SHACL), S8 (SPARQL), S14 (Regeln)",
        role: "Verbindung von SHACL-geprüften Graph-Relationen mit einem offenen Matching-Verfahren.",
        note: "Wichtige Vorgabe: Fehlende Angaben führen zu einem eigenen offenen Ergebnis, nicht zu einer Ablehnung.",
      },
      {
        name: "OO-LD (P6)",
        url: "https://github.com/OO-LD/oold-schema",
        standard: "S5 (JSON-LD), S6 (RDF)",
        role: "Round-Trip-Austausch einzelner Relationen und Schemata über objektorientiertes JSON-LD.",
        note: "Erster konkreter Austausch-Kandidat, sobald RDF- und JSON-LD-Export unabhängig geprüft sind.",
      },
      {
        name: "OpenFisca & GETTSIM",
        standard: "S4 (Normen), S14 (Regeln)",
        role: "Verknüpfung ausführbarer Sozialleistungs-Rechenmodelle mit ihren Rechtsgrundlagen und Begriffen im Graphen.",
        note: "Die Rechenlogik bleibt in den Fachmodellen; der Graph hält fest, auf welche Normfassung sie sich stützen.",
      },
      {
        name: "OpenAlephSearch (P8) & Zeitwerk / Archive Transparency (P9)",
        url: "https://github.com/noop-ptf/OpenAlephSearch",
        standard: "S9 (PROV-O & Nachweis)",
        role: "Klare Trennung von Originalquelle und Auslegung sowie optionale kryptografische Zeitstempel für Releases.",
        note: "Ein Zeitstempel belegt den Stand einer Datei zu einem Zeitpunkt, ersetzt aber keine fachliche Prüfung.",
      },
    ],
  },
];
