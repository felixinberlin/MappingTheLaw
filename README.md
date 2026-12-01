# Mapping the Law

**Don't just map the law. Make the map trustworthy.**

Mapping the Law ist eine offene Infrastruktur für Rechtswissen: ein Wissensgraph, der Normen, Bescheide, Formulare und Verfahrensschritte des deutschen Sozialrechts verbindet. Jede Verbindung trägt ihre Fundstelle und ihren Geltungszeitraum. Fachleute aus Sozialberatung und Sozialrecht können jede Verbindung prüfen, bestreiten oder korrigieren. Geprüfte Fassungen erscheinen als versionierte, maschinenlesbare Releases, die jede Anwendung nachnutzen kann.

*English:* Mapping the Law is open infrastructure for German social law. It is a knowledge graph in which every relation carries its source and period of validity. Experts review relations in public, and versioned releases can be reused by any application.

> **Status (29.11.2026):** Der Kern, der Schemaentwurf und [Release 0.1.0](data/releases/0.1.0/) mit dem ganzen Graphen sind da. Die **[Demo](https://felixinberlin.github.io/MappingTheLaw/)** zeigt das Prüfpaket „Mitwirkung“ (§§ 60–67 SGB I) und auf Wunsch den ganzen Graphen. Der **[Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/)** zeigt den ganzen Graphen als interaktive Karte. Beide verweisen aufeinander. Das Formular für Einschätzungen lässt sich ausprobieren; echte Stimmen nimmt das Projekt noch nicht an. Was als Nächstes kommt: [Stand und nächste Schritte](docs/roadmap.md#stand-und-nächste-schritte-29112026).
>
> Den Graphen haben bisher Sprachmodelle erarbeitet; Fachleute haben ihn noch nicht geprüft.

## Daten

Release [0.1.0](data/releases/0.1.0/) enthält den gesamten aktuellen Graphen im offenen Austauschformat (262 Begriffe, 186 Normen, 668 Verbindungen, CC BY 4.0). Er ist das Ergebnis von Modellrunden und der Sichtung durch das Projekt; Fachleute haben ihn noch nicht geprüft. Details: [data/README.md](data/README.md).

## So wächst der Graph

Das Prüfpaket „Mitwirkung“ (§§ 60–67 SGB I) als Diagramm, erzeugt aus den Daten: Jede Linie ist genau eine Verbindung aus dem Graphen. Er wächst vom am stärksten verbundenen Begriff aus, eine Verbindung pro Schritt. Alle Bewertungen stammen bisher aus Modellrunden und der Sichtung durch das Projekt, nicht von Fachleuten.

| Schritt 0 | Schritt 6 |
| --- | --- |
| ![Schritt 0: ein einzelner Begriff vor der Zeile der Paragraphen](docs/images/growth-00.svg) | ![Schritt 6: erste Verbindungen um „Mitwirkungspflichten“](docs/images/growth-06.svg) |
| **Schritt 18** | **Schritt 43: alle Verbindungen** |
| ![Schritt 18: der Graph erreicht §§ 65 und 66](docs/images/growth-18.svg) | ![Schritt 43: das ganze Prüfpaket](docs/images/growth-43.svg) |

In der [Demo](https://felixinberlin.github.io/MappingTheLaw/#diagramm) lässt sich der Aufbau abspielen.

## Warum

Digitale Hilfen rund ums Jobcenter stützen sich auf Rechtswissen, das niemand von außen prüfen kann. Wenn eine App eine Frist oder Pflicht nennt, bleibt meist offen, worauf sie beruht und ob jemand mit Fachkenntnis sie geprüft hat. Jedes Projekt erschließt dasselbe Wissen neu, Fehler bleiben unsichtbar. Mapping the Law macht diese Grundlage offen, belegt und gemeinsam prüfbar.

Mehr dazu: [Vision](docs/vision.md) und [Roadmap](docs/roadmap.md).

## Grundsätze

- **Belege statt Behauptungen.** Jede Verbindung nennt ihre Fundstelle und den Quellenstand. Wer widerspricht, belegt den Einwand.
- **Modelle sind keine Fachleute.** Bewertungen durch Sprachmodelle stehen sichtbar neben der fachlichen Prüfung und zählen nie als solche.
- **Unsicherheit bleibt sichtbar.** Strittige Auslegungen, Ausnahmen und veraltete Prüfungen werden gezeigt, nicht überstimmt.
- **Offene Standards.** Normverweise sollen auf ELI-Kennungen und Akoma Ntoso abgebildet werden, die Daten auf dokumentierte JSON-Schemas.
- **Ohne proprietäre Dienste.** Der Kern läuft lokal und deterministisch, ohne Cloud-Konto und ohne KI. KI-Unterstützung bleibt optional und austauschbar.
- **Keine echten Falldaten.** Beispiele und Tests sind synthetisch.
- **Gleicher Zugang.** Jede Anwendung kann die Releases nutzen, auch kommerzielle.

## Aufbau

| Teil | Inhalt |
| --- | --- |
| `packages/core` | Graphmodell, Prüfprotokoll (Trust Ledger), Zitationsparser, Stichtagsabfrage, Statusregeln der Fachabstimmung (vorhanden, Parameter noch offen) |
| `schemas/` | Offenes Austauschformat (JSON Schema) |
| `data/` | Versionierte Graph-Releases, nach Rechteprüfung, und drei Beispiele für Verknüpfungen mit FIM |
| `packages/fim`, `packages/fim-examples` | Verbindung zu FIM, dem Katalog der Verwaltungsleistungen, über gemeinsame Paragraphen ([Anleitung](docs/integrations/fim.md)) |
| `packages/term-links`, `legaldocml`, `eli`, `neuris` | [SSSOM-1.0-Begriffszuordnungen](docs/integrations/zuordnungen-sssom.md), Offline-Parser und Fassungsvergleich für LegalDocML.de / [ELI](docs/integrations/eli-legaldocml.md) sowie reine NeuRIS-Helfer |
| `packages/open-data`, `packages/schema-org` | Release als CSV, [JSON-LD](docs/integrations/json-ld.md), [Neo4j/Cypher](docs/integrations/cypher.md), [DCAT-AP.de](docs/integrations/dcat-ap-de.md) und [schema.org-Beschreibung](docs/integrations/schema-org.md); Downloads beschreibt [OpenAPI](docs/integrations/openapi.md) |
| `packages/prov`, `cpsv`, `cccev` | [PROV-O](docs/integrations/prov-o.md) für Stimmenherkunft sowie [CPSV-AP 3.1.0 und CCCEV 2.1.0](docs/integrations/cpsv-cccev.md) (synthetisch und SHACL-geprüft) |
| `packages/rdf`, `packages/release-rdf` | RDF schreiben, und derselbe Graph als Turtle und N-Triples mit kleinem Vokabular ([Überblick](docs/integrations/rdf-owl.md)) |
| `queries/`, `fixtures/synthetic-walkthrough/` | Fünf geprüfte [SPARQL-1.1-Abfragen](docs/integrations/sparql.md) sowie synthetischer Gesamtdurchlauf (`npm run walkthrough`, im Demo-Menü unter `#standards/durchlauf`) |
| `packages/skos` | Eigene Begriffe als SKOS ausgeben, mit dem [Pfannkuchen-Streit](docs/integrations/skos.md) zum Ausprobieren |
| `packages/graph-*`, `packages/fullscreen` | Graph-Ansicht aus kleinen Paketen, unter Apache-2.0 freigegeben: Modell, Anordnung, Zeichenfläche, Bedienung ([Überblick](packages/graph-viewer/README.md)) |
| weitere `packages/` | Gemeinsame Teile der Anwendungen: Texte, Angaben zu einer Verbindung, Formular, Laden von Graphen, Gestaltung. **[Alle Pakete und wie man sie in eigenen Projekten nutzt](packages/README.md)** (Englisch) |
| `apps/explorer` | Graph erkunden, Angaben lesen, Formular für Einschätzungen ausprobieren (`npm run dev:explorer`) |
| `apps/reference` | Statische [Referenzanwendung](docs/roadmap.md#m7-referenzanwendung) mit Enthaltung und Quellenangaben |
| `apps/demo` | Erste Demo (Vite und Preact): Startseite, Prüfpaket „Mitwirkung“ als Liste und als Diagramm, eigene Graphen laden, Formular für Einschätzungen zum Ausprobieren |

Der [Standardsplan](docs/standards-plan.md) erklärt die Auswahl und mögliche Anbindungen. Im lokalen Demo-Menü führt **Standards** zu den Beispielen.

## Verwandte Projekte

Mapping the Law ergänzt bestehende offene Projekte, statt sie zu ersetzen: [OpenFisca](https://openfisca.org/) und [GETTSIM](https://gettsim.readthedocs.io/) bilden Rechtsregeln für Berechnungen ab, [Law in Progress](https://www.prototypefund.de/projects/law-in-progress) zeigt Gesetzesänderungen als Synopse. Mapping the Law konzentriert sich auf die Verbindungen zwischen Normen, Dokumenten und Verfahrensschritten und auf ihre fachliche Prüfung.

## Rechtlicher Hinweis

Der Graph enthält allgemeine Rechtsinformation. Er ersetzt keine Beratung im Einzelfall und keine anwaltliche Prüfung.

## Lizenzen

- **Code:** [Apache License 2.0](LICENSE)
- **Daten und Dokumentation:** [Creative Commons Attribution 4.0 International](DATA_LICENSE), soweit die Rechte daran beim Projekt liegen. Gesetzestexte sind als amtliche Werke frei (§ 5 UrhG); Inhalte Dritter behalten ihre eigenen Bedingungen und werden nur nach Rechteprüfung aufgenommen.

## Mitwirken

Fachliche Prüfung ist genauso willkommen wie Code. Siehe [CONTRIBUTING.md](CONTRIBUTING.md) und den [Verhaltenskodex](CODE_OF_CONDUCT.md). Datenschutz- oder Sicherheitsprobleme bitte vertraulich melden: [SECURITY.md](SECURITY.md).

## Lokal starten

Node 24 oder neuer:

```sh
npm ci
npm run dev            # Demo, und unter /explorer/ der Graph
npm run dev:explorer   # nur der Explorer
npm run check          # Typprüfung, Tests, Prüfung der Daten, Build
```

Vite gibt die lokale Adresse aus. Die Navigation führt zum Graphen unter `/explorer/` und zur Referenzanwendung unter `/reference/`.
