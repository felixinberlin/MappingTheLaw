# Datenmodell: die Begriffe des Projekts

> **Stand: 01.12.2026.** Ein Glossar, damit Fachleute, Entwicklerinnen und Coding-Agenten dieselben Wörter benutzen. Es erklärt, was die Dinge bedeuten und wo sie heute stehen. Das formale Austauschformat liegt in [`schemas/`](../schemas/README.md) ([Roadmap M1](roadmap.md#m1-werkzeug-und-austauschformat)) und wird mit `npm run validate` gegen alle Beispiele und Releases geprüft.

Jeder Eintrag sagt, wo der Begriff **heute** vorkommt: im veröffentlichten [Release 0.2.0](../data/releases/0.2.0/) (Datenstand 02.12.2026), im Ausgangsbestand, im Explorer (`apps/explorer`), in der Demo (`apps/demo`) oder bisher erst im Schemaentwurf.

## Überblick

```text
 Norm (§ 66 SGB I) ◄── ist geregelt in ── Begriff („Versagung“)
                                             │ s                o │
                                             └──── Verbindung ────┘
                                        (Beziehungsart, Geltung, Eingrenzung, Beleg)
                                                     │
            ┌──────────────────────┬─────────────────┼──────────────────────┐
     Modellbewertung            Sichtung        Fachstimme ──────► Fachstatus
     (Sprachmodell-Agenten)     (Maintainer)    (geprüfte Fachperson)  (berechnet)
                                                     │
                  Release: versionierter Stand von allem, mit Prüfsummen
```

## Glossar

### Begriff (concept)

Ein Rechtsbegriff, ein Dokument oder ein Verfahrensschritt, z. B. „Versagung / Entziehung“ oder „Anlage EK“. Hat eine Kennung, eine Bezeichnung, eine eigene Beschreibung und optional einen Geltungszeitraum.

```json
{ "id": "DEC_REFUSAL_SGBI_66", "label": "Versagung / Entziehung", "definition": "…", "paragraphs": ["66"] }
```

Heute: Release 0.2.0 und Explorer (268 Begriffe). Für 154 Begriffe enthält die Release-Datei eine Gültigkeitsangabe, Ausgangsbestand (386 Begriffe insgesamt), Demo-Prüfpaket „Mitwirkung“ (18).

### Norm

Eine gesetzliche Vorschrift mit amtlichem Link und **Quellenstand**, dem Tag, an dem ihr Text mit der amtlichen Quelle abgeglichen wurde. Gesetzestexte sind frei (§ 5 UrhG).

```json
{ "paragraph": "66", "citation": "§ 66 Abs. 1, 3 SGB I", "url": "https://www.gesetze-im-internet.de/sgb_1/__66.html", "checkedAt": "2026-10-16" }
```

Heute: Release 0.2.0 und Explorer (244 Normen mit Gesetzeswortlaut und `eli: "unresolved"`). Der ältere LegalDocML.de-Pilot bezog sich auf 0.1.0, Demo-Prüfpaket „Mitwirkung“ (9).

### Verbindung (relation)

Eine Aussage aus drei Teilen: Begriff **s** steht in **Beziehung p** zu **o**. Sie ist die Einheit, die Modelle bewerten und Fachleute prüfen.

```json
{ "s": "DEC_REFUSAL_SGBI_66", "p": "requires", "o": "procedure.mitwirkung.request__ROW_263" }
```

Als Satz: „Versagung / Entziehung“ setzt „Aufforderung zur Mitwirkung“ voraus.

Heute: Release 0.8.0 und Explorer (838 Verbindungen: 472 zwischen Begriffen und 366 `governed_by`-Zuordnungen zu Normen), Demo-Prüfpaket „Mitwirkung“ (25 zwischen Begriffen + 18 Normzuordnungen).

### Beziehungsart (predicate)

Die Bedeutung von p. Jede Art ist genau eine Bedeutung; keine ist transitiv, und nichts wird aus ihr abgeleitet. Die deutschen Bezeichnungen stehen gebündelt in `packages/package-text` (`@mappingthelaw/package-text`).

Anzahl in Release 0.8.0. Was jede Art bedeutet und warum es sie gibt, erklärt die Seite „Beziehungsarten“ der Demo (`#beziehungsarten`) mit Beispielen; sie zählt beim Bauen selbst nach (`apps/demo/src/relations`).

| Art | Bezeichnung | Anzahl | Hinweis |
| --- | --- | ---: | --- |
| `governed_by` | ist geregelt in | 366 | **verbindet Begriff und Norm**, nicht zwei Begriffe |
| `related_to` | hängt zusammen mit | 140 | schwach, symmetrisch, ohne rechtliche Folgerung |
| `requires` | setzt voraus | 101 | Ausnahmen stehen als eigener Beleg, dessen Notiz mit „Ausnahme:“ beginnt |
| `broader_than` | ist Oberbegriff zu | 72 | |
| `triggers` | kann auslösen | 63 | `effect` und `start` stehen daneben in `review.json`; Ausnahmen als eigener Beleg |
| `exception_to` | ist Ausnahme zu | 35 | sagt nichts über den Einzelfall |
| `part_of` | ist Teil von | 29 | |
| `evidence_for` | kann belegen | 19 | sagt nichts darüber, ob der Nachweis genügt |
| `close_match` | entspricht weitgehend | 7 | symmetrisch |
| `supersedes` | ersetzt | 2 | keine Gesetzesaufhebung |
| `identifies` | kennzeichnet | 2 | z. B. BG-Nummer; sagt nichts über Rechte |
| `exact_match` | ist gleichbedeutend mit | 2 | Dublette, symmetrisch |
| `asks_for` | fragt nach | 0 | Vordruck → verlangter Nachweis; nicht in den Releases, nur für eigene Ebenen über einem Release (seit 12.12.2026) |

Zwei Beobachtungen: `related_to` machte in Release 0.1.0 39 % aller Verbindungen aus (261), heute sind es 17 % (140): 123 der losen Verbindungen haben inzwischen eine genauere Art. Für Fachleute sind scharfe Arten leichter zu prüfen als „hängt zusammen mit“. Und die 366 `governed_by`-Verbindungen sind die Zuordnung von Begriffen zu Paragraphen; die Demo zeigt sie in der Liste unter „Geregelt in“ und im Diagramm als gestrichelte Linien. [Mehr zu `governed_by`](governed-by.md)

### Geltung (applicability)

Seit wann und bis wann eine Verbindung gilt. Formen im Ausgangsbestand: `atemporal` (475, ohne zeitliche Angabe), `open_ended` (148, seit einem Tag), `bounded` (13, von bis), `unspecified` (32, nicht festgelegt).

### Eingrenzung (scope)

„Gilt nur, wenn …“, als eigene Beschreibung an der Verbindung. Heute: nirgends. Offene Entscheidung E13.

### Beleg (evidence)

Fundstelle und Quellenstand **für genau diese Verbindung**, etwa „§ 66 Abs. 3 SGB I, Quellenstand 23.11.2026“. Jeder fachliche Einwand braucht einen Beleg.

Heute: **redaktionell noch offen.** Release 0.2.0 enthält maschinell abgeglichene Zitate zu 591 Verbindungen. Release 0.1.0 führt vorläufige Quellenhinweise (`model_cited` bei 234 Verbindungen, sonst `concept_norm` der beteiligten Begriffe), alle ausdrücklich mit `evidenceStatus: "ausstehend"` gekennzeichnet. Handgeprüfte Belege direkt aus dem amtlichen Gesetzestext entstehen schrittweise je Prüfpaket ([Roadmap M5](roadmap.md#m5-erster-beispiel-release)). Das ist zusammen mit der ausstehenden Fachprüfung die wichtigste inhaltliche Aufgabe.

### Modellbewertung (model assessment)

Was die Sprachmodell-Agenten zu einer Verbindung geantwortet haben: zustimmen, ablehnen, eine andere Beziehung vorschlagen (Gegenvorschlag) oder keine Antwort. Dazu gehören, wer gefragt wurde, in welcher Runde, und ein gewichteter Wert.

```json
{ "asked": 9, "answered": 9, "agree": 2, "reject": 0, "counterProposal": 7 }
```

Heute: Ausgangsbestand (Antwort je Agent, 9 Agenten, Gewichte und Runden), Demo (nur Zählungen). Modellbewertung ist **nie** eine Fachprüfung.

### Sichtung (curation)

Der Maintainer hat eine Verbindung angesehen und einen Modellvorschlag angenommen oder verworfen. Pflege, keine Fachprüfung: Der Maintainer ist kein Rechtsexperte.

Heute: Ausgangsbestand (`rank: reviewed`, 210 Verbindungen), Demo („vom Projekt gesichtet“).

### Fachperson (expert)

Eine geprüfte Person aus Sozialberatung, Anwaltschaft, Wissenschaft oder Verwaltung, im Repository nur als Pseudonym mit Rolle und Prüfvermerk. Heute: Format als Entwurf (`schemas/expert.schema.json`), Regeln in [expert-voting.md](expert-voting.md); noch keine geprüften Fachleute.

### Fachstimme (expert vote)

Die Einschätzung einer Fachperson zu einer Verbindung: stimmt so, stimmt nur eingeschränkt, stimmt nicht, andere Beziehung, Enthaltung. Jeder Einwand braucht einen Beleg. Die Stimme hält den Digest der Verbindung fest; ändert sich die Verbindung, ist die Stimme veraltet.

Heute: Schema (`schemas/expert-vote.schema.json`), Statusregeln, Digest, Speicherprüfung und Reihenfolge aus der Git-Historie im Kern (`packages/core`, `npm run votes:check`); wiederverwendbares Stimmformular (`@mappingthelaw/vote-form`) in Demo und Explorer sowie kopfloser Entwurfsgenerator (`@mappingthelaw/vote-form/draft`). Echte Stimmen gibt es noch nicht (`expert-votes.json` ist in beiden Releases leer).

### Fachstatus (expert status)

**Berechnet** aus den gültigen, aktuellen Stimmen geprüfter Fachleute: offen, strittig, fachlich bestätigt, fachlich abgelehnt, Korrektur vorgeschlagen. Nie von Hand gesetzt.

Heute: berechnet im Kern (`tallyRelation`) und abgeleitet in `expert-status.json` jedes Releases; Anwendungen wie `apps/reference` fragen `shouldAbstain` und zeigen eine Aussage nur bei einer aktuellen Bestätigung genau dieser Fassung. In Release 0.2.0 stehen alle 666 Verbindungen auf „offen“.

### Prüfprotokoll (trust ledger)

Aufzeichnung, wer wann auf welcher Grundlage was entschieden hat, mit Prüfsummen. Heute: Logik im Kern (`packages/core`), Daten im Ausgangsbestand (rund 1.500 Datensätze); Übernahme in dieses Repository erst nach der Rechteprüfung ([Roadmap M8](roadmap.md#m8-rechteprüfung-und-datenübernahme)).

### Prüfpaket (review package)

Eine Auswahl von Verbindungen zu einem Thema, die Fachleute in einem Durchgang prüfen, z. B. „Mitwirkung 1“ (§§ 60–67 SGB I, 25 Verbindungen zwischen Begriffen und 18 Normzuordnungen). Verbindungen, bei denen Modelle uneinig sind, stehen oben.

### Release

Ein versionierter, veröffentlichter Stand aller Daten mit Prüfsummen, Änderungsprotokoll und abgeleitetem Fachstatus. Anwendungen binden einen festen Release ein. Heute: [Release 0.2.0](../data/releases/0.2.0/) ist veröffentlicht (`schemas/release-manifest.schema.json`), samt Exporten nach JSON-LD, CSV, RDF/Turtle/N-Triples, Neo4j/Cypher, DCAT-AP.de und PROV-O (`@mappingthelaw/prov`, `npm run export:prov`).

## Warum es kein Feld „Wahrheit“ gibt

Der Ausgangsbestand kennt einen gewichteten Wert `t`: Modellstimmen, gewichtet nach Stärke und Aktualität der Modelle. Er ordnet Aussagen danach, wie viel Modellunterstützung sie haben. Er ist **keine Wahrscheinlichkeit und keine Rechtsprüfung**; seine Bänder heißen dort trotzdem `verified`, `supported` und `uncertain`.

Mapping the Law führt diesen Wert nur als Teil der Modellbewertung (`score`) und benennt das Band `verified` um (`model_high`). Ein einzelnes Feld „Wahrheit“ gibt es nicht. Stattdessen stehen drei Ebenen nebeneinander:

| Ebene | Wer | Beispiel | Zählt für den Fachstatus |
| --- | --- | --- | --- |
| Modellbewertung | Sprachmodell-Agenten | „2 von 9 stimmen zu · 7 Gegenvorschläge“ | nein |
| Sichtung | Maintainer | „vom Projekt gesichtet“ | nein |
| Fachstatus | geprüfte Fachleute | „offen · noch keine Stimmen“ | ja |

Eine Anwendung entscheidet auf dieser Grundlage, etwa: Sie zeigt eine Aussage nur, wenn der Fachstatus „fachlich bestätigt“ ist, und enthält sich sonst.

## Vom Ausgangsbestand zu Mapping the Law

| Im Ausgangsbestand | Hier |
| --- | --- |
| `concepts` | Begriff |
| `paragraphs` (Paragraph → Begriffe) und `governed_by` | Zuordnung von Begriff zu Norm |
| `normen.json` (`t`, `n`, `u`, `geprueftAm`) | Norm (`citation`, `title`, `url`, `checkedAt`) |
| `relations` (`s`, `p`, `o`, `applicability`) | Verbindung |
| `models`, `votes.json`, `t`, `profile` | Modellbewertung |
| `rank: reviewed` | Sichtung |
| `rank: supported`, Band `verified` | Modellbewertung, Band `model_high` |
| `evidence.json` | **kein Beleg**; Notizen der Modelle |
| `content/trust` | Prüfprotokoll, nach Rechteprüfung |
| – | Eingrenzung, Beleg, Fachperson, Fachstimme, Fachstatus, Release |
