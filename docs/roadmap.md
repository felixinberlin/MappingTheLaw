# Roadmap

> **Entwurf, Stand 02.12.2026.** Alles hier ist ein Plan, kein Versprechen. Entscheidungen, die noch offen sind, stehen als **Vorschlag** in der Tabelle [Offene Entscheidungen](#offene-entscheidungen) und gelten erst, wenn sie dort als entschieden markiert sind. Zahlen aus dem Ausgangsbestand gelten für den Stand 23.11.2026 und wurden am 28.11.2026 aus den Dateien nachgerechnet.

Mapping the Law entsteht in kleinen, prüfbaren Schritten. Jeder Meilenstein endet mit etwas, das man ausführen, testen oder lesen kann. Qualität und Pflegbarkeit gehen vor Umfang (siehe [Vision](vision.md#woran-wir-erfolg-messen)).

## Offene Forschungsfragen

Forschungsstand 12.12.2026. Mapping the Law entwickelt offene Infrastruktur, um Recht zu verstehen, darzustellen und zu überprüfen. Der [Versuch zu Gesetzesänderungen](../experiments/amendments/README.md) untersucht eine mögliche Anwendung. Aus ihm folgt keine Festlegung auf eine bestimmte Architektur. Die bisherigen Meilensteine behalten ihren eigenen Zeitstand.

1. **Wissenschaftlichen Nutzen des Graphen prüfen.** Für jede Hypothese vorab Vergleichsverfahren, Widerlegungskriterium und unabhängige Stichprobe festlegen. Neben Gesetzesänderungen auch die Wiederverwendung von Fachprüfungen und die Herkunft einzelner Aussagen untersuchen. Die [Versuche H1 bis H3](notes/review-transfer.md) liefern erste Gegenbeispiele.
2. **Fehlermaskierung untersuchen.** Die Befunde zu Fristen mit der Forschung zu Fehlerfortpflanzung, Testorakeln und Mutationstests abgleichen. Vorhersagen, wann ein falscher Zwischenwert am Ende unsichtbar bleibt. Diese Vorhersagen an neuen Fällen prüfen.
3. **Freie Testverfahren entwickeln.** Quellen, synthetische Fallpaare und erwartete Zwischenwerte unabhängig vom jeweiligen Programm beschreiben. Mit und ohne Graph ausführbare Beispiele bereitstellen.
4. **Einfachere Verfahren als Maßstab nutzen.** Bei gleichen Quellen und Fällen den Graphen mit datierten Testfällen, Textvergleich und bestehender Prüfliste vergleichen. Übersehene kritische Änderungen, Fehlalarme, Enthaltungen und Zeitaufwand einschließlich Pflege getrennt ausweisen. Bei Gleichstand die einfachere Methode bevorzugen.
5. **Interoperabilität untersuchen.** An begrenzten Beispielen prüfen, welche Zeitrollen, Ausnahmen und offenen Fragen bei der Übertragung über ELI, LegalDocML.de oder LegalRuleML erhalten bleiben. Für Lean 4 gesondert untersuchen, welche formalen Aussagen beweisbar sind und welche Auslegung als Annahme eingeht.
6. **Unabhängige Replikation ermöglichen.** Protokolle, Versionen, Prüfsummen, Ausführungsanleitungen und negative Ergebnisse erhalten. Explorative und vorab festgelegte Vergleiche getrennt auswerten. Änderungen am Kern erst nach Prüfung gegen unabhängige Beispiele erwägen.
7. **Offene Forschung unterstützen.** Hochschulgruppen für Rechtsinformatik, Softwaretests und formale Methoden, öffentliche Forschungsprogramme und Fördermöglichkeiten für freie Software identifizieren. Eignung nach unabhängiger Replikation, offener Veröffentlichung und langfristiger Nachnutzbarkeit beurteilen.

## Stand und nächste Schritte

**Kurz:** Kern, Austauschformat, Abstimmungsregeln, offene Standard-Exporte und [Release 0.8.0](../data/releases/0.8.0/) sind da. Demo (`/`), [Graph-Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/) (`/explorer/`) und statische [Referenzanwendung](https://felixinberlin.github.io/MappingTheLaw/reference/) (`/reference/`) bilden eine gemeinsame Website und verweisen aufeinander. Das Stimmformular und ein vollständiger synthetischer Durchlauf (`npm run walkthrough`) lassen sich ausprobieren. **Noch hat keine Fachperson eine Verbindung geprüft (`0` von `838`)**, und echte Stimmen nimmt das Projekt noch nicht an.

✅ fertig · 🟡 teilweise · ⬜ nicht begonnen

| Meilenstein | Stand | Es fehlt |
| --- | --- | --- |
| **M0** Fundament | ✅ | – |
| **M1** Austauschformat | 🟡 Schemas, Beispiele und `npm run validate` | Entscheidung E13 |
| **M2** Kern | 🟡 alle geplanten Teile vorhanden; Zitationsanalyse erfasst „i. V. m.“ und meldet nicht unterstützte Textteile | Sprachprüfung: „immer“ |
| **M2b** Gemeinsamer Kern | 🟡 Gemeinsamer Kern und wiederverwendbare Graph-Ansicht verfügbar | Daten aus Releases (nach M8), Pakete auf npm |
| **M3** Fachabstimmung | 🟡 Regeln, Speicherprüfung und Enthaltungsregel | Entscheidungen E3, E5 und E13 |
| **M4** Offene Standards | 🟡 PROV-O (`@mappingthelaw/prov`), [FIM](integrations/fim.md) (3 Beispiele), SSSOM (`@mappingthelaw/term-links`), ELI/LegalDocML.de/NeuRIS (Offline-Kern, 71/186 SGB-II-Normen), CSV/JSON-LD/RDF/OWL/SKOS, SHACL, SPARQL (5 Abfragen), CPSV-AP/CCCEV, Neo4j/Cypher (Doppel-Import geprüft), DCAT-AP.de-Export, OpenAPI, LegalRuleML-Spezifikation sowie `#standards`-Durchlauf | weitere Gesetze (SGB I/X), Fassungszeiträume, externer DCAT-AP.de-Validator, Rechte an allen FIM-Links (E25), Festlegung E26 |
| **M5** Daten-Releases | 🟡 0.1.0 bis 0.8.0. 838 Verbindungen, 180 Normen mit ELI-Markern | Fachprüfung, ELI (`unresolved`), Rechteprüfung weiterer Quellen (E8), signierte Tags (E7) |
| **M6** Explorer | 🟡 online: erkunden, Angaben lesen, Links zwischen Liste und Graph, Formular ausprobieren | siehe unten |
| **M7** Referenzanwendung | ✅ veröffentlicht in Demo und offline | – |
| **M8** Rechteprüfung | 🟡 Vorprüfung | Sichtung der markierten Einträge, Freigaben (E8) |
| **M9** Externe Fachprüfung | ⬜ | M6, M7 und Strang F |
| **Strang F** Freiwillige | 🟡 Leitfaden und Entwurf des ersten Prüfpakets | Ansprache und Aufnahme; echte Stimmen erst nach den Entscheidungen unten |

### Als Nächstes

Die Reihenfolge ist ein Vorschlag. Wo vorher etwas zu klären ist, steht es dabei.

Jeder Schritt endet mit etwas, das man ansehen kann. Die Einzelheiten stehen in [Standards und Integration](integrations.md).

1. **Automatische Prüfungen (M6):** der Weg von der Suche bis zur Stimmen-Datei, Barrierefreiheit und Dateigröße; außerdem eine Prüfung von Hand mit Tastatur und Screenreader. Ein neues Werkzeug wird vorher abgestimmt (E24).
2. **Verwaltungsleistungen (M4):** Die Seite „FIM“ mit drei Beispielen ist fertig; im Graphen stehen sie bei ihren Normen. FIM-Leistungen an allen Normen folgen erst, wenn die Rechte geklärt sind (E25).
3. **Graphprüfung (M5)** · Die [Runden 7 bis 10](../data/reviews/release-0.6.0/README.md) haben 0.6.0 auf 366 Normzuordnungen gebracht; 252 von 269 Begriffen haben jetzt eine Norm. [Runde 11](../data/reviews/release-0.7.0/README.md) hat für 0.7.0 alle Voraussetzungen (`requires`) geprüft: jetzt 101. [Runde 12](../data/reviews/release-0.8.0/README.md) hat für 0.8.0 alle Auslöser (`triggers`) geprüft: jetzt 63, mit `effect` und `start` in `review.json`; fünf angenommene Verbindungen sind zurückgestellt, fünf behaltene bleiben sichtbar strittig. Von 838 Verbindungen bleiben 140 thematisch. Als Nächstes: eine kurze Abstimmung über den Wortlaut von [59 Definitionen, von denen 18 schon berichtigt sind,](../data/reviews/round-10/README.md#offen-für-später) und sieben Paare möglicher doppelter Begriffe. Danach offen: 17 Begriffe ohne Norm, 12 Paare aus gröberer und genauerer Norm am selben Begriff ([Hintergrund](governed-by.md#wie-genau-soll-die-stelle-sein)), Zeiträume der Minderungsbegriffe, die Trennung von Bezeichnung und Vorlage bei Beweismitteln, der Zeitraum des Antrags zur Direktzahlung, Attestkosten, die Versagungsbegriffe, der Zyklus um Verwaltungsakt und Widerspruch sowie 470 Gegenproben aus Runde 3. [Leitfaden](graph-weiterentwickeln.md) · [Downloads](https://felixinberlin.github.io/MappingTheLaw/data/releases/0.8.0/)
4. **Formular für Zuordnungen zu Normen (M6):** für die 366 Verbindungen zu Normen. Vorher ist zu klären, was „andere Beziehung“ dort bedeutet.
5. **Fundstellen (M4, M5):** ELI-Kennungen auflösen, soweit amtliche Quellen sie belegen.

Der **Blind-Modus** (M6) ist die Voraussetzung für die [Trefferquote](#strang-f-freiwillige-fachleute). Er folgt, sobald das Format festhält, ob eine Stimme blind entstand (E23).

### Vom Prüfpaket zum nächsten Release

**Vorschlag für die Reihenfolge.** Der Ausgangspunkt ist Release 0.2.0 mit 666 Verbindungen. Demo, Explorer, Referenzanwendung und mehrere Austauschformate sind veröffentlicht. Bisher hat keine Fachperson eine Verbindung geprüft. Das erste Ziel ist ein nachvollziehbarer Weg von einem externen Einwand bis zu einer neuen, nachnutzbaren Fassung.

| Arbeitspaket | Was zu tun ist | Woran der Abschluss erkennbar ist |
| --- | --- | --- |
| 1. Nachnutzung und Bedienung absichern (M2b, M6) | In einem leeren Verbraucherprojekt die Pakete installieren, die öffentlichen Typen prüfen und eine Fundstelle auflösen. Im Explorer den Weg von der Suche bis zur synthetischen Stimmen-Datei testen, auch mit Tastatur und Screenreader. | Eine zweite Person kann die Installationsanleitung ausführen. Die Datei aus dem Explorer besteht die Speicherprüfung. Festgestellte Bedienhindernisse sind dokumentiert und behoben. |
| 2. Belege und Rechte für das erste Prüfpaket klären (M4, M5, M8) | Bei „Mitwirkung“ mit den vorgesehenen Normen aus §§ 60–67 SGB I beginnen. Für die ausgewählten Verbindungen Fundstelle, Quellenstand, Geltungszeitraum und Nutzungsrechte dokumentieren. Ungeklärte Zuordnungen kennzeichnen. | Ein Manifest benennt den Umfang. Für jeden zur Veröffentlichung vorgesehenen Beleg liegt eine dokumentierte Rechteentscheidung vor (E8). Datierte Aussagen lassen sich auf die verwendete Fassung zurückführen. |
| 3. Fachprüfung vorbereiten (M3, M6, Strang F) | Parallel Fachleute gewinnen, den Einwilligungstext prüfen lassen und Identität, Übergabeweg, Stimmenablage, Quorum und Eingrenzungen entscheiden (E3–E6, E13, E14). Den Ablauf zunächst mit synthetischen Stimmen erproben. | Der Leitfaden beschreibt Einreichung und Widerruf. Ein Probelauf zeigt, wie Einwand, Enthaltung und veraltete Stimme im Explorer erscheinen. Die Aufnahme der ersten Fachleute ist möglich. |
| 4. Einen externen Einwand bis zum Release begleiten (M5, M9) | Mit einer aufgenommenen Fachperson das erste Paket prüfen. Einen belegten Einwand bearbeiten, die Entscheidung begründen und nach Klärung von Signatur und Tag (E7) einen versionierten Release erstellen. | Von der Verbindung führen Verweise zu Quelle, Einwand, Entscheidung und Release-Diff. Bei fehlendem Quorum bleibt der Fachstatus offen. Zwei unabhängig gepflegte Anwendungen lesen dieselbe Fassung und geben ihren Fachstatus korrekt wieder. |

**Solange Fachleute fehlen**, können die Installations- und Bedienprüfungen, die Quellensichtung und der synthetische Probelauf beginnen. Die externe Prüfung in Schritt 4 setzt tatsächlich gewonnene Fachleute voraus. Eine Trefferquote für Modellvorschläge braucht zusätzlich Blind-Modus, gekennzeichnete Stimmen (E23) und die im Strang F beschriebene Stichprobe.

**Standards erst bei echtem Bedarf vertiefen.** Die Austausch-, Prüf- und Abfrageformate (JSON-LD, RDF/OWL, SKOS, SHACL, fünf SPARQL-Abfragen, PROV-O, Neo4j-Doppelimport, CPSV-AP/CCCEV, DCAT-AP.de-Katalogentwurf und OpenAPI) sind lokal gegen unabhängige Werkzeuge geprüft. Offen bleiben gespeicherte amtliche XML-Fassungen weiterer Gesetze (`SGB I`, `SGB X`) für datierte Fassungsverläufe, feste Tag-Adressen (`E7`) samt externer Prüfung im DCAT-AP.de-Validator sowie echte fachlich bestätigte Verbindungen, bevor ausführbarer Regelcode (`LegalRuleML`) entsteht. Der [Standardplan](standards-plan.md#order-and-status) dokumentiert jeden Block einzeln.

### Entscheidungen, die etwas aufhalten

| Wofür | Offen |
| --- | --- |
| **Echte Stimmen** | Übergabe der Datei (E14), geprüfter Einwilligungstext (E6), Identität der Fachleute (E4), Ablage und Reihenfolge der Stimmen (E3), Quorum (E5), Eingrenzungen (E13) |
| **Daten-Releases signieren** | Signatur und Tags (E7) |
| **Blind-Modus** | Kennzeichnung blinder Stimmen (E23) |
| **Automatische Browser-Prüfungen** | Werkzeug (E24) |
| **Mehr als drei FIM-Beispiele veröffentlichen** | Rechte an den Angaben aus dem FIM-Portal (E25) |

Alle Einzelheiten stehen unter [Offene Entscheidungen](#offene-entscheidungen).

## Überblick

| Meilenstein | Ergebnis | Hängt ab von | Entscheidungen vorab |
| --- | --- | --- | --- |
| **M0** Fundament | Lizenzen, Vision, Beitragsregeln | – (erledigt) | – |
| **M1** Werkzeug und Austauschformat | npm-Workspace, `schemas/` mit Validierung | M0 | E2, E13 |
| **M2** Kern | `packages/core`: Graphmodell, Prüfprotokoll, Zitationsparser, Sprachprüfung, Stichtagsabfrage | M1 | E15 |
| **M2b** Umstellung | Weitere Anwendungen können den gemeinsam gepflegten Kern nutzen | M2 | E15, E16 |
| **M3** Fachabstimmung | Statusregeln, Enthaltungsregel, Stimmen als Dateien, Fachleute-Register | M1, M2 (Digest) | E3, E5, E13 |
| **M4** Offene Standards | Abbildung auf ELI und LegalDocML.de, PROV-O-Export | M2 | – |
| **M5** Erster Release | `data/releases/0.1.0`: der ganze aktuelle Graph (ursprünglich geplant: nur Mitwirkung) | M2, M3, M4 (ELI-Teil) | E7, E8 (Teilprüfung) |
| **M6** Explorer | `apps/explorer`: erkunden, Belege lesen, abstimmen | M3, M5 | E4, E14, E15 |
| **M7** Referenzanwendung | `apps/reference`: statisch, liest nur einen Release | M3, M5 | – |
| **M8** Rechteprüfung und Datenübernahme | weitere Teile des SGB-II-Graphen, nach dokumentierter Prüfung | M5 | E8 (vollständig) |
| **M9** Erste externe Fachprüfung | ein Vorschlag von außen durchläuft Prüfung und Release; eine zweite, unabhängige Anwendung nutzt den Release | M6, M7, Strang F | E6, E12 |
| **Strang F** Freiwillige Fachleute | Leitfaden, Prüfpakete, Ansprache, Aufnahme, Anerkennung | ab M3, parallel | E6, E10, E11, E12, E14 |

Vor jedem Push werden alle zu veröffentlichenden Commits geprüft (E9).

Querschnittsthemen in jedem Meilenstein: [Datenschutz](#datenschutz), [Sicherheit](#sicherheit), [Barrierefreiheit und Sprachen](#barrierefreiheit-und-sprachen), [Sprachregeln](#sprachregeln).

---

## Voraussetzung: Rechte an den Quellen

Bevor Code oder Daten aus Nachbar-Repositories hierher übernommen werden, braucht jede Quelle eine dokumentierte Erlaubnis. Das ist der häufigste Grund, warum offene Projekte später aufräumen müssen.

| Quelle | Stand der Rechte (geprüft am 28.11.2026) | Folge |
| --- | --- | --- |
| der Ausgangsbestand (Code und Daten) | `package.json`: `UNLICENSED`; `LICENSE`: „not an open-source license“; proprietäre Copyright-Kennzeichnung | Schriftliche Freigabe der Rechteinhaber für Apache-2.0 (Code) und CC BY 4.0 (Daten) vor dem ersten Import (E15). Ohne Freigabe: neu schreiben, nicht kopieren. |
| Ursprüngliche Graph-Oberfläche | Graph-Ansicht am 29.11.2026 unter Apache-2.0 übernommen (Stand `882d1364`, E15) und dort entfernt | übrige Teile (Szenario, Gewichte, Filter je Modell, App-Verweise) bleiben dort |
| Ursprünglicher Prototyp-Export | Zip-`package.json`: MIT; `snapshot/` trägt einen eigenen, restriktiven Hinweis (`snapshot/LICENSE`) | Einzelne Dateien aus `src/` nach Prüfung des Hinweises übernehmen; `snapshot/` nie übernehmen |
| Gesetzestexte | amtliche Werke, frei nach § 5 UrhG | übernehmbar, mit Fundstelle und Quellenstand |
| BA-Weisungen und weitere Texte Dritter | ungeprüft | erst nach Rechteprüfung (M8) |

Die Freigabe wird in `NOTICE` und im jeweiligen Commit-Text festgehalten. Dateikopfzeilen („all rights reserved“) werden beim Import durch den SPDX-Hinweis `Apache-2.0` ersetzt, und zwar nur, wenn die Freigabe vorliegt.

---

## M1 Werkzeug und Austauschformat

**Ziel:** Ein leeres, aber geprüftes Gerüst und ein dokumentiertes Austauschformat, gegen das alles Weitere validiert wird.

**Stand:** Der [Schemaentwurf](../schemas/README.md) enthält alle acht Formate und je ein gültiges und ein ungültiges Beispiel. `npm run validate` prüft Beispiele und Daten. Die Entscheidung E13 steht aus.

**Umfang**

- `package.json` als npm-Workspace (`packages/*`, `apps/*`), `package-lock.json` im Repository, `.nvmrc` (E2).
- TypeScript (strict), Vitest, `ajv` für JSON Schema 2020-12 (`ajv/dist/2020`), `esbuild` für Builds.
- `scripts/validate.mjs` hinter `npm run validate`: prüft `schemas/examples/` und, sobald vorhanden, alles unter `data/`.
- `schemas/` mit diesen Formaten:

| Schema | Beschreibt | Herkunft |
| --- | --- | --- |
| `concept.schema.json` | Begriff mit ID, Bezeichnung, Definition (eigene Beschreibung), Geltungszeitraum | das ursprüngliche Begriffsschema (`label`, `definition`, `validity`); `documentType` entfällt, weil es nur für Briefarten der Anwendung gilt |
| `norm.schema.json` | Norm mit Schlüssel, Fundstelle, amtlicher URL, Quellenstand, ELI-Kennung (optional) | `normen.schema.json` (`t` → Fundstelle, `u` → amtliche URL, `geprueftAm` → Quellenstand, `q` → optionales Gesetzeszitat); `d` (Link auf ein Drittangebot) wird nicht übernommen |
| `relation.schema.json` | Typisierte Verbindung (`s`, `p`, `o`) mit Geltungszeitraum, optionalem Geltungsbereich und Verweis auf Belege | `semantic-graph-relations` (`s`, `p`, `o`, `applicability`); die Bewertungsfelder wandern in `modelAssessment` und `curation` (siehe unten) |
| `evidence.schema.json` | Beleg: Fundstelle, Quellenstand, eigene Beschreibung | **neu.** `semantic-graph-evidence` im Ausgangsbestand enthält Modellnotizen und Sichtungsbegründungen, keine Belege. Belege entstehen aus dem Gesetzestext (siehe M5). |
| `model-assessment.schema.json` | Bewertung durch Sprachmodelle | `semantic-graph-votes` und die Felder `rank`, `validity`, `models`, `t`, `proposedBy` der Relationen; heißt dort „votes“, wird umbenannt |
| `expert-vote.schema.json` | Stimme einer Fachperson | neu, siehe [expert-voting.md](expert-voting.md) |
| `expert.schema.json` | Eintrag im Fachleute-Register (pseudonym, feste Auswahlwerte) | neu |
| `release-manifest.schema.json` | Inhalt, Prüfsummen und Änderungen eines Releases, mit Formatkennung | neu |

**Herkunft der Bewertungen.** Alle Werte im Ausgangsbestand stammen aus Runden mit Sprachmodell-Agenten. Der Maintainer hat sie gesichtet, ist aber kein Rechtsexperte. Das Austauschformat hält deshalb drei Ebenen getrennt (siehe [expert-voting.md](expert-voting.md#ausgangslage)):

| Im Ausgangsbestand | Im Austauschformat |
| --- | --- |
| `rank: supported`, `models: [...]` (9 Einträge je Verbindung: `ja`, `nein`, `anders: <Beziehung>`, `null` für keine Antwort) | `modelAssessment` (Zählung je Antwortart, Profil, Runde) |
| `validity: agreed` oder `disputed` | `modelAssessment.agreement`: Uneinigkeit **der Modelle**, nie ein Fachstatus |
| `t` (gewichteter Wert, laut Ausgangsbestand keine Wahrscheinlichkeit) | `modelAssessment.score` |
| Modellband `verified` (≥ 0,85) | `model_high` |
| `proposedBy` | `modelAssessment.proposedBy` (Herkunft des Vorschlags) |
| `rank: reviewed` | `curation: { by: "maintainer", on: "…" }`, keine Fachprüfung |
| – | `expertStatus`, immer berechnet aus `data/votes/`, zu Beginn „offen“ |

**Begriffe.** *Quellenstand* ist der Tag, an dem der Text einer Fundstelle gegen die amtliche Quelle gelesen wurde (bei Normen im Ausgangsbestand: `geprueftAm`). *knownAt* ist der Stand des ganzen Graphen oder Releases. Beide werden nicht gleichgesetzt.

**IDs.** Die `id` einer Verbindung leitet sich aus `s`, `p` und `o` ab, nicht aus Geltungszeitraum, Geltungsbereich oder Belegen. Ändern sich Letztere, bleibt es dieselbe Verbindung, und Stimmen darauf werden **veraltet** (Digest) statt verwaist. Bestehende `ledger:`-IDs aus dem Ausgangsbestand bleiben als `legacyId` erhalten, damit Verweise zurückverfolgbar sind.

**Beispiel: eine Verbindung im Austauschformat** (Beleg neu aus dem Gesetzestext)

```json
{
  "id": "rel:sha256:3f9c…",
  "legacyId": "ledger:35f56e67…",
  "s": "concept:CONCEPT_SGB2_VERSAGUNG_ENTZIEHUNG_MITWIRKUNG",
  "p": "requires",
  "o": "concept:CONCEPT_SGB2_HINWEIS_VERSAGUNG_FOLGEN",
  "origin": "imported",
  "applicability": { "mode": "open_ended", "from": "2005-01-01" },
  "evidence": [
    {
      "fundstelle": "§ 66 Abs. 3 SGB I",
      "quellenstand": "2026-11-23",
      "note": "Versagung oder Entziehung erst nach schriftlichem Hinweis und angemessener Frist."
    }
  ]
}
```

Eine [Modellbewertung](../schemas/examples/model-assessment.valid.json) verweist über `relationId` auf die Verbindung. Der Fachstatus steht im Release in einer abgeleiteten Datei (siehe M5). Eine Verbindung mit `rank: reviewed` im Ausgangsbestand trüge zusätzlich `curation` (nur Sichtung, keine Fachprüfung). Das Beispiel zeigt die Form; die Beleg-Fundstelle ist von Hand aus dem Gesetzestext verfasst, weil Verbindungen im Ausgangsbestand heute keine Belege tragen. Die IDs in diesem Dokument sind Beispiele. Verbindliche IDs entstehen beim Import aus dem Ausgangsbestand.

**Beispiel: Validierung auf der Kommandozeile** (geplante Befehle)

```sh
npm run validate                 # schemas/examples/ und alle Dateien unter data/ gegen schemas/
npm run validate -- data/votes   # nur Stimmen
```

```text
✗ data/votes/2026/vote-01J….json
  /citation/quellenstand: must match pattern "^\d{4}-\d{2}-\d{2}$" (got "Nov 2026")
```

**Fertig, wenn:** `npm test` und `npm run validate` laufen offline grün; jedes Schema hat mindestens ein gültiges und ein ungültiges Beispiel als Test; die Befehle stehen in [AGENTS.md](../AGENTS.md#checks).

**Commits (Vorschlag):** `chore: add npm workspace and TypeScript/Vitest config`, `feat(schema): add exchange format`, `test(schema): add valid and invalid examples`.

---

## M2 Kern

**Ziel:** `packages/core` enthält die Logik aus dem Ausgangsbestand, **ohne** eingebaute Daten. Daten kommen als Parameter herein.

**Stand 28.11.2026:** Der Kern in `packages/core` (`@mappingthelaw/core`, privat) enthält die Graph- und Editionslogik, das Prüfprotokoll mit Drifterkennung und Weitergabe, den Zitationsparser, die Sprachprüfung und die Stichtagsabfrage. Normtabellen, Begriffs-Zusammenführungen und Zuordnungen zu Nutzungspfaden werden übergeben. Tests mit synthetischen Daten sichern das Verhalten, und ein Grenztest prüft die Abhängigkeiten des Kerns. Der Gleichheitsnachweis mit dem vollständigen Datenbestand gehört zur Umstellung in M2b. Zwei Tests halten das Verhalten des Parsers fest. Bereiche wie „§§ 60–67“ lassen Paragraphen mit Buchstaben (§ 65a) aus, und Artikel („Art. 13 DSGVO“) werden nicht erkannt.

**Voraussetzung:** Freigabe der Quelle (E15, siehe [oben](#voraussetzung-rechte-an-den-quellen)).

**Warum der Umbau nötig ist:** Fünf Module im ursprünglichen Graphcode importieren JSON aus `content/` direkt: `plainWords`, `conceptIdentity`, `conceptTable`, `graphTables` und `appGraph`. Die übrigen Kernmodule nennen `content/`-Pfade nur in Kommentaren und sind schon rein. Im Kern dürfen nur Funktionen stehen, die Daten übergeben bekommen, sonst stünden Daten vor ihrer Rechteprüfung im Repository. Das Muster, an einem echten Modul:

**Vorher (im Ausgangsbestand, `conceptIdentity.ts`):**

```ts
import raw from "../../content/semantic/merges.json" with { type: "json" };
const survivors = mergeSurvivors((raw as { merges: ConceptMerge[] }).merges);
export function canonicalConceptId(id: string): string {
  return survivors.get(id) ?? id;
}
```

**Nachher (in `packages/core`):**

```ts
import type { ConceptMerge } from './types.js';
export function conceptIdentity(merges: readonly ConceptMerge[]) {
  const survivors = mergeSurvivors(merges);
  return { canonicalConceptId: (id: string) => survivors.get(id) ?? id };
}
```

**Umfang.** Die Reihenfolge richtet sich nach Abhängigkeiten, nicht nach Verzeichnissen: `voteCost` importiert `trust/hash`, `trust/propagation` importiert `knowledge/semanticRelations`.

1. Graphmodell und Editionen (`graphEdition`, `evidenceGate`, `weightedTruth`, `semanticWorklist`, `semanticImpact`, `voteCost` mit ihren Abhängigkeiten).
2. Prüfprotokoll (`src/trust`: Datensätze, Hash, Drift, Weitergabe).
3. Zitationsparser (`src/citations/normParser`) und Prüfung auf Versprechenswörter (`src/sprache`).
4. Stichtagsabfrage `relationsAt(release, datum)`: welche Verbindungen an einem Tag gelten. `applicability.mode` kennt im Ausgangsbestand vier Werte: `atemporal` (gilt unabhängig von der Zeit), `open_ended`, `bounded` und `unspecified` (Zeitraum nicht erfasst). Das Ergebnis ist dreiwertig: gilt, gilt nicht, **unbekannt**. „Unbekannt“ wird weder als „gilt“ noch als „gilt nicht“ ausgegeben. Grenzen sind beidseitig eingeschlossen und getestet.

**Reihenfolge innerhalb von M2 und M2b:** Zuerst wird 1:1 übernommen, dann folgt die Umstellung (M2b) mit Gleichheitsnachweis. Die gewollten Verhaltensänderungen unten kommen **danach**, sonst bricht sie den Nachweis; bis dahin entstehen sie als zusätzliche Funktionen neben den übernommenen.

App-spezifische Module (`appGraph`, `plainWords`, `conceptTable`, `graphTables`, `conceptIdentity` in seiner heutigen Form) bleiben im Ausgangsbestand oder in der jeweiligen Anwendung. Der Test `boundary.test.ts` aus dem Ausgangsbestand (keine DOM-, Netzwerk- oder Node-Zugriffe im Kern) wird mitgenommen.

**Beispiel: Zitationsparser**

```ts
parseNormTitle('§ 59 SGB II i. V. m. § 309 Abs. 2 SGB III');
// → [ { law: 'SGB II',  paragraph: '59' },
//     { law: 'SGB III', paragraph: '309', absatz: '2' } ]
parseNormTitle('§§ 60–67 SGB I');  // → acht Adressen, § 60 bis § 67 (ohne § 65a)
analyseNormTitle('§ 59 SGB II i. V. m. § 309 Abs. 2 SGB III').chainStarts;
// → [1], die Verknüpfung beginnt bei der zweiten Adresse
analyseNormTitle('Art. 13 DSGVO').diagnostics;
// → [{ kind: 'unsupported', start: 0, end: 13, quote: 'Art. 13 DSGVO' }]
```

`parseNormTitle` liefert weiterhin die Adressliste. `analyseNormTitle` liefert zusätzlich die Verknüpfungen und die nicht erfassten Textteile mit Position im Originaltitel. Der Bereich „§§ 60–67“ enthält § 65a nicht. Der Umfang von M5 ist deshalb eine feste Liste.

**Beispiel: Sprachprüfung.** `assertKeinVersprechen` kennt heute unter anderem „garantiert“ und „rechtssicher“ und lässt „in der Regel“ zu. „immer“ ist nicht erfasst; eine Aufnahme (ebenfalls nach M2b) braucht Wortgrenzen und Tests, damit Wörter wie „nimmer“ oder Zitate nicht fälschlich anschlagen. Die Liste enthält auch „unzulässig“ und „rechtswidrig“: Sie gilt für Texte an Nutzende, nicht für Graphdaten.

**Beispiel: Quelle ändert sich.** Im Ausgangsbestand finden `driftFindings(next, previous)` Quellen, deren amtlicher Text sich gegenüber dem letzten Snapshot geändert hat (Textprüfsumme, Zitatfragmente), und die Weitergabe (`REVIEW_PROPAGATION`) nennt, welche Begriffe und Verbindungen neu gelesen werden sollten. Beides ist beratend und ändert keine Verbindung. **Neu in M3:** Hat ein Maintainer die Belege einer betroffenen Verbindung neu gelesen und den Quellenstand angehoben, ändert sich ihr Digest, und alle Stimmen darauf sind veraltet. Ohne angehobenen Quellenstand bleiben Stimmen gültig, auch wenn sich der Gesetzestext geändert hat. Die Drift-Prüfung ist deshalb Pflichtschritt vor jedem Release.

**Fertig, wenn:** Tests aus dem Ausgangsbestand laufen mit synthetischen Fixtures unter `packages/core/test/fixtures/`; kein Import aus `data/` oder einem Nachbar-Repository; jeder Import-Commit nennt seine Quelle:

```text
feat(core): import trust ledger and drift detection

Source: <repository>@<sha>, src/trust/
Permission: <Verweis auf die Freigabe, E15>
Data imports replaced by parameters; tests use synthetic fixtures.
```

---

## M2b Umstellung: Mapping the Law als gemeinsamer Kern

**Stand 29.11.2026:** Die Schritte 1 bis 3 sind abgeschlossen: Der Gleichheitsnachweis war erfolgreich, der Ausgangsbestand nutzt den Kern, und die doppelten Module sind gelöscht. Dazu kam die Graph-Ansicht: Externe Graph-Oberflächen und der Explorer nutzen dieselben Pakete. Die Tests der privaten Nutzer laufen bisher einzeln, noch nicht über das Skript aus Schritt 4. Es fehlen außerdem feste Versionen (5), Daten aus Releases (6, nach M8) und die Pakete auf npm (7).

**Ziel:** Es gibt nur noch **eine** Graph-Engine. Sie liegt in diesem Repository. Die privaten Repositories des Maintainers (der Ausgangsbestand und die Anwendungen, die ihn nutzen) beziehen sie von hier. Der Ausgangsbestand wird schlanker: Dort bleiben Forschung, Modellrunden und Daten vor der Rechteprüfung.

```text
            Mapping the Law (öffentlich)
     Kern · Schemas · Fachabstimmung · Daten-Releases
                     │  wird genutzt von (nur in diese Richtung)
                     ▼
     Ausgangsbestand
     Modellrunden, Recherche, nicht geprüfte Daten;
     reicht den Kern an die Anwendungen weiter
          │                 │                 │
     Anwendung A       Anwendung B       Anwendung C
```

**Regel:** Mapping the Law hat nie einen Laufzeit- oder Build-Verweis auf ein privates Repository. Die einmalige Übernahme in M2 ist eine Kopie mit Quellenangabe und Freigabe (E15), kein Verweis. Fehler in der Engine werden zuerst hier behoben, nicht in einer privaten Kopie.

**Schritte**

1. **Gleichheitsnachweis vor dem Umzug.** Die wichtigsten Funktionen der Engine im Ausgangsbestand laufen auf den heutigen Daten; jedes Ergebnis wird mit Prüfsumme festgehalten. Nach der Umstellung müssen dieselben Eingaben dieselben Prüfsummen ergeben.

   ```text
   parity/graphEdition.sha256   9c1e…  ✓ gleich
   parity/trustDrift.sha256     41ab…  ✓ gleich
   parity/semanticImpact.sha256 77d0…  ✗ abweichend → Umstellung angehalten
   ```

2. **Grenzprüfung als Test.** Ein Test in diesem Repository schlägt fehl, sobald eine Datei aus einem Nachbar-Repository importiert oder private Pfade und Namen enthält. Er ergänzt den Scan vor jedem Push.
3. **Umschalten.** Der Ausgangsbestand bindet `packages/core` per `file:`-Verweis ein und reicht dessen Exporte unter den bisherigen Namen weiter. Die Anwendungen ändern zunächst keine Zeile; der doppelte Code im Ausgangsbestand wird gelöscht.
4. **Prüfung der Nutzer bleibt privat.** Ein Skript, das diesen Kern baut und danach die Tests aller privaten Nutzer laufen lässt, liegt im privaten Repository, weil es dessen Namen und Pfade kennt. Eine Änderung am Kern kommt erst auf `main`, wenn dieses Skript grün ist.
5. **Zwei Versionsreihen.** Der Kern hat eigene Versionen (`core 0.x`, SemVer), die Daten eigene Releases (`data-v0.1.0`). Anwendungen binden einen **festen** Daten-Release mit Prüfsummen ein, nie „den neuesten“. So ändert sich, was eine App zeigt, nur durch eine bewusste Aktualisierung.

   ```json
   { "mappingthelaw": { "core": "0.3.1", "data": "0.2.0", "dataSha256": "e5f0…" } }
   ```

6. **Daten aus Releases, erst ab M8.** Anwendungen lesen Graph-Daten aus einem Daten-Release statt aus dem Ausgangsbestand. Release 0.1.0 enthält zwar bereits alle 668 Verbindungen und Modellzählungen, noch nicht aber die weitergehenden Freitext-, Weisungs- und Prüfprotokollbestände, die manche privaten Anwendungen benötigen. Der vollständige Wechsel der Daten folgt deshalb erst, wenn M8 diese Bestände geprüft und freigegeben hat. Bis dahin liefert der Ausgangsbestand dort die Zusatzdaten, während der gemeinsame Kern und die Ansichtsbausteine von hier kommen. Jede Anwendung, auch die des Maintainers, nutzt veröffentlichte Releases ohne Vorrecht.
7. **Später:** den Kern auf npm veröffentlichen, damit externe Teams ihn ohne den Workspace nutzen können.

**Fertig, wenn:** Gleichheitsnachweis grün, Grenzprüfung grün, alle privaten Nutzer bestehen ihre Tests mit dem Kern aus diesem Repository, und der Ausgangsbestand enthält keine Kopie der Engine mehr. Die Daten-Umstellung (Schritt 6) ist ein eigener Abschluss nach M8.

**Hinweis:** Die Schritte 1 und 3 ändern ein privates Repository. Das braucht jeweils Félix' ausdrückliche Zustimmung (siehe [AGENTS.md](../AGENTS.md#sources-inside-the-workspace-read-only-unless-félix-says-otherwise)).

---

## M3 Fachabstimmung

**Ziel:** Fachleute können einzelne Verbindungen prüfen. Der Status wird deterministisch aus Stimmen-Dateien berechnet. Details: [expert-voting.md](expert-voting.md).

**Stand:** Der Kern prüft und zählt Fachstimmen mit eingespeister Historienreihenfolge. Der Entwurf des Dateispeichers prüft einen übergebenen Satz von Dateien und Referenzen. Ein Git-Adapter ermittelt die Folge auf dem First-Parent-Pfad, auch für Stimmen aus gemergten Zweigen. `shouldAbstain` prüft Fachstatus und Digest der aktuellen Fassung. Tests behandeln Korrekturen von Fundstelle und Quellenstand, Einwände, Enthaltungen und die vorgeschlagene Rollenregel. Die Parameter bilden den Entwurf E5 ab. `npm run votes:check` prüft den Dateispeicher samt Schemas. Die verbindlichen Entscheidungen stehen aus.

**Umfang**

- Statusregeln aus dem AI-Studio-Zweig `open-source` (`src/lib/voting/expertVoting.ts`, 9 Tests), angepasst:
  - Digest: SHA-256 über kanonisches JSON (RFC 8785) statt FNV-1a. Der Prototyp hasht nur `s`, `p`, `o` und Geltungszeitraum. Neu hinzu kommen Fundstelle und Quellenstand jedes Belegs sowie, falls E13 es einführt, der Geltungsbereich.
  - Reihenfolge nach Position in der Git-Historie (First-Parent), nicht nach einem vom Client gesetzten Zeitstempel und nicht nach Commit-Zeit, die sich bei Rebase oder Cherry-Pick ändert. Im Release wird die Reihenfolge als laufende Nummer festgehalten.
  - Quorum und Rollenvielfalt nach Entscheidung E5 (der Prototyp rechnet mit Quorum 2 und ohne Rollenregel).
  - Fehlende Rollenvielfalt ergibt „Noch offen“, nicht „Strittig“.
- Stimmen als Dateien unter `data/votes/` (Idee aus der AI-Studio-Remix-Version), validiert gegen `expert-vote.schema.json`.
- Fachleute-Register `data/experts/` nur mit Pseudonym, Rolle und Prüfvermerk. Rolle und Interessenkonflikt sind feste Auswahlwerte, kein Freitext: Ein freier Text über die eigene Stelle kann ein Pseudonym verraten.
- Prüfung auf Falldaten in Freitext (BG-Nummer, Kundennummer, Geburtsdatum, Anschrift).
- Die fünf Status mit ihren technischen Namen: `offen`, `fachlich_bestaetigt`, `fachlich_abgelehnt`, `korrektur_vorgeschlagen`, `strittig`.
- Enthaltungsregel `shouldAbstain(relation, tally)`: Eine Anwendung beantwortet nur, wenn der Status `fachlich_bestaetigt` ist. Bei jedem anderen Status enthält sie sich und nennt einen Grund-Code und einen deutschen Satz ohne Versprechenswörter. Veraltete Stimmen zählen nie, sie sind also kein eigener Fall.

**Beispiel: Ablauf an einer Verbindung** (Quorum 3, Mehrheit 2/3, mindestens 2 Rollen: Vorschlag E5)

| Schritt | Ereignis | Status |
| --- | --- | --- |
| 1 | Verbindung „Versagung *requires* schriftlicher Hinweis“ wird veröffentlicht | Noch offen |
| 2 | `exp-7f3a` (Sozialberatung, geprüft) stimmt zu | Noch offen (1 Stimme) |
| 3 | `exp-c21e` (Anwaltschaft, geprüft) stimmt zu | Noch offen (2 Stimmen, Quorum 3) |
| 4 | `exp-0b9d` (Wissenschaft, geprüft) grenzt ein: „und angemessene Frist, § 66 Abs. 3 SGB I, Stand 2026-11-23“ | Strittig, beide Positionen sichtbar |
| 5 | Maintainer übernimmt die Eingrenzung (Geltungsbereich oder Belege ändern sich, der Digest ändert sich) | alle drei Stimmen veraltet → Noch offen |
| 6 | Drei neue Stimmen aus mindestens zwei Rollen stimmen auf die geänderte Verbindung zu | Fachlich bestätigt |

**Fertig, wenn:** Tests decken mindestens ab: Belegpflicht je Einwand, veraltete Stimmen (auch bei geänderter Fundstelle), ungeprüfte Hinweise, Streitfall trotz Mehrheit, Rollenvielfalt (fehlend → offen), Enthaltungen, letzte Stimme je Person nach Historienreihenfolge, Falldaten-Fund im Kommentar; außerdem jede Zeile der Beispieltabellen in [expert-voting.md](expert-voting.md#beispiele).

---

## M4 Offene Standards

Der [Standardsplan](standards-plan.md) begründet die Auswahl. Für § 59 SGB II wurden Gesetz, Fassung und Elementkennung `art-z59` an der gespeicherten amtlichen XML-Datei geprüft. Die Demo zeigt diesen ergänzenden Quellenlink. Die Geltung am Quellenstichtag bleibt offen.

**Ziel:** Normverweise sind maschinenlesbar mit amtlichen Kennungen verknüpft, und das Prüfprotokoll lässt sich in einem gängigen Vokabular exportieren.

**Stand 01.12.2026:** Aus M4 ist ein vollständiger, einzeln getesteter Satz offener Schnittstellen gewachsen (Einzelseiten in [docs/README.md](README.md), Übersicht in [standards-plan.md](standards-plan.md)). `@mappingthelaw/legaldocml`, `@mappingthelaw/eli` und `@mappingthelaw/neuris` lösen im lokalen SGB-II-Pilot 71 von 186 Normen ohne Mehrdeutigkeit auf; Release 0.1.0 selbst bleibt unverändert auf `unresolved`, bis die übrigen Gesetze und Rechtefragen geklärt sind. `@mappingthelaw/prov` (`npm run export:prov -- <Release-Ordner>`) schreibt Stimmen und Datensätze des Prüfprotokolls deterministisch als W3C-PROV-O-Turtle, prüft die Manifest-Prüfsummen gegen die Git-Historie und gibt keine Freitexte der Fachleute aus. Der Namensraum `https://mappingthelaw.org/` dient als Platzhalter, solange das Projekt keine eigene Domain hat.

**Umfang**

- Abbildung von Normschlüsseln auf **ELI** (European Legislation Identifier) und **LegalDocML.de**, das deutsche Profil von Akoma Ntoso, wie es das Rechtsinformationsportal des Bundes verwendet. Ausgangspunkt ist die ELI/Akoma-Ntoso-Bibliothek aus der AI-Studio-Remix-Version (`src/lib/akoma`, laut `package.json` MIT), mit ihren Tests. Die Aufgabe A4 prüft zuerst, welche Form das Portal tatsächlich verwendet.
- Export des Prüfprotokolls nach **W3C PROV-O** (wer hat wann auf welcher Quelle was bewertet).
- Optional: Export als Neo4j-CSV oder OpenAPI-Beschreibung für Nachnutzer.

**Beispiel: Normverweis im Mitwirkungspaket**

```json
{
  "key": "sgb1_66",
  "fundstelle": "§ 66 SGB I",
  "eli": "unresolved",
  "url": "https://www.gesetze-im-internet.de/sgb_1/__66.html",
  "quellenstand": "2026-11-23"
}
```

**Beispiel: PROV-O-Ausschnitt (Turtle)**

```turtle
@prefix : <https://mappingthelaw.org/id/> .
@prefix prov: <http://www.w3.org/ns/prov#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

:vote-01J9 a prov:Entity ;
  prov:wasAttributedTo :exp-0b9d ;
  prov:wasDerivedFrom :norm-sgb1-66-2026-11-23 ;
  prov:generatedAtTime "2026-11-28T13:03:25Z"^^xsd:dateTime .
```

(Die Domain ist ein Platzhalter wie in den Schemas.) Da die Zeit einer Stimme die Git-Reihenfolge und nicht ein Zeitstempel ist, nimmt der Export als `generatedAtTime` die Commit-Zeit des Stimmen-Commits und kennzeichnet sie als Angabe des Maintainers.

**Fertig, wenn:** ELI-Kennungen für die feste Normliste des Beispiel-Releases (`sgb1_60` bis `sgb1_67` und `sgb1_65a`) aufgelöst oder als `unresolved` markiert sind; der Export ist deterministisch (gleiche Eingabe, gleiche Ausgabe, Test mit Prüfsumme). Der Eintrag in die Normdateien von Release 0.1.0 erfolgt in M5.

---

## M5 Erster Beispiel-Release

**Stand 02.12.2026:** Release [0.2.0](../data/releases/0.2.0/) ergänzt Gesetzeswortlaut, Zitatabgleich und Modell-Gegenproben. Die [Release-Prüfung](../data/reviews/release-0.2.0/README.md) dokumentiert Herkunft, Nachbau und offene Punkte.

**Stand 28.11.2026:** Release [0.1.0](../data/releases/0.1.0/) enthält nach Entscheidung des Maintainers den **gesamten** aktuellen Graphen (262 Begriffe, 186 Normen, 668 Verbindungen), nicht nur das Mitwirkungspaket; das bleibt das kleine Beispiel in der Demo. Belege: Fundstellen, die Modelle für eine Verbindung genannt haben (`model_cited`, 234 Verbindungen), sonst die Normen der Begriffe (`concept_norm`), jeweils mit `evidenceStatus: ausstehend`. Offen bis zum Abschluss: ELI-Kennungen (`unresolved`), signierter Tag (E7), Teilprüfung der Rechte (E8).

**Ziel:** Ein kleiner, rechtlich unbedenklicher Release, den jede Anwendung einbinden kann.

**Inhalt:** Mitwirkungspflichten nach §§ 60–67 und § 65a SGB I (feste Normliste). Normverweise, eigene Beschreibungen und Verbindungen.

**Herkunft der Verbindungen.** Der Ausgangsbestand enthält nur für einen Teil dieser Verbindungen Modellbewertungen, und keine Verbindung dort trägt einen Beleg. Deshalb gibt es zwei Arten, die in den Daten unterscheidbar bleiben (`origin`):

| `origin` | Bedeutung | Modellbewertung |
| --- | --- | --- |
| `imported` | Verbindung stammt aus dem Ausgangsbestand | nur als Zählung je Verbindung („8 von 8 antwortenden Modellen stimmen zu, 9 gefragt“), **ohne** Modelltexte, Zitate oder Datensätze aus dem Prüfprotokoll, solange M8 nicht abgeschlossen ist; Voraussetzung ist die Teilprüfung nach E8 |
| `authored` | neu aus dem Gesetzestext formuliert | keine; die Oberfläche zeigt „nicht von Modellen bewertet“ |

Belege (Fundstelle und Quellenstand) werden in beiden Fällen neu aus dem amtlichen Gesetzestext verfasst. Der Fachstatus aller Verbindungen ist „offen“: Dieser Release ist das erste Prüfpaket für Freiwillige.

**Beispiel: Verbindungen im Release** (didaktisch; ob und in welcher Form der Ausgangsbestand sie enthält, klären die Aufgaben A8 und C1)

| Von | Beziehung | Zu | Beleg |
| --- | --- | --- | --- |
| Antrag auf Sozialleistung | `triggers` | Pflicht zur Angabe von Tatsachen | § 60 Abs. 1 SGB I |
| Pflicht zur Angabe von Tatsachen | `limited_by` | Grenzen der Mitwirkung | § 65 SGB I |
| Versagung wegen fehlender Mitwirkung | `requires` | schriftlicher Hinweis auf die Folgen | § 66 Abs. 3 SGB I |
| Versagung wegen fehlender Mitwirkung | `requires` | angemessene Frist | § 66 Abs. 3 SGB I |
| Nachgeholte Mitwirkung | `enables` | nachträgliche Leistung (Ermessen) | § 67 SGB I |

**Ein Release ist in sich geschlossen.** Anwendungen sollen den Fachstatus ohne Git und ohne `data/votes/` berechnen können. Der Release enthält deshalb Stimmen und Fachleute-Register des Standes, jede Stimme mit laufender Nummer:

```text
data/releases/0.1.0/
  manifest.json            Inhalt, Prüfsummen, Formatkennung
  concepts.json  norms.json  relations.json
  model-assessments.json   nur Zählungen
  experts.json  expert-votes.json   in 0.1.0 leer
  expert-status.json       abgeleitet, jederzeit aus den Dateien neu berechenbar
  CHANGELOG.md  diff-from-none.json  RIGHTS.md
```

**Beispiel: Release-Manifest**

```json
{
  "format": "mapping-the-law-release-v1",
  "release": "0.1.0",
  "domain": "sgb1-mitwirkung",
  "knownAt": "2026-11-23",
  "license": "CC-BY-4.0",
  "counts": { "concepts": 12, "norms": 9, "relations": 19, "expertVotes": 0 },
  "files": {
    "concepts.json": "sha256:…",
    "norms.json": "sha256:…",
    "relations.json": "sha256:…",
    "model-assessments.json": "sha256:…",
    "experts.json": "sha256:…",
    "expert-votes.json": "sha256:…",
    "expert-status.json": "sha256:…",
    "CHANGELOG.md": "sha256:…",
    "RIGHTS.md": "sha256:…",
    "diff-from-none.json": "sha256:…"
  },
  "derived": ["expert-status.json"],
  "changes": "CHANGELOG.md",
  "diff": "diff-from-none.json"
}
```

**Beispiel: maschinenlesbarer Diff zwischen zwei Releases**

```json
{
  "from": "0.1.0",
  "to": "0.2.0",
  "added": ["rel:sha256:a1…"],
  "removed": [],
  "changed": [
    { "id": "rel:sha256:3f…", "field": "applicability.until", "before": null, "after": "2027-06-30" }
  ],
  "staleVotes": ["vote-01J9…"]
}
```

**Beispiel: Nutzung in einer Anwendung, mit Enthaltung**

```ts
const decision = shouldAbstain(relation, release.assessment(relation.id));
if (decision.abstain) {
  return { show: false, reason: decision.reason, message: decision.message };
}
return { show: true, relation };
```

**Vor dem Tag:** Drift-Prüfung der Quellen (siehe M2), Falldaten-Scan über alle Dateien, Scan der zu veröffentlichenden Commits.

**Fertig, wenn:** Der Release validiert gegen alle Schemas; Prüfsummen stimmen; die Normen tragen ihre ELI-Kennung oder `unresolved`; der Release ist als Git-Tag `data-v0.1.0` angelegt (signiert nach Entscheidung E7); Rechtevermerk in `data/releases/0.1.0/RIGHTS.md`.

---

## M6 Explorer

**Ziel:** Fachleute und Entwicklerteams können den Graphen erkunden, Belege lesen und abstimmen.

**Stand 02.12.2026:** Der Explorer lädt 0.2.0 und zeigt Wortlaut sowie Belege bei Normen und Verbindungen.

**Stand 29.11.2026:** Die Graph-Ansicht ist als kleine Pakete unter Apache-2.0 verfügbar. `apps/explorer` zeigt damit Release 0.1.0 (alle 668 Verbindungen, auch die zu Normen): Suche, Beziehungsart, Stichtag, Einzelansicht, Liste für Tastatur und Screenreader, Belege, Modellergebnis und Fachstatus in getrennten Zeilen. Die Pakete enthalten nur deutsche Texte; Anwendungen können eigene Übersetzungen übergeben. Cytoscape wird erst mit der Graph-Ansicht geladen. Das Formular gibt es in `apps/demo` und `apps/explorer`: Pflichtangaben je Wahl, Erklärung, lesbare Zusammenfassung und Download der Stimmen-Datei, Link zum [Leitfaden](reviewer-guide.md). Fehler stehen direkt am Feld und in einer verlinkten Übersicht. Demo und Explorer sind eine Website: Verbindungen, Begriffe und Normen führen in den Graphen, Verbindungen und Normen aus dem Graphen zurück in die Liste. Ein Test folgt jedem dieser Links. Der Kern prüft die Angaben. Tests zeigen, dass Verbindungs-ID und Digest mit Release 0.1.0 übereinstimmen (429 Verbindungen zwischen Begriffen; `governed_by`-Verbindungen zu Normen haben noch kein Formular). Das Formular dient zum Ausprobieren. Vor echten Stimmen fehlen der Übergabekanal (E14), die Prüfung des Einwilligungstexts (E6) und die Entscheidungen E4 und E5. Offen sind außerdem der Blind-Modus, die Barrierefreiheits- und Budgetprüfung und ein automatisierter End-to-End-Test.

**Grundlage:** die Graph-Oberfläche (Preact, Design-Tokens), nicht die AI-Studio-Oberfläche. Sie ist nach E15 übernommen. Cytoscape wird erst mit der Graph-Ansicht geladen, und es gibt immer eine Liste zur Karte. Prüfungen für Dateigröße, End-to-End-Verhalten und Barrierefreiheit fehlen noch. Alles, was Briefe, Fälle oder Formulare betrifft, bleibt draußen.

**Umfang**

1. Lesen: Suche, Begriff, Verbindungen, Belege, Geltungszeitraum, Modellbewertung und Fachstatus **nebeneinander**, nie zusammengefasst.
2. Abstimmen: Formular mit Pflichtfeldern je Wahl, Hinweis „allgemeine Einschätzung, keine Angaben aus Einzelfällen“, Vorschau der entstehenden Stimmen-Datei.
3. Blind-Modus für Stichproben (Strang F): Die Modellbewertung bleibt bis zur Abgabe ausgeblendet.
4. Einreichen: zunächst als Datei, die ein Maintainer per Pull Request übernimmt (E4); die Übergabe der Datei an den Maintainer läuft über einen nicht öffentlichen Kanal (E14); später über ein Konto.

**Beispiel: Anzeige einer strittigen Verbindung**

```text
Versagung wegen fehlender Mitwirkung → erfordert → schriftlicher Hinweis
Beleg: § 66 Abs. 3 SGB I, Stand 23.11.2026

Modelle:      8 von 8 antwortenden Modellen stimmen zu (keine Fachprüfung)
Fachleute:    Strittig
  2 × Stimmt so            (Sozialberatung, Anwaltschaft)
  1 × Gilt nur eingeschränkt (Wissenschaft): „und angemessene Frist“
               Beleg: § 66 Abs. 3 SGB I, Stand 23.11.2026
```

**Fertig, wenn:** automatisierte Barrierefreiheitsprüfung ohne Fehler und eine manuelle Prüfung mit Tastatur und Screenreader (Ziel WCAG 2.2 AA), Budgetprüfung grün, deutsche Texte vollständig und durch eigene Texte ersetzbar (E21), End-to-End-Test „Stimme abgeben bis Datei-Vorschau“, Test des Blind-Modus.

---

## M7 Referenzanwendung

Die Referenzanwendung lässt sich als einzelne HTML-Datei offline öffnen. Sie zeigt zwei Verbindungen aus Release 0.2.0 und enthält sich bei der Mitwirkungsfrage. Das gekennzeichnete Beispiel „Testdaten“ zeigt eine fiktive Regel zur Abgabe eines Übungsnachweises im Jobcenter, die mit synthetischen Stimmen bestätigt wurde.

**Ziel:** Zeigen, dass ein Release ohne Server, ohne Konto und ohne KI nutzbar ist.

**Umfang:** Die Seite zeigt Verbindungen, Fundstellen und Fachstatus zur Frage „Was muss vor einer Versagung wegen fehlender Mitwirkung passieren?“ Der Kern prüft mit `shouldAbstain`, ob eine fachliche Bestätigung zur Fassung passt. Wenn die Norm im Release unter derselben URL einen neueren Quellenstand führt, zeigt die Seite beide Daten an und hält die Antwort zu dieser Verbindung zurück. Bei Enthaltung verweist die Seite auf Beratungsstellen.

Nach `npm ci` lässt sich die Seite mit diesem Befehl bauen.

```sh
npm run build -w @mappingthelaw/core -w @mappingthelaw/package-text -w @mappingthelaw/reference
```

Dann `apps/reference/dist/index.html` direkt im Browser öffnen. Der Build liest die benötigten Dateien aus dem Release-Ordner und bettet den Auszug und die Gestaltung in die HTML-Datei ein. Die Seite läuft per `file://`; zum Aufrufen der verlinkten amtlichen Texte ist Internet erforderlich.

In der gemeinsamen Website führt die Navigation aus Demo und Graph zur Referenzanwendung unter `/reference/` und von dort zurück. `npm run dev` stellt alle drei Seiten bereit.

Die Tests prüfen alle fünf Fachstatus, fehlenden Fachstatus, geänderte Verbindungen und Quellenstände sowie das fiktive Beispiel mit synthetischen Stimmen.

---

## M8 Rechteprüfung und Datenübernahme

**Ziel:** Weitere Teile des SGB-II-Graphen aus dem Ausgangsbestand veröffentlichen, nachdem ihre Rechte geprüft sind.

**Stand:** Die [Vorprüfung](notes/a5-rights-inventory.md) erfasst die Felder mit Freitext und die Treffer des Musterscans. Die Sichtung der markierten Einträge und die Freigabe einzelner Bestände nach E8 stehen aus.

**Prüfschritte je Datenbestand**

| Bestand | Frage | Ergebnis wird festgehalten in |
| --- | --- | --- |
| `content/semantic` | Enthält er Zitate aus geschützten Werken oder nur eigene Beschreibungen und Normverweise? | `data/RIGHTS.md` |
| `content/trust` | Dürfen Modellausgaben und ihre Zitate unter CC BY 4.0 stehen (auch nach den Bedingungen der Modellanbieter)? Enthalten sie Falldaten? | `data/RIGHTS.md` |
| BA-Weisungen | Nutzungsbedingungen der Bundesagentur für Arbeit; nur Verweise oder auch Text? | `data/RIGHTS.md` |

**Teilprüfung vor M5:** Für die in M5 genutzten Felder (IDs, Beziehungsarten, Bezeichnungen, Modellzählungen) genügt eine vorgezogene, kleinere Prüfung nach demselben Schema; das Ergebnis steht in `data/releases/0.1.0/RIGHTS.md`.

**Vorhandene Bewertungen: was wann veröffentlicht wird.** Alle bisherigen Bewertungen stammen aus Modellrunden oder aus der Sichtung durch den Maintainer. Keine davon wird zu einer Fachstimme. Veröffentlicht wird stufenweise, weil sich Veröffentlichtes kaum zurücknehmen lässt (Zahlen: der Ausgangsbestand, Stand 23.11.2026):

| Bestand | Umfang | Veröffentlichen | Als | Wann |
| --- | --- | --- | --- | --- |
| Modellantworten je Verbindung (`models`: ja, nein, anders) | 668 Verbindungen | ja | `modelAssessment`: Antwort jedes Agenten und Zählung, gekennzeichnet „keine Fachprüfung“ | mit jedem Daten-Release, beginnend mit M5 |
| Bewertungsprofil (Gewichte, Schwellen, Bänder) | je Runde | ja | `docs/model-method.md` (Aufgabe A9) | mit dem ersten Release |
| Sichtung durch den Maintainer (`rank: reviewed`) | 210 Verbindungen | ja | `curation`, keine Stimme | mit den Releases |
| Kandidaten außerhalb des Graphen | 559 | später | eigene Datei „Kandidaten der Modellrunden“ | nach dem Haupt-Graphen |
| Von Modellen abgelehnte oder zurückgestellte Verbindungen | 132 + 88 | später, optional | Transparenz: was die Modelle verworfen haben und warum | nach `docs/model-method.md` |
| Datensätze des Prüfprotokolls mit Begründungen und Zitaten (`content/trust`) | rund 1.500 | erst nach Prüfung | höchstens ohne Zitate | nach A5 und der Prüfung in dieser Tabelle oben |
| Notizen in `semantic-graph-evidence` | 1.385 | nein, nicht direkt | Belege werden neu aus dem Gesetzestext verfasst (siehe M5) | schrittweise |

Zwei Rechtefragen sind zu trennen: die Freigabe durch den Rechteinhaber des Ausgangsbestands (E15, eine einmalige Erklärung) und Inhalte Dritter in den Daten, etwa Zitate aus Kommentaren oder Weisungen, die gefunden und entfernt werden müssen (A5). Modellantworten und Sichtung enthalten keine Inhalte Dritter; sie sind der einfache Teil.

**Beispiel: Rechtevermerk**

```markdown
## content/semantic (Stand 23.11.2026)
- Geprüft am: JJJJ-MM-TT, von: <Rolle>
- Ergebnis: eigene Beschreibungen und Normverweise; 3 Zitate aus Kommentarliteratur entfernt
- Lizenz im Release: CC BY 4.0
```

**Fertig, wenn:** Jeder übernommene Bestand hat einen Rechtevermerk, und der Falldaten-Scan über die zu veröffentlichenden Dateien ist ohne Fund.

---

## M9 Erste externe Fachprüfung

**Ziel:** Die beiden Erfolgskriterien aus der [Vision](vision.md#woran-wir-erfolg-messen) zum ersten Mal erreichen: ein Änderungsvorschlag von außen durchläuft Prüfung und Release (Teil 1), und zwei voneinander unabhängige Anwendungen nutzen denselben Release (Teil 2).

**Beispiel für den Ablauf**

1. Eine Beraterin einer Erwerbsloseninitiative wird nach dem Verfahren in [expert-voting.md](expert-voting.md#prüfung-der-fachleute) geprüft und erhält das Pseudonym `exp-4d2a`.
2. Sie widerspricht im Explorer einer Verbindung mit Beleg.
3. Ein Maintainer reicht die Stimmen-Datei als Pull Request ein. Die Prüfungen laufen lokal.
4. Die Verbindung wird korrigiert, ein späterer Release enthält Änderung, Diff und veraltete Stimmen. **(Teil 1)**
5. Mindestens zwei voneinander unabhängige Anwendungen lesen diesen Release. **(Teil 2)**

**Zu Teil 2:** Die Referenzanwendung (M7) stammt vom Projekt selbst und zählt nicht als unabhängig. „Unabhängig“ heißt hier: andere Verantwortliche, anderer Code. Mindestens eine Anwendung muss deshalb von Dritten kommen. Das ist nicht planbar; es wird angestrebt, aber nicht zugesagt, und Teil 1 kann ohne Teil 2 erreicht werden.

---

## Strang F: Freiwillige Fachleute

Ohne Freiwillige bleibt jede Verbindung „offen“, auch wenn die Modelle sich einig sind. Dieser Strang läuft ab M3 neben den Meilensteinen her. Er braucht weniger Code als Zeit und Vertrauen.

Der [Leitfaden für die erste Prüfung](reviewer-guide.md) ist als Entwurf verfügbar. Er enthält drei Übungen zur Mitwirkung mit amtlichen Belegen.

**Ausgangspunkt:** Fachleute beginnen nicht bei null. Die Modellrunden haben einen weit entwickelten Entwurf geliefert: Bei 600 von 668 Verbindungen stimmen alle antwortenden Modelle zu, bei 580 davon haben mindestens drei Modelle geantwortet (Stand 23.11.2026; Zustimmung aus einer Nachbarfrage mitgezählt, siehe [Methode](model-method.md#2-die-gewichtete-fassung)). Das ist ein Hinweis, kein Beweis, und es sagt nichts darüber, wie oft der Entwurf stimmt. Das zeigt erst die Trefferquote (siehe Messgrößen). Die Prüfpakete nutzen die Vorarbeit trotzdem: zuerst die 89 Verbindungen, bei denen Modelle uneinig sind (68) oder der Ausgangsbestand selbst Uneinigkeit markiert (29, davon 8 unter den 68), dann eine Zufallsstichprobe der übrigen.

**Rechenbeispiel: Wie viel Prüfzeit braucht der Graph?** Annahmen: 10 Fachleute, je 10 Prüfungen im Monat, 15 Minuten je Prüfung, 3 Stimmen je Verbindung (Quorum nach Vorschlag E5). Das ergibt 100 Prüfungen im Monat und 2,5 Stunden je Person und Monat.

| Umfang | Prüfungen (× 3) | Dauer bei 100 im Monat | Prüfzeit gesamt |
| --- | --- | --- | --- |
| Paket „Uneinigkeit“: 89 Verbindungen | 267 | knapp 3 Monate | rund 67 Stunden |
| Ganzer Graph: 668 Verbindungen | 2.004 | rund 20 Monate | rund 501 Stunden |
| zum Vergleich: ganzer Graph mit 2 Stimmen | 1.336 | rund 13 Monate | rund 334 Stunden |

Mit zehn Freiwilligen sind die schwachen Stellen des Graphen also nach knapp drei Monaten geprüft. Die Rechnung ist eine Modellannahme: Sie setzt gleichmäßige Beteiligung voraus und rechnet weder übersprungene Verbindungen („Nicht mein Fachgebiet“) noch neue Verbindungen oder erneute Prüfungen nach Gesetzesänderungen ein. Schwierige Rechtsfragen brauchen deutlich länger. Als kleiner Rechner auf der Projektseite kann sie Freiwilligen zeigen, was ihr Beitrag bewirkt.

**Grundsätze**

- **Kleine Aufträge.** Eine Prüfung dauert wenige Minuten: eine Verbindung, ihr Beleg, eine Wahl.
- **Klare Erwartung.** Gefragt ist eine allgemeine Einschätzung, keine Begutachtung und keine Haftung für Einzelfälle.
- **Respekt vor der Zeit.** Niemand wird gedrängt; Abbrechen und Pausieren sind jederzeit möglich.
- **Sichtbare Wirkung.** Jede Stimme fließt erkennbar in den nächsten Release ein.

**Schritte**

| Schritt | Ergebnis | Beispiel |
| --- | --- | --- |
| F1 Leitfaden für Prüfende | `docs/reviewer-guide.md`: was eine Verbindung ist, wie man in fünf Minuten prüft, Beispiele für gute Einwände | „Stimmt nur eingeschränkt: gilt erst nach schriftlichem Hinweis, § 66 Abs. 3 SGB I, Stand 23.11.2026“ |
| F2 Prüfpakete | Pakete von 10–20 Verbindungen zu einem Thema. Reihenfolge: zuerst, wo Modelle uneinig waren (`models`, `validity`), dann nach Vernetzung im Graphen (`weightedPageRank` aus `graphMetrics`). `voteCost` und `semanticImpact` eignen sich dafür nicht: Sie beschreiben die Folgekosten einer Änderung und die Auswirkung einer geänderten Quelle. | „Paket Mitwirkung 1: 15 Verbindungen, ca. 45 Minuten“ |
| F3 Ansprache | Liste der Zielgruppen und ein kurzer Einladungstext | Sozialberatungsstellen und Erwerbsloseninitiativen, Fachanwältinnen und Fachanwälte für Sozialrecht, Lehrstühle und Law Clinics mit Sozialrecht, Wohlfahrtsverbände |
| F4 Aufnahme | Ablauf: Einladung → [Erklärung zur Stimme](expert-voting.md#erklärung-zur-stimme-entwurf-wird-fachlich-geprüft) → Prüfung der Fachperson → Pseudonym → erstes Paket | Prüfung nach Vier-Augen-Prinzip, sobald es zwei Maintainer gibt (E12) |
| F5 Anerkennung | Nennung in `CONTRIBUTORS.md` und in Release-Notizen, nur auf Wunsch mit Namen | „Ein späterer Release: geprüft von 4 Fachleuten aus 3 Rollen“ |
| F6 Rückmeldung | Prüfende sehen, was aus ihren Einwänden wurde | „Ihr Einwand zu § 66 SGB I wurde übernommen und ist im Release-Diff verlinkt“ |

**Messgrößen**

- Anzahl geprüfter Fachleute und ihre Rollen.
- Anteil der Verbindungen mit Fachstatus ungleich „offen“, je Paket.
- Zeit von einem Einwand bis zum Release, der ihn bearbeitet.
- Wie oft Fachleute und Modelle übereinstimmen. Diese Zahl zeigt, wo die Modellrunden verlässlich sind und wo nicht, und verbessert die nächsten Runden.
- **Rückkopplung in die Modellrunden (Idee, an Bedingungen geknüpft):** Modellrunden liefern ihre Vorschläge im selben öffentlichen Format wie alle anderen Beitragenden, als Modellausgabe gekennzeichnet. Das setzt die Rechteprüfung der Modellausgaben (M8) voraus. Die Gewichte der Agenten in der nächsten Runde dürfen sich nur nach Daten aus dem Blind-Modus richten (sonst beeinflusst das Modellergebnis die Fachleute, und die Fachleute beeinflussen die Gewichte), und erst ab einer Mindestzahl an Stimmen je Agent. Die Gewichte ändern nur `modelAssessment`, nie den Fachstatus.
- **Trefferquote des Entwurfs:** Aus allen Verbindungen, bei denen mindestens drei Modelle geantwortet haben und alle zustimmen (580, Stand 23.11.2026), wird eine Zufallsstichprobe gezogen (z. B. 50; Startwert und Ziehungsskript werden dokumentiert, damit die Ziehung nachvollziehbar ist). Jede Verbindung prüfen mindestens zwei Fachleute im Blind-Modus, also ohne das Modellergebnis zu sehen. Ein **Treffer** ist: beide stimmen zu. Uneinigkeit der Fachleute und Eingrenzungen werden getrennt ausgewiesen. Das Ergebnis erscheint mit Stichprobengröße, Konfidenzintervall und Stand. Bei 50 Verbindungen und 45 Treffern (90 %) reicht das 95-%-Intervall von etwa 79 % bis 96 %; für genauere Aussagen braucht es eine größere Stichprobe.

**Beitragswege und Anerkennung**

| Baustein | Zweck | Beispiel und Einschränkung |
| --- | --- | --- |
| `Signed-off-by` (DCO) statt Beitragsvereinbarung | geringe Hürde, passt zu Apache-2.0 | `git commit -s` → `Signed-off-by: Erika Musterfrau <…>`. Gilt nur für technische Beiträge mit eigenem Commit. Fachleute committen nicht selbst und tragen deshalb keinen Namen in die Historie ein. |
| `CITATION.cff` | Projekt und Releases sind wissenschaftlich zitierbar | „Mapping the Law, Daten-Release 0.2.0, 2027“ |
| DOI je Daten-Release (Zenodo) | dauerhafte, zitierbare Archivierung; die Zenodo-Anbindung braucht keine GitHub Actions, nur ein GitHub-Release | `10.5281/zenodo.…`. **Achtung:** Ein archivierter Release ist eine dauerhafte Kopie außerhalb des Repositories. Enthält er Stimmen, lässt sich ein Widerruf dort nicht mehr durchsetzen. Der Einwilligungstext (E6) muss das nennen, oder die archivierte Fassung enthält keine Stimmen. |
| Formular für Rückmeldungen (GitHub Issue Form) | strukturierte Einwände für alle, die öffentlich auftreten möchten | Felder: Verbindung, Wahl, Fundstelle, Quellenstand |
| Nicht-öffentlicher Weg | für alle, die kein öffentliches Konto nutzen wollen | der Übergabekanal aus E14 |
| `GOVERNANCE.md` | wer Maintainer ist, wie entschieden wird, wie man Maintainer wird | Grundlage für das Vier-Augen-Prinzip (E12) |

---

## Querschnittsthemen

### Datenschutz

- Stimmen enthalten nur Pseudonyme. Wer hinter einem Pseudonym steht, steht nicht im Repository (Einzelheiten in [expert-voting.md](expert-voting.md#datenschutz)). Rolle und Interessenkonflikt sind grobe Auswahlwerte, damit Pseudonyme nicht zurückverfolgt werden können.
- Vor jedem Push: Scan **aller** zu veröffentlichenden Commits, nicht nur des aktuellen Stands, auf Namen, Kunden- und BG-Nummern, Aktenzeichen, E-Mail-Adressen, Zugangsdaten und Binärdokumente.
- [CONTRIBUTING.md](../CONTRIBUTING.md) bittet derzeit um Einschätzungen in öffentlichen Issues. Sobald M3 steht, kommt ein Weg ohne öffentliches Konto dazu. Der Übergabekanal (E14) ist nicht öffentlich und wird in `CONTRIBUTING.md` und `SECURITY.md` beschrieben; Übergaben werden nach dem Commit gelöscht.

### Sicherheit

- Deterministischer, offline lauffähiger Kern; keine Netzwerkzugriffe in Tests.
- Abhängigkeiten klein halten; `npm audit` vor jedem Release (braucht Netzwerk und ist deshalb kein Teil der Tests).
- Signierte Release-Tags mit Prüfsummen aller Dateien (E7). Prüfsummen allein schützen nicht vor Manipulation, erst die Signatur.
- GitHub Actions nur mit `workflow_dispatch`.

### Barrierefreiheit und Sprachen

- Oberflächen zielen auf WCAG 2.2 AA (Orientierung an BITV 2.0); automatisierte Prüfungen ersetzen die manuelle nicht.
- Deutsch ist die Sprache der Daten. Die Pakete enthalten deutsche Texte; jedes Paket mit Oberflächentext nimmt Texte einer Anwendung entgegen (Graph-Ansicht über `GraphTextContext`, die übrigen über `set…Text`). Die Website (Demo und Explorer) gibt es auf Deutsch und Englisch; die englischen Texte liegen in `apps/explorer/src/language.ts` und bei den Seiten (E21, geändert am 07.12.2026). Offen: Standards-Seiten, Referenzanwendung und die Abbildungen in `docs/images/`.

### Sprachregeln

- Keine Wörter wie „rechtssicher“ oder „garantiert“ in Texten für Nutzende; „immer“ nach Maßgabe der Hinweise in M2. Die Prüfung aus M2 läuft über alle Oberflächentexte.
- „Fachlich bestätigt“ heißt: Einschätzung von n geprüften Fachleuten zu einem Stand. Es ist kein Rechtsgutachten.

---

## Offene Entscheidungen

| Nr. | Frage | Vorschlag | Nötig vor | Status |
| --- | --- | --- | --- | --- |
| E1 | Git-Historie aus dem Ausgangsbestand übernehmen? | Nein. Neue Commits, die Quelle mit Commit-Hash im Commit-Text | M2 | **entschieden** (28.11.2026) |
| E2 | Paketverwaltung und Node | npm-Workspaces, Node ≥ 24 (`.nvmrc` 24), exakt gepinnte Versionen; TypeScript 5.9.3 und Vitest 5.0.1 wie im Ausgangsbestand | M1 | **entschieden** (28.11.2026) |
| E3 | Wo liegen Stimmen, und wie ist ihre Reihenfolge? | Eine JSON-Datei je Stimme in `data/votes/`; Reihenfolge nach Git-Historie; SQLite nur als lokaler, neu erzeugbarer Index | M3 | offen |
| E4 | Identität der Fachleute | Pseudonym im Repository, Prüfung durch Maintainer außerhalb; Einreichung durch Maintainer. Konto mit OIDC später | M6 | offen |
| E5 | Quorum | 3 gezählte Stimmen, 2/3-Mehrheit, mindestens 2 verschiedene Rollen für „bestätigt“ (Prototyp: Quorum 2, keine Rollenregel) | M3 | offen |
| E6 | Einwilligungstext | Vor der ersten echten Stimme von Datenschutz- oder Rechtsfachleuten prüfen lassen | erste echte Stimme | offen |
| E7 | Signatur | SSH-signierte Commits und signierte Release-Tags | M5 | offen |
| E8 | Rechteprüfung `content/semantic`, `content/trust` | Verantwortliche Person und Termin festlegen; zweistufig: Teilprüfung der in M5 genutzten Felder, später vollständige Prüfung (M8) | M5 (Teil), M8 | offen |
| E9 | Erster Push | Nach Scan aller Commits; seither vor jedem Push | erster Push | **erledigt** (28.11.2026) |
| E10 | Dürfen Studierende (z. B. aus Law Clinics) abstimmen? | Ja, als eigene Rolle `studium`; zählt nur, wenn eine geprüfte Fachperson der Einrichtung die Stimme mitzeichnet | F4 | offen |
| E11 | Wie werden Freiwillige genannt? | Pseudonym als Standard, Name nur auf Wunsch, in `CONTRIBUTORS.md` und Release-Notizen | F5 | offen |
| E12 | Wer prüft Fachleute? | Anfangs der Maintainer allein, dokumentiert; Vier-Augen-Prinzip, sobald es einen zweiten Maintainer gibt | F4, M9 | offen |
| E13 | Wie bildet das Datenmodell eine Eingrenzung ab? | Optionales Feld `scope` an der Verbindung (eigene Beschreibung, Teil des Digests). Eine Eingrenzung ändert `scope` oder fügt eine Verbindung hinzu, nie nur den Text eines Belegs. | M1 | offen |
| E14 | Wie gelangt eine Stimmen-Datei von der Fachperson zum Maintainer? | Nicht öffentlich (Projektadresse oder Formular ohne Konto); Löschung der Übergabe nach dem Commit | M6, F4 | offen |
| E15 | Rechte an den ursprünglichen Graphdaten und den übernommenen Komponenten | Der Maintainer hält die Rechte an allen drei Quellen. Jede Übernahme gilt als Freigabe unter Apache-2.0 (Code) bzw. CC BY 4.0 (Daten, Dokumentation), vermerkt in `NOTICE` und im Commit-Text; Dateikopfzeilen werden durch SPDX-Hinweise ersetzt. Inhalte Dritter in den Daten bleiben davon unberührt (A5, M8). | M2, M2b, M6 | **entschieden** (28.11.2026) |
| E16 | Name und Veröffentlichung des Kerns als Paket | Name `@mappingthelaw/core` (Scope und npm-Konto noch zu klären); Veröffentlichung auf npm erst nach M2b | M2b | **entschieden** (28.11.2026): Name `@mappingthelaw/core`; Veröffentlichung auf npm nach M2b |
| E17 | Verhältnis zu den privaten Repositories | Mapping the Law ist der gemeinsame Kern; private Repositories beziehen ihn, nie umgekehrt (M2b) | M2b | **entschieden** (28.11.2026) |
| E18 | Skripte der Modellrunden | Später öffentlich machen, damit die Methode vollständig nachvollziehbar ist; bis dahin beschreibt `docs/model-method.md` sie | Strang F | offen |
| E19 | Rechtswerte (`rechtswerte` im Ausgangsbestand) | Vorerst privat; späterer Kandidat für den Kern | – | offen |
| E20 | Was enthält ein archivierter Release (Zenodo)? | Abgeleiteten Fachstatus und Zählungen je Rolle, keine einzelnen Stimmen-Dateien; so bleibt ein Widerruf im Repository umsetzbar | erster DOI | offen |
| E21 | Sprachen | Daten und Pakete bleiben deutsch; Pakete nehmen Texte einer Anwendung entgegen. Die Website (Demo, Explorer) hat zusätzlich eine englische Oberfläche (`?lang=en`); Begriffe, Normen und Zitate bleiben deutsch. | M6 | **entschieden** (29.11.2026, geändert 07.12.2026: englische Oberfläche der Website) |
| E22 | Wo wird der Explorer veröffentlicht? | Neben der Demo auf GitHub Pages, unter `/explorer/` | Explorer online | **entschieden** (29.11.2026) |
| E23 | Wie hält eine Stimme fest, dass sie blind entstand? | Feld in der Stimmen-Datei (Schema), beim Erzeugen gesetzt; es ändert den Fachstatus nicht | Blind-Modus | offen |
| E24 | Werkzeug für automatische Browser-Prüfungen | Playwright als Entwicklungswerkzeug, nicht Teil der Pakete | Schritt 1 unter „Als Nächstes“ | offen |
| E25 | Dürfen weitere FIM-Verknüpfungen veröffentlicht werden? | Die Demo zeigt drei Beispiele mit Schlüssel, Name, Status, Link, Rechtsgrundlage und zugeordneten Normen. Für die Daten im FIM-Portal haben wir keine Lizenz gefunden, und das Portal schließt bestimmte KI-Agenten in seiner `robots.txt` aus. Alles Weitere bleibt außerhalb des Repositorys, bis die Rechte geklärt sind, am besten mit der FITKO ([Einzelheiten](integrations/fim.md#warum-nur-beispiele)). | weitere FIM-Verknüpfungen | offen |
| E26 | Werkzeuge für unabhängige Prüfungen (RDF, SHACL) | RDFLib und pySHACL in festen Versionen mit `uv` ausführen, getrennt von npm; lokal für S5–S10 und S12 bereits im Einsatz, während `npm run check` rein offline ohne Python bleibt ([Standardsplan](standards-plan.md)) | verbindliche Festlegung für Beitragende | offen |
| E27 | Dürfen ELI-Kennungen aus RIS veröffentlicht und RIS-Daten per Programm abgerufen werden? | Ja. ELI-Kennungen, Element-Kennungen (eIds) und SHA-256-Prüfsummen sind Tatsachenangaben zu amtlichen Werken (§ 5 Abs. 1 UrhG). NeuRIS stellt die Daten öffentlich bereit (§ 2 Abs. 1 Nr. 3 DNG); sie dürfen für jeden Zweck genutzt werden (§ 4 Abs. 1 DNG), und öffentliche Stellen berufen sich nicht auf § 87b UrhG (§ 2 Abs. 5 DNG). Kein vollständiges XML-Korpus, keine Rechte Dritter. Abruf nur über die dokumentierte API und ihre Bulk-ZIP-Dateien, höchstens eine Anfrage pro Sekunde ([Regel](integrations/eli-legaldocml.md#rechte-und-abruf)). Nutzungsbedingungen von NeuRIS erneut prüfen, sobald veröffentlicht | M4, M5 | **entschieden** (11.12.2026) |

## Definition of Done (für jeden Meilenstein)

- Tests und Validierung laufen lokal und offline grün; die Befehle stehen in [AGENTS.md](../AGENTS.md#checks).
- Kein echtes Fallmaterial, keine persönlichen oder Förderunterlagen, keine geschützten Texte Dritter.
- Jede übernommene Quelle hat ihre Freigabe (E15) und ihren Rechtevermerk.
- Modellbewertung und Fachprüfung bleiben in Daten und Oberfläche getrennt.
- Dokumentation ist aktualisiert, diese Roadmap eingeschlossen.
- Jeder Commit behandelt ein Anliegen und folgt Conventional Commits.
- Nichts gelangt nach `main` oder an einen Remote, ohne dass Félix es für genau diesen Schritt erlaubt hat; vor jedem Push läuft der Scan über alle zu veröffentlichenden Commits.
