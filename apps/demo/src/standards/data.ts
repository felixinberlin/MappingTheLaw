// SPDX-License-Identifier: Apache-2.0
// Structured German overview data for the #standards page: current state, open gates, evolution (S1-S14), and ecosystem links.

export type StatusKey = "published" | "tested" | "draft" | "planned";

export const STATUS_LABELS: Record<StatusKey, string> = {
  published: "Veröffentlicht & lokal getestet",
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
    title: "ELI & LegalDocML.de (@mappingthelaw/legaldocml, @mappingthelaw/eli)",
    status: "tested",
    summary:
      "Offline-Parser für amtliche RIS-XML-Dateien (LegalDocML.de 1.9 / norm/0.1). Geprüfter Einzelbeleg für § 59 SGB II (art-z59) und Offline-Abgleich einer gespeicherten SGB-II-Fassung (156 Artikel, Stand 2026-04-16): Alle 71 SGB-II-Normen aus Release 0.1.0 werden zugeordnet (31 exakt Paragraph, 27 exakt Absatz, 13 gröber, 0 mehrdeutig; 115 Normen anderer Gesetze bleiben offen).",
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
      "Läufe mit externen Werkzeugen (sssom-py, RDFLib, pySHACL, lokaler Neo4j-Import) stehen noch aus. Erst nach einem unabhängigen Gegentest gilt ein Export als extern bestätigt statt nur als lokal getestet.",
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
      "RDF/OWL (packages/rdf), SHACL (packages/shapes), SPARQL (queries/), schema.org (packages/schema-org), CPSV-AP/CCCEV, OpenAPI-Dateibeschreibung, LegalRuleML sowie das feste Release-Tag 0.1.0 und der geprüfte DCAT-AP.de-Katalogeintrag (E7).",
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
        id: "S4",
        name: "ELI & LegalDocML.de",
        status: "tested",
        today: "Einzelbeleg für § 59 SGB II (art-z59) sowie Offline-Abgleich der gespeicherten SGB-II-XML-Datei für alle 71 SGB-II-Normen in Release 0.1.0; das Release selbst bleibt noch „unresolved“.",
        nextStep: "Gespeicherte XML-Dateien für SGB I und SGB X einlesen, zeitliche Fassungszeiträume prüfen und XML-Profilprüfung (GPL-3.0-Schema) klären.",
        evolution: "Weitere Sozialgesetzbücher -> automatischer Abgleich von Fassungsunterschieden -> Änderungshinweise für betroffene Relationen.",
      },
      {
        id: "S2",
        name: "SSSOM",
        status: "tested",
        today: "Deterministischer SSSOM-1.0-TSV-Export und -Parser in packages/term-links; skos:exactMatch bleibt ohne menschliche Prüfung gesperrt.",
        nextStep: "Unabhängige Prüfung des TSV-Exports mit sssom-py (E26) und erste echte fachlich geprüfte Begriffszuordnung.",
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
        status: "tested",
        today: "Lokaler JSON-LD-Exporter in packages/open-data, der qualifizierte Aussagen samt Prüfstand ausgibt.",
        nextStep: "Offline-Test mit einem unabhängigen JSON-LD-Parser: alle 668 Relationen mit Richtung und Status ohne direkte Faktentripel.",
        evolution: "Versionierter, öffentlich erreichbarer JSON-LD-Kontext (mit eigener Domain) -> direkter Austausch mit OO-LD (P6).",
      },
      {
        id: "S6",
        name: "RDF & OWL",
        status: "planned",
        today: "Geplant in packages/rdf; noch nicht als eigenständiges Paket umgesetzt.",
        nextStep: "N-Triples- und Turtle-Writer mit kleinem mtl:-Vokabular bauen und Isomorphie-Vergleich zu JSON-LD mit RDFLib fahren.",
        evolution: "Gemeinsamer RDF-Writer (auch für PROV-O) -> Verknüpfung eigener Klassen mit ELI- und SKOS-Begriffen.",
      },
      {
        id: "S3",
        name: "schema.org",
        status: "planned",
        today: "Entwurfsplanung für Dataset, DefinedTermSet und Legislation in packages/schema-org.",
        nextStep: "Ausgabe für Suchmaschinen mit gepinnter schema.org-Version prüfen und Altdaten in verknüpften Paketen ablösen.",
        evolution: "Datensatz-Beschreibung -> strukturierte Auszeichnung je Norm- und Begriffsseite -> geprüfte FIM-Leistungen als GovernmentService.",
      },
      {
        id: "S10",
        name: "CPSV-AP & CCCEV",
        status: "planned",
        today: "Konzeptphase; wartet auf S1 (FIM-Rechte) und geprüfte Zuordnungen aus S2.",
        nextStep: "Erste geprüfte FIM-Leistung (CPSV-AP) mit einer synthetischen Nachweisanforderung (CCCEV) gegen EU-SHACL-Dateien prüfen.",
        evolution: "Reale geprüfte Nachweise je Leistung -> Anschluss an europäische OOTS-ähnliche Nachweis-Schnittstellen.",
      },
      {
        id: "S14",
        name: "LegalRuleML",
        status: "planned",
        today: "Bewusst zurückgestellt, da Regeln fachlich bestätigte Relationen, Gültigkeitsgrenzen und Ausnahmereihenfolgen verlangen.",
        nextStep: "Dokumentierte Kriterien mit synthetischem Beispiel festlegen, welche bestätigten Relationen überhaupt Regeln bilden dürfen.",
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
        status: "planned",
        today: "Regel-Checkliste liegt vor; packages/shapes wartet auf die RDF-Ausgabe aus S6.",
        nextStep: "SHACL-Shapes schreiben, mit pySHACL gegen Release 0.1.0 und gezielte Negativbeispiele testen (prüft Struktur, keine Rechtsgültigkeit).",
        evolution: "Kombination mit offiziellen EU-Shapes aus S10 -> gemeinsames Experiment mit FörderFunke (P7).",
      },
      {
        id: "S8",
        name: "SPARQL",
        status: "planned",
        today: "Geplanter Fragenkatalog im Ordner queries/, abhängig von der RDF-Basis aus S6.",
        nextStep: "Geprüfte Standardabfragen (z. B. offene Relationen zu einer Norm) auf deutsch dokumentieren und gegen eine externe Engine prüfen.",
        evolution: "Abfragen für die tägliche Prüfarbeit -> optionale Browser-Abfrageseite auf statischen RDF-Dateien.",
      },
      {
        id: "S11",
        name: "Neo4j / Cypher",
        status: "tested",
        today: "Lokaler Cypher-Exporter in packages/open-data, gegen Release 0.1.0 getestet.",
        nextStep: "Idempotenten Doppel-Import in einer lokalen Neo4j-Testinstanz fahren (262 Begriffe, 186 Normen, 668 Relationen samt Status).",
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
        status: "tested",
        today: "npm run export:prov erzeugt PROV-O-Turtle für Quellen und Stimmen; Release 0.1.0 enthält noch keine Fachstimmen.",
        nextStep: "Exporter in packages/prov kapseln und mit einem unabhängigen RDF-Parser sowie synthetischen Streitfällen testen.",
        evolution: "Durchgängige Herkunftskette auch für FIM, ELI und SSSOM -> signierte Releases (E7) -> optionale Zeitstempel (P9).",
      },
      {
        id: "S12",
        name: "DCAT-AP.de",
        status: "draft",
        today: "Ungeprüfter Entwurf eines DCAT-AP.de-3.0-Katalogs liegt getrennt vom Hauptstand vor.",
        nextStep: "Feste Download-Adresse über Release-Tag (E7) setzen und gegen den offiziellen DCAT-AP.de-Validator prüfen.",
        evolution: "Eigene „Daten“-Seite in der Demo -> Listung in GovData und data.europa.eu.",
      },
      {
        id: "S13",
        name: "OpenAPI",
        status: "planned",
        today: "Das Projekt betreibt keinen Server; Nutzer laden statische Release-Dateien direkt.",
        nextStep: "Aus den vorhandenen JSON-Schemas eine maschinenlesbare OpenAPI-Beschreibung der öffentlichen Dateipfade erzeugen.",
        evolution: "Generierte Client-Typen für Drittprogramme, sobald ein konkreter Abnehmer eine feste Schnittstellenbeschreibung braucht.",
      },
    ],
  },
];

export const ECOSYSTEM_GROUPS: EcosystemGroup[] = [
  {
    id: "eco-own",
    title: "Eigene Anwendungen & Demonstratoren",
    entries: [
      {
        name: "Jobcenter-Hilfe",
        standard: "Release-Daten & Referenz-Muster",
        role: "Liest versionierte Relationen samt Fundstelle und Fachstatus nach dem Muster von ./reference/.",
        note: "Stellt sicher, dass ungeprüfte Aussagen in der Beratungshilfe offen bleiben und keine automatischen Rechtsfolgen versprochen werden.",
      },
      {
        name: "Graph Studio",
        url: "https://github.com/felixinberlin/graph-studio",
        standard: "S5 (JSON-LD), S6 (RDF)",
        role: "Wechselseitiger Austausch von Relations-Paketen für die Fachprüfung.",
        note: "IDs, Belegdaten, zeitliche Gültigkeit und Fachstatus müssen beim Round-Trip vollständig erhalten bleiben.",
      },
    ],
  },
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
