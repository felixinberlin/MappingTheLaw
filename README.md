# Mapping the Law

**Don't just map the law. Make the map trustworthy.**

Mapping the Law ist eine offene Infrastruktur für Rechtswissen im deutschen Sozialrecht: ein Wissensgraph, der Gesetzesnormen, Bescheide, Formulare und Verfahrensschritte miteinander verbindet. Jede Verbindung soll ihre Quelle und ihren Geltungszeitraum tragen. Fachleute aus Sozialberatung, Anwaltschaft, Wissenschaft und Verwaltung können jede einzelne Aussage prüfen, eingrenzen oder mit Beleg bestreiten. Versionierte, maschinenlesbare Releases stehen unter offener Lizenz für jede Anwendung bereit — damit kein Projekt dasselbe Wissen im Verborgenen neu erschließen muss und digitale Hilfen ehrlich zeigen, worauf sie sich stützen.

*English:* **Mapping the Law** is open civic infrastructure for German social law (`SGB II`, `SGB I`, `SGB X`, `SGB III`, `SGG`). Instead of burying legal assumptions in app code or trusting opaque AI answers, it models atomic statements between legal concepts and statutory norms, keeps LLM drafts strictly separate from human specialist review, preserves minority objections with mandatory citations, and publishes reproducible open releases (`CC BY 4.0` / `Apache-2.0`) that tell downstream tools both **what applies** and **when to abstain**.

