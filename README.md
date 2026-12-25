# Mapping the Law

**Don't just map the law. Make the map trustworthy.**

**Deutsch** · [English](README.en.md)

Mapping the Law ist eine offene Infrastruktur für Rechtswissen im deutschen Sozialrecht: ein Wissensgraph, der Gesetzesnormen, Bescheide, Formulare und Verfahrensschritte miteinander verbindet. Jede Verbindung soll ihre Quelle und ihren Geltungszeitraum tragen. Fachleute aus Sozialberatung, Anwaltschaft, Wissenschaft und Verwaltung können jede einzelne Aussage prüfen, eingrenzen oder mit Beleg bestreiten. Versionierte, maschinenlesbare Releases stehen unter offener Lizenz für jede Anwendung bereit — damit kein Projekt dasselbe Wissen im Verborgenen neu erschließen muss und digitale Hilfen ehrlich zeigen, worauf sie sich stützen.

*English:* the whole README is also available [in English](README.en.md). Demo and explorer have an English interface (`?lang=en`); the data stays German.

**[Graph-Explorer öffnen](https://felixinberlin.github.io/MappingTheLaw/explorer/)** · **[Interaktive Demo & Prüfpaket](https://felixinberlin.github.io/MappingTheLaw/)** · **[Referenzanwendung](https://felixinberlin.github.io/MappingTheLaw/reference/)** · **[Release 0.8.0 herunterladen](https://felixinberlin.github.io/MappingTheLaw/data/releases/0.8.0/)** · **[Dokumentation](docs/README.md)**

> **Release 0.2.0 (02.12.2026)** enthält 268 Begriffe, 244 Normen und 666 Verbindungen. 591 Verbindungen tragen ein maschinell im amtlichen Gesetzestext wiedergefundenes Zitat. Alle 666 stehen fachlich auf „offen“. Die Referenzanwendung enthält sich bei der Mitwirkungsfrage. [Was sich verbessert hat](data/reviews/release-0.2.0/README.md) · [Graph lokal ausprobieren](docs/graph-ausprobieren.md)
>
> **Release 0.3.0 (11.12.2026)** übernimmt diesen Graphen unverändert und nennt für 137 der 244 Normen Fassung (ELI) und Element in der amtlichen RIS-Datei; jedes geprüfte Zitat steht dort. [ELI-Marker](data/reviews/release-0.3.0/README.md)
>
> **Release 0.4.0 (12.12.2026)** schärft den Graphen in zwei Prüfrunden: „hängt zusammen mit“ sinkt von 221 auf 141 Verbindungen, 55 neue Verbindungen (davon 13 für zuvor isolierte Begriffe und Lücken) sowie 35 Normen kommen hinzu, und eine weitere Modellstimme ist gezählt. Jede Änderung hat eine blinde Gegenprobe und ein Fragment aus dem Gesetzestext. Alle 713 Verbindungen bleiben fachlich „offen“. [Prüfrunden](data/reviews/release-0.4.0/README.md)
>
> **Release 0.5.0 (12.12.2026)** verbindet 269 Begriffe und 279 Normen. Eine blinde Gegenprobe bestätigte fünf genauere und 17 neue Verbindungen. 136 der 730 Verbindungen bleiben thematisch. Alle sind fachlich offen. [Entscheidungen und Belege](data/reviews/release-0.5.0/README.md)
>
> **Release 0.6.0 (22.12.2026)** schließt viele Lücken zwischen Begriff und Gesetz: 252 von 269 Begriffen führen jetzt zu mindestens einer Norm (0.5.0: 191). In vier Prüfrunden kamen 111 Normzuordnungen (`governed_by`) und 57 Normen dazu, 20 doppelte Zuordnungen entfielen, 27 Definitionen wurden genauer. Der Graph hat 335 Normen und 821 Verbindungen, 180 Normen tragen ELI-Marker. Geprüft haben bisher nur Modelle; alle 821 Verbindungen bleiben fachlich offen. [Entscheidungen und Belege](data/reviews/release-0.6.0/README.md)
>
> **Release 0.7.0 (23.12.2026)** prüft, was wovon abhängt: Alle 89 Verbindungen der Art „setzt voraus“ (`requires`) und 41 weitere Fälle gingen durch eine Prüfrunde. 19 Voraussetzungen kamen dazu, vier wurden zu „hängt zusammen mit“, drei Abkürzungen entfielen. Ausnahmen stehen jetzt als eigener Beleg mit Zitat an der Verbindung. Vor der Veröffentlichung las ein Modell den fertigen Stand; fünf schon angenommene Verbindungen wurden danach zurückgestellt. Alle 837 Verbindungen bleiben fachlich offen. [Entscheidungen und Belege](data/reviews/release-0.7.0/README.md)
>
> **Release 0.8.0 (25.12.2026)** prüft, was was auslöst: Alle 63 Verbindungen der Art „kann auslösen“ (`triggers`) und 52 weitere Fälle gingen durch Runde 12 samt Nachabstimmung über 24 Fälle. 24 Verbindungen kamen dazu (darunter eine `evidence_for`), 21 entfielen, zwei wurden zu „hängt zusammen mit“, fünf angenommene blieben nach zweiter Lesung und Vorabprüfung zurückgestellt. Neben jeder `triggers`-Verbindung hält `review.json` fest, wie die Folge eintritt (`effect`) und was sie in Gang setzt (`start`). Alle 838 Verbindungen bleiben fachlich offen. [Entscheidungen und Belege](data/reviews/release-0.8.0/README.md)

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

Im [Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/) lässt sich der gesamte Release `0.8.0` durchsuchen, nach Stichtag und Beziehungsart filtern und rund um jeden Begriff oder Paragraphen erkunden — wahlweise als interaktive Karte oder als barrierearme Liste für Tastatur und Screenreader.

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

- **Prüfbare Qualität in überschaubarer Zeit:** Niemand muss hunderte Paragraphen am Stück durcharbeiten. Ein Prüfpaket von 15 Verbindungen dauert rund 45 Minuten ([Leitfaden für Prüfende](docs/reviewer-guide.md)). Schon mit **zehn Freiwilligen** (je rund 2,5 Stunden im Monat) lässt sich ein Prüfpaket in der Größenordnung der **89 markierten Stellen aus 0.1.0** innerhalb eines Quartals aus mehreren fachlichen Rollen prüfen ([Rechenbeispiel in Strang F](docs/roadmap.md#strang-f-freiwillige-fachleute)).
- **Sichtbare Streitstände statt falscher Eindeutigkeit:** Im Sozialrecht gibt es Auslegungsspielräume, Ermessen und Ausnahmen. Ein einzelner mit Fundstelle belegter Einwand verhindert den Status „bestätigt“ und hält die Stelle als `◐ strittig` sichtbar — niemand wird still überstimmt ([Fachabstimmung](docs/expert-voting.md)).
- **Gezielte Pflege bei Gesetzesänderungen:** Über amtliche Kennungen (`ELI` und `LegalDocML.de`) erkennt das System geänderte Paragraphenfassungen und markiert genau die betroffenen Verbindungen und Fachstimmen als `↻ veraltet`, statt ganze Anwendungen im Blindflug veralten zu lassen.
- **Ein gemeinsames Fundament für viele Werkzeuge:** Beratungsstellen-Leitfäden, verständliche Bescheid-Erklärer, Fristen- und Verfahrenswegweiser, Verknüpfungen zu Verwaltungsleistungen ([FIM](docs/integrations/fim.md)) und wissenschaftliche Auswertungen können denselben versionierten Release einbinden — offline, nachvollziehbar und zu gleichen Bedingungen für alle.

---

## Wo wir stehen und was noch offen ist

Transparenz gehört zum Kern des Projekts: Alles, was bereits geprüft läuft, und alles, was noch vor uns liegt, ist öffentlich dokumentiert ([Roadmap](docs/roadmap.md#stand-und-nächste-schritte) und [Offene Entscheidungen E1–E26](docs/roadmap.md#offene-entscheidungen)).

| Bereich | Heute vorhanden | Offen für die nächsten Schritte |
| --- | --- | --- |
| **Graph & Belege** | [Release 0.8.0](data/releases/0.8.0/) mit amtlichem Wortlaut, Zitatabgleich, Modellprüfungen und maschinenlesbarem Diff (`CC BY 4.0`) | Redaktionell gegen den amtlichen Gesetzestext geprüfte Einzelbelege je Verbindung (beginnend mit `§§ 60–67 SGB I`), Rechteprüfung weiterer Quellbestände (`M8`, `E8`) |
| **Fachprüfung & Gemeinschaft** | Deterministische Status- und Quorumregeln (`@mappingthelaw/core`), Stimmformular in Demo & Explorer, [Prüfleitfaden](docs/reviewer-guide.md) mit Übungsfällen | Rechtlich geprüfter Einwilligungstext (`E6`), vertraulicher Übergabeweg für Stimmdateien (`E14`), verbindliches Quorum (`E5`), Gewinnung der ersten Prüfenden ([Strang F](docs/roadmap.md#strang-f-freiwillige-fachleute)) |
| **Oberflächen & Nachnutzung** | [Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/), [Demo](https://felixinberlin.github.io/MappingTheLaw/) (Oberfläche Deutsch und Englisch), statische [Referenzanwendung](apps/reference/) mit `shouldAbstain()`, wiederverwendbare Pakete ([packages/README.md](packages/README.md)) | Formular für `governed_by`-Normzuordnungen, Blind-Modus ohne sichtbare Modellwerte für unabhängige Stichproben (`E23`), automatisierte Browser- und Screenreader-Prüfungen (`M6`, `E24`) |
| **Amtliche Quellen & Standards** | Offline-Parser und Prüfer für `LegalDocML.de` / `ELI` (71/186 SGB-II-Normen im lokalen Pilot), 3 freigegebene `FIM`-Beispiele, geprüfte Exporte für JSON-LD, CSV, RDF/SHACL, SPARQL, PROV-O, Cypher, CPSV-AP/CCCEV, DCAT-AP.de und OpenAPI | LegalDocML.de-Fassungsverläufe weiterer Bücher (`SGB I`, `SGB X`), Rechteklärung für den vollständigen `FIM`-Katalog (`E25`), signierter Release-Tag `data-v0.1.0` (`E7`) |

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
| [`data/`](data/README.md) | Versionierte Graph-Releases von [`0.1.0`](data/releases/0.1.0/) bis [`0.8.0`](data/releases/0.8.0/) und drei geprüfte Beispiele für Verknüpfungen mit Verwaltungsleistungen ([`fim-beispiele.json`](data/links/fim-beispiele.json)) |
| [`apps/explorer`](apps/explorer/) | Interaktiver Graph-Explorer für alle 838 Verbindungen mit Suche, Stichtagsfilter, barrierearmer Liste und Stimmformular zum Ausprobieren |
| [`apps/demo`](apps/demo/) | Einstiegsseite, Prüfpaket „Mitwirkung“ als Liste und Wachstumsdiagramm, eigene Graphdateien lokal öffnen, interaktiver Standards-Durchlauf |
| [`apps/reference`](apps/reference/) | Statische Referenzanwendung ohne JavaScript: liest nur einen Release und zeigt, wie sich eine Anwendung bei unbestätigtem Status enthält |
| [`packages/graph-viewer`](packages/graph-viewer/README.md) u. a. | Wiederverwendbare Preact-Bausteine für Graph-Ansicht, Layout, Verbindungsdetails und Stimmformular ([alle Pakete im Überblick](packages/README.md)). Sie bringen deutsche Texte mit und übernehmen für andere Sprachen die Texte der Anwendung |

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

Die lokale Adresse steht in der Ausgabe (normalerweise `http://localhost:5173`). Beispiele, Exportbefehle und den Ablauf für Folgesitzungen zeigt [Graph ausprobieren](docs/graph-ausprobieren.md). Wie einzelne Pakete in eigenen Projekten eingebunden werden, beschreibt [`packages/README.md`](packages/README.md).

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