**[Graph-Explorer öffnen](https://felixinberlin.github.io/MappingTheLaw/explorer/)** · **[Interaktive Demo & Prüfpaket](https://felixinberlin.github.io/MappingTheLaw/)** · **[Referenzanwendung](https://felixinberlin.github.io/MappingTheLaw/reference/)** · **[Release 0.1.0](data/releases/0.1.0/)** · **[Dokumentation](docs/README.md)**

> **Ehrlicher Stand (01.12.2026):** Das technische Fundament, die Prüf- und Enthaltungsregeln, der interaktive Explorer und [Release 0.1.0](data/releases/0.1.0/) (**262 Begriffe · 186 Normen · 668 Verbindungen**) sind veröffentlicht. Den heutigen Graphen haben Sprachmodelle erarbeitet und das Projekt gesichtet — **geprüfte Stimmen von Fachleuten gibt es noch nicht (`0` von `668`)**. Deshalb steht jede Verbindung im Release sichtbar auf `● offen`, und die Referenzanwendung enthält sich automatisch. Das Stimmformular lässt sich bereits im Browser ausprobieren; der nächste Meilenstein ist die erste echte fachliche Prüfrunde ([Stand und offene Aufgaben](#wo-wir-stehen-und-was-noch-offen-ist)).

---

## Warum es dieses Projekt braucht

Wer einen Bescheid vom Jobcenter erhält, mit einer Frist ringt oder in einer Beratungsstelle hilft, begegnet einem dichten Geflecht aus Paragraphen, Verfahrensschritten und Ausnahmen. Digitale Werkzeuge stehen heute meist vor zwei unbefriedigenden Wegen:

1. **Jedes Projekt beginnt allein bei null.** Teams übersetzen dieselben Regeln aus `SGB II`, `SGB I`, `SGB X` und `SGG` immer wieder neu in eigenen Programmcode. Niemand von außen kann prüfen, ob eine Voraussetzung fehlt oder seit der letzten Gesetzesänderung veraltet ist.
2. **Sprachmodelle klingen sicher, auch wenn sie irren.** KI-Assistenten nennen Fristen und Mitwirkungspflichten ohne prüfbare Quelle und ohne offenzulegen, wo die Rechtslage an Bedingungen geknüpft oder umstritten ist. Gerade im Existenzsicherungsrecht kann Scheinsicherheit unmittelbaren Schaden anrichten.

**Mapping the Law baut einen dritten Weg:** Sprachmodelle leisten die Fleißarbeit des Entwurfs und machen Unstimmigkeiten sichtbar — aber **das Urteil über Verlässlichkeit bleibt bei Menschen mit Fachkenntnis**, Aussage für Aussage, öffentlich nachvollziehbar und für alle frei nachnutzbar.

![Aufbau einer prüfbaren Rechtsaussage: Aussage im Graphen, drei getrennte Prüfebenen und Wirkung in nachnutzenden Anwendungen](docs/images/statement-anatomy.svg)

---

## Blick in den Graphen

### 1. Nachbarschaft im Explorer: *Widerspruch gegen einen Verwaltungsakt*

Im [Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/) lässt sich der gesamte Release `0.1.0` durchsuchen, nach Stichtag und Beziehungsart filtern und rund um jeden Begriff oder Paragraphen erkunden — wahlweise als interaktive Karte oder als barrierearme Liste für Tastatur und Screenreader.

![Echte Nachbarschaft aus Release 0.1.0 rund um „Widerspruch gegen einen Verwaltungsakt“ mit 17 direkten Verbindungen](docs/images/explorer-widerspruch.svg)

Jede Kante im Bild stammt direkt aus [Release 0.1.0](data/releases/0.1.0/): Links stehen Bescheide und Verfahrensschritte, die einen Widerspruch auslösen oder voraussetzen (etwa der *Versagungsbescheid wegen fehlender Mitwirkung*), rechts seine Voraussetzungen, Rechtsfolgen (*Aufschiebende Wirkung*) und gesetzlichen Grundlagen (`§ 84 Abs. 1 SGG`, `§ 66 SGG`). Wo die neun gefragten Sprachmodelle uneinig waren, markiert der Graph die Stelle kräftig bernsteinfarben — genau dort lohnt menschliche Fachprüfung zuerst.

### 2. Wie ein Themenpaket Schritt für Schritt wächst (*Mitwirkung*, §§ 60–67 SGB I)

Für die fachliche Prüfung wird der Graph in überschaubare Themenpakete geschnitten. In der [Demo](https://felixinberlin.github.io/MappingTheLaw/#diagramm) lässt sich das Prüfpaket „Mitwirkung“ (`18 Begriffe`, `43 Verbindungen und Normzuordnungen`) Verbindung für Verbindung abspielen:

| Schritt 0 | Schritt 6 |
| --- | --- |
| ![Schritt 0: ein einzelner Begriff vor der Zeile der Paragraphen](docs/images/growth-00.svg) | ![Schritt 6: erste Verbindungen um „Mitwirkungspflichten“](docs/images/growth-06.svg) |
| **Schritt 18** | **Schritt 43: das ganze Prüfpaket** |
| ![Schritt 18: der Graph erreicht §§ 65 und 66](docs/images/growth-18.svg) | ![Schritt 43: alle Verbindungen des Prüfpakets](docs/images/growth-43.svg) |

---

## Was heute da ist — und was daraus werden kann

Die Werkzeuge, Datenformate und Schutzregeln dieses Repositories sind gebaut. Jetzt beginnt der Teil, den kein Sprachmodell allein leisten kann: die Zusammenarbeit mit Menschen aus Beratungspraxis, Rechtswissenschaft, Anwaltschaft und Zivilgesellschaft.

![Drei Ausbaustufen: vom heutigen technischen Fundament über ein Fachnetzwerk zur gemeinsamen öffentlichen Infrastruktur](docs/images/horizon-roadmap.svg)

### Was mit einem Netzwerk aus Fachleuten und Partnern möglich wird

- **Prüfbare Qualität in überschaubarer Zeit:** Niemand muss hunderte Paragraphen am Stück durcharbeiten. Ein Prüfpaket von 15 Verbindungen dauert rund 45 Minuten ([Leitfaden für Prüfende](docs/reviewer-guide.md)). Schon mit **zehn Freiwilligen** (je rund 2,5 Stunden im Monat) lassen sich alle **89 Stellen im Graphen, an denen Sprachmodelle uneinig waren**, innerhalb eines Quartals aus mehreren fachlichen Rollen prüfen ([Rechenbeispiel in Strang F](docs/roadmap.md#strang-f-freiwillige-fachleute)).
- **Sichtbare Streitstände statt falscher Eindeutigkeit:** Im Sozialrecht gibt es Auslegungsspielräume, Ermessen und Ausnahmen. Ein einzelner mit Fundstelle belegter Einwand verhindert den Status „bestätigt“ und hält die Stelle als `◐ strittig` sichtbar — niemand wird still überstimmt ([Fachabstimmung](docs/expert-voting.md)).
- **Gezielte Pflege bei Gesetzesänderungen:** Über amtliche Kennungen (`ELI` und `LegalDocML.de`) erkennt das System geänderte Paragraphenfassungen und markiert genau die betroffenen Verbindungen und Fachstimmen als `↻ veraltet`, statt ganze Anwendungen im Blindflug veralten zu lassen.
- **Ein gemeinsames Fundament für viele Werkzeuge:** Beratungsstellen-Leitfäden, verständliche Bescheid-Erklärer, Fristen- und Verfahrenswegweiser, Verknüpfungen zu Verwaltungsleistungen ([FIM](docs/integrations/fim.md)) und wissenschaftliche Auswertungen können denselben versionierten Release einbinden — offline, nachvollziehbar und zu gleichen Bedingungen für alle.

---

## Wo wir stehen und was noch offen ist

Transparenz gehört zum Kern des Projekts: Alles, was bereits geprüft läuft, und alles, was noch vor uns liegt, ist öffentlich dokumentiert ([Roadmap](docs/roadmap.md#stand-und-nächste-schritte) und [Offene Entscheidungen E1–E26](docs/roadmap.md#offene-entscheidungen)).

| Bereich | Heute vorhanden | Offen für die nächsten Schritte |
| --- | --- | --- |
| **Graph & Belege** | [Release 0.1.0](data/releases/0.1.0/) mit 262 Begriffen, 186 Normen und 668 Verbindungen (`CC BY 4.0`); Modellzählungen und Sichtung sauber getrennt | Redaktionell gegen den amtlichen Gesetzestext geprüfte Einzelbelege je Verbindung (beginnend mit `§§ 60–67 SGB I`), Rechteprüfung weiterer Quellbestände (`M8`, `E8`) |
| **Fachprüfung & Gemeinschaft** | Deterministische Status- und Quorumregeln (`@mappingthelaw/core`), Stimmformular in Demo & Explorer, [Prüfleitfaden](docs/reviewer-guide.md) mit Übungsfällen | Rechtlich geprüfter Einwilligungstext (`E6`), vertraulicher Übergabeweg für Stimmdateien (`E14`), verbindliches Quorum (`E5`), Gewinnung der ersten Prüfenden ([Strang F](docs/roadmap.md#strang-f-freiwillige-fachleute)) |
| **Oberflächen & Nachnutzung** | [Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/), [Demo](https://felixinberlin.github.io/MappingTheLaw/), statische [Referenzanwendung](apps/reference/) mit `shouldAbstain()`, wiederverwendbare Pakete ([packages/README.md](packages/README.md)) | Formular für `governed_by`-Normzuordnungen, Blind-Modus ohne sichtbare Modellwerte für unabhängige Stichproben (`E23`), automatisierte Browser- und Screenreader-Prüfungen (`M6`, `E24`) |
| **Amtliche Quellen & Standards** | Offline-Parser und Prüfer für `LegalDocML.de` / `ELI` (71/186 SGB-II-Normen im lokalen Pilot), 3 freigegebene `FIM`-Beispiele, geprüfte Exporte für JSON-LD, CSV, RDF/SHACL, SPARQL, PROV-O, Cypher, CPSV-AP/CCCEV, DCAT-AP.de und OpenAPI | Gespeicherte amtliche XML-Fassungen weiterer Bücher (`SGB I`, `SGB X`), Rechteklärung für den vollständigen `FIM`-Katalog (`E25`), signierter Release-Tag `data-v0.1.0` (`E7`) |

---

## Grundsätze

- **Belege statt Behauptungen.** Jede Verbindung soll ihre Fundstelle und den Quellenstand tragen; solange ein Beleg redaktionell aussteht, bleibt das sichtbar markiert. Wer widerspricht, belegt den Einwand.
- **Modelle sind keine Fachleute.** Bewertungen durch Sprachmodelle stehen sichtbar neben der fachlichen Prüfung und zählen nie als solche.
- **Unsicherheit bleibt sichtbar.** Strittige Auslegungen, Ausnahmen und veraltete Prüfungen werden gezeigt, nicht überstimmt. Anwendungen enthalten sich im Zweifel (`shouldAbstain`).
- **Ohne proprietäre Dienste.** Der Kern läuft lokal und deterministisch, ohne Cloud-Konto und ohne KI-Zwang. Optionale KI-Unterstützung bleibt austauschbar.
- **Keine echten Falldaten.** Dieses Repository verarbeitet ausschließlich abstraktes Rechtswissen; alle Beispiele und Tests sind synthetisch.
- **Offene Standards & gleicher Zugang.** Code (`Apache-2.0`) und Releases (`CC BY 4.0`) stehen gemeinnützigen, wissenschaftlichen, öffentlichen und kommerziellen Projekten gleichermaßen offen.

---

## Aufbau des Repositories

Das Projekt besteht aus kleinen, zyklenfreien Paketen ohne versteckte Abhängigkeiten. Der Kern kennt keine Netzwerk- oder Dateizugriffe; alle Exporte bewahren den Prüfstatus jeder Verbindung.

### Kern, Daten und Anwendungen

| Teil | Aufgabe |
| --- | --- |
| [`packages/core`](packages/core/README.md) | Datenfreier Kern: Graphmodell, Status- und Abstimmungsregeln, `shouldAbstain`, Zitationsparser (`§ 59 SGB II i. V. m. …`), Stichtagsabfrage, Drift-Erkennung und Sprachprüfung |
| [`schemas/`](schemas/README.md) | Offenes Austauschformat in JSON Schema Draft 2020-12 (Begriffe, Normen, Verbindungen, Belege, Modellbewertungen, Fachstimmen, Register, Release-Manifest) |
| [`data/`](data/README.md) | Versionierte Graph-Releases ([`0.1.0`](data/releases/0.1.0/)) und drei geprüfte Beispiele für Verknüpfungen mit Verwaltungsleistungen ([`fim-beispiele.json`](data/links/fim-beispiele.json)) |
| [`apps/explorer`](apps/explorer/) | Interaktiver Graph-Explorer für alle 668 Verbindungen mit Suche, Stichtagsfilter, barrierearmer Liste und Stimmformular zum Ausprobieren |
| [`apps/demo`](apps/demo/) | Einstiegsseite, Prüfpaket „Mitwirkung“ als Liste und Wachstumsdiagramm, eigene Graphdateien lokal öffnen, interaktiver Standards-Durchlauf |
| [`apps/reference`](apps/reference/) | Statische Referenzanwendung ohne JavaScript: liest nur einen Release und zeigt, wie sich eine Anwendung bei unbestätigtem Status enthält |
| [`packages/graph-viewer`](packages/graph-viewer/README.md) u. a. | Wiederverwendbare Preact-Bausteine für Graph-Ansicht, Layout, Verbindungsdetails und Stimmformular ([alle 28 Pakete im Überblick](packages/README.md)) |

### Offene Standards und Anschlussfähigkeit

Kein Standard fügt einer Aussage rechtliche Wahrheit hinzu — er sorgt dafür, dass andere Werkzeuge dieselbe Aussage **amtlich zuordnen, prüfen oder einlesen** können, ohne ihren Fachstatus zu verlieren ([alle Integrationsseiten](docs/README.md) · [technischer Plan](docs/standards-plan.md)):

- **Identität & Verwaltung:** [`legaldocml`](packages/legaldocml/README.md) & [`eli`](packages/eli/README.md) (amtliche Gesetzes-XML und ELI-Auflösung), [`neuris`](packages/neuris/README.md) (Offline-Parser für Rechtsprechungs- und Normverweise), [`fim`](packages/fim/README.md) (Verwaltungsleistungen), [`term-links`](packages/term-links/README.md) (geprüfte Vokabular-Zuordnungen nach `SSSOM 1.0`).
- **Austausch, Prüfung & Abfrage:** [`open-data`](packages/open-data/README.md) (`JSON-LD`, `CSV`, `Neo4j/Cypher`, `DCAT-AP.de 3.0`), [`release-rdf`](packages/release-rdf/README.md) & [`rdf`](packages/rdf/README.md) (`Turtle`, `N-Triples`, kleines `OWL`-Vokabular mit `rdf:Statement`-Qualifizierung), [`skos`](packages/skos/README.md), [`schemas/shacl/`](docs/integrations/shacl.md) (`pySHACL`-geprüfte Formregeln), [`queries/`](docs/integrations/sparql.md) (fünf unabhängig geprüfte `SPARQL 1.1`-Abfragen).
- **Herkunft, Kataloge & Regeln:** [`prov`](packages/prov/README.md) (`W3C PROV-O`-Stimmenverlauf), [`cpsv`](packages/cpsv/README.md) & [`cccev`](packages/cccev/README.md) (`CPSV-AP 3.1.0` & `CCCEV 2.1.0`), `schema-org`, [`schemas/openapi/`](docs/integrations/openapi.md) (`OpenAPI 3.1.1`) sowie die Spezifikation für [`LegalRuleML`](docs/integrations/legalruleml.md) (Code erst ab fachlich bestätigten Regeln).

---

## Verwandte Projekte

Mapping the Law ergänzt bestehende offene Vorhaben, statt sie zu ersetzen: [OpenFisca](https://openfisca.org/) und [GETTSIM](https://gettsim.readthedocs.io/) modellieren Berechnungsregeln für Steuern und Transfers, [Law in Progress](https://www.prototypefund.de/projects/law-in-progress) macht Gesetzesänderungen als Synopse sichtbar, [FörderFunke](https://github.com/Citizen-Knowledge-Graph) prüft Leistungsansprüche auf Basis von RDF/SHACL-Profilen. Mapping the Law konzentriert sich auf das **prüfbare Netz der Rechtsbegriffe, Normverweise, Verfahrensschritte und Streitstände** dahinter. Die erste Idee entstand im Austausch mit dem [Amelie Project](https://felixinberlin.github.io/Amelie/).

---

## Lokal starten

Voraussetzung ist **Node 24 oder neuer** (`.nvmrc`):

```sh
npm ci
npm run dev            # Demo unter /, Graph-Explorer unter /explorer/, Referenz unter /reference/
npm run dev:explorer   # nur den Graph-Explorer starten
npm run walkthrough    # synthetischer End-to-End-Durchlauf über Stimmformular und alle Exporte
npm run check          # Paket-Build, Typprüfung, Offline-Tests, Schema-Validierung und Site-Build
```

Die lokale Adresse steht in der Ausgabe (normalerweise `http://localhost:5173`). Wie einzelne Pakete in eigenen Projekten eingebunden werden, beschreibt [`packages/README.md`](packages/README.md).

---

## Mitwirken

Fachliche Prüfung ist genauso willkommen wie Code, Barrierefreiheits-Feedback oder institutionelle Vernetzung:

- **Aus Sozialberatung, Anwaltschaft, Wissenschaft oder Law Clinics:** Schon der Blick auf einzelne Verbindungen oder ein Hinweis auf eine ungenaue Fundstelle bringt den Graphen voran. Einstieg in fünf Minuten: **[Eine Verbindung prüfen](docs/reviewer-guide.md)** und **[CONTRIBUTING.md](CONTRIBUTING.md)**. *(Bitte niemals echte Falldaten, Namen oder Behördenschreiben einreichen.)*
- **Aus Softwareentwicklung, Legal Tech oder Open Data:** Unsere [Vision](docs/vision.md), das [Datenmodell](docs/data-model.md) und die [Roadmap](docs/roadmap.md) zeigen die nächsten Bausteine. Bitte beachte unseren [Verhaltenskodex](CODE_OF_CONDUCT.md); Sicherheits- oder Datenschutzhinweise bitte vertraulich nach [SECURITY.md](SECURITY.md) melden.

## Rechtlicher Hinweis

Der Graph und alle zugehörigen Anwendungen enthalten ausschließlich allgemeine Rechtsinformation. Sie ersetzen keine Beratung im Einzelfall und keine anwaltliche oder sozialrechtliche Prüfung.

## Lizenzen

- **Code:** [Apache License 2.0](LICENSE)
- **Daten und Dokumentation:** [Creative Commons Attribution 4.0 International](DATA_LICENSE), soweit die Rechte beim Projekt liegen. Amtliche Gesetzestexte sind gemeinfrei (§ 5 UrhG); Inhalte Dritter behalten ihre eigenen Bedingungen und werden nur nach dokumentierter Rechteprüfung aufgenommen.
