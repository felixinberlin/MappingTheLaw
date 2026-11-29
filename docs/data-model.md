# Datenmodell: die Begriffe des Projekts

> **Stand: 28.11.2026.** Ein Glossar, damit Fachleute, Entwicklerinnen und Coding-Agenten dieselben Wörter benutzen. Es erklärt, was die Dinge bedeuten und wo sie heute stehen. Das formale Austauschformat steht als Entwurf in [`schemas/`](../schemas/README.md) ([Roadmap M1](roadmap.md#m1-werkzeug-und-austauschformat)).

Jeder Eintrag sagt, wo der Begriff **heute** vorkommt: in `knowledge` (dem privaten Wissens-Repository des Maintainers, aus dem die Daten stammen), in der Demo (`apps/demo`) oder nur in der Dokumentation. Zahlen beziehen sich auf `knowledge`, Stand 23.11.2026.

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

Heute: `knowledge` (386 Begriffe), Demo (18 im Prüfpaket „Mitwirkung“).

### Norm

Eine gesetzliche Vorschrift mit amtlichem Link und **Quellenstand**, dem Tag, an dem ihr Text mit der amtlichen Quelle abgeglichen wurde. Gesetzestexte sind frei (§ 5 UrhG).

```json
{ "paragraph": "66", "citation": "§ 66 Abs. 1, 3 SGB I", "url": "https://www.gesetze-im-internet.de/sgb_1/__66.html", "checkedAt": "2026-10-16" }
```

Heute: `knowledge` (Normen mit `geprueftAm`; 143 Paragraphen sind Begriffen zugeordnet), Demo (9).

### Verbindung (relation)

Eine Aussage aus drei Teilen: Begriff **s** steht in **Beziehung p** zu **o**. Sie ist die Einheit, die Modelle bewerten und Fachleute prüfen.

```json
{ "s": "DEC_REFUSAL_SGBI_66", "p": "requires", "o": "procedure.mitwirkung.request__ROW_263" }
```

Als Satz: „Versagung / Entziehung“ setzt „Aufforderung zur Mitwirkung“ voraus.

Heute: `knowledge` (668), Demo (25).

### Beziehungsart (predicate)

Die Bedeutung von p. Jede Art ist genau eine Bedeutung; keine ist transitiv, und nichts wird aus ihr abgeleitet. Die deutschen Bezeichnungen stehen an einer Stelle im Code (`apps/demo/src/package/predicates.ts`, später im Kern).

| Art | Bezeichnung | Anzahl | Hinweis |
| --- | --- | ---: | --- |
| `related_to` | hängt zusammen mit | 261 | schwach, symmetrisch, ohne rechtliche Folgerung |
| `governed_by` | ist geregelt in | 239 | **verbindet Begriff und Norm**, nicht zwei Begriffe |
| `requires` | setzt voraus | 48 | |
| `broader_than` | ist Oberbegriff zu | 45 | |
| `triggers` | kann auslösen | 35 | |
| `part_of` | ist Teil von | 19 | |
| `close_match` | entspricht weitgehend | 8 | symmetrisch |
| `exception_to` | ist Ausnahme zu | 5 | sagt nichts über den Einzelfall |
| `supersedes` | ersetzt | 3 | keine Gesetzesaufhebung |
| `identifies` | kennzeichnet | 2 | z. B. BG-Nummer; sagt nichts über Rechte |
| `evidence_for` | kann belegen | 2 | sagt nichts darüber, ob der Nachweis genügt |
| `exact_match` | ist gleichbedeutend mit | 1 | Dublette, symmetrisch |

Zwei Beobachtungen: `related_to` macht 39 % aller Verbindungen aus. Für Fachleute sind scharfe Arten leichter zu prüfen als „hängt zusammen mit“. Und die 239 `governed_by`-Verbindungen sind die Zuordnung von Begriffen zu Paragraphen; die Demo zeigt sie in der Liste unter „Geregelt in“ und im Diagramm als gestrichelte Linien.

### Geltung (applicability)

Seit wann und bis wann eine Verbindung gilt. Formen in `knowledge`: `atemporal` (475, ohne zeitliche Angabe), `open_ended` (148, seit einem Tag), `bounded` (13, von bis), `unspecified` (32, nicht festgelegt).

### Eingrenzung (scope)

„Gilt nur, wenn …“, als eigene Beschreibung an der Verbindung. Heute: nirgends. Offene Entscheidung E13.

### Beleg (evidence)

Fundstelle und Quellenstand **für genau diese Verbindung**, etwa „§ 66 Abs. 3 SGB I, Quellenstand 23.11.2026“. Jeder fachliche Einwand braucht einen Beleg.

Heute: **fehlt.** `knowledge` hat keine Belege je Verbindung; die Datei `evidence.json` dort enthält Notizen der Modelle. Belege werden neu aus dem Gesetzestext verfasst ([Roadmap M5](roadmap.md#m5-erster-beispiel-release)). Das ist die größte Lücke zwischen Vision und Daten.

### Modellbewertung (model assessment)

Was die Sprachmodell-Agenten zu einer Verbindung geantwortet haben: zustimmen, ablehnen, eine andere Beziehung vorschlagen (Gegenvorschlag) oder keine Antwort. Dazu gehören, wer gefragt wurde, in welcher Runde, und ein gewichteter Wert.

```json
{ "asked": 9, "answered": 9, "agree": 2, "reject": 0, "counterProposal": 7 }
```

Heute: `knowledge` (Antwort je Agent, 9 Agenten, Gewichte und Runden), Demo (nur Zählungen). Modellbewertung ist **nie** eine Fachprüfung.

### Sichtung (curation)

Der Maintainer hat eine Verbindung angesehen und einen Modellvorschlag angenommen oder verworfen. Pflege, keine Fachprüfung: Der Maintainer ist kein Rechtsexperte.

Heute: `knowledge` (`rank: reviewed`, 210 Verbindungen), Demo („vom Projekt gesichtet“).

### Fachperson (expert)

Eine geprüfte Person aus Sozialberatung, Anwaltschaft, Wissenschaft oder Verwaltung, im Repository nur als Pseudonym mit Rolle und Prüfvermerk. Heute: Format als Entwurf (`schemas/expert.schema.json`), Regeln in [expert-voting.md](expert-voting.md); noch keine geprüften Fachleute.

### Fachstimme (expert vote)

Die Einschätzung einer Fachperson zu einer Verbindung: stimmt so, stimmt nur eingeschränkt, stimmt nicht, andere Beziehung, Enthaltung. Jeder Einwand braucht einen Beleg. Die Stimme hält den Digest der Verbindung fest; ändert sich die Verbindung, ist die Stimme veraltet.

Heute: Format als Entwurf (`schemas/expert-vote.schema.json`); Statusregeln, Digest, Speicherprüfung und Reihenfolge aus der Git-Historie im Kern (`packages/core/src/voting`, Roadmap M3, Entwurf); Formular in der Demo, das eine Stimmen-Datei zum Ausprobieren erzeugt. Es gibt noch keine echten Stimmen.

### Fachstatus (expert status)

**Berechnet** aus den gültigen, aktuellen Stimmen geprüfter Fachleute: offen, strittig, fachlich bestätigt, fachlich abgelehnt, Korrektur vorgeschlagen. Nie von Hand gesetzt.

Heute: berechnet im Kern (`tallyRelation`); Anwendungen fragen `shouldAbstain` und zeigen eine Aussage nur bei einer aktuellen Bestätigung genau dieser Fassung. In der Demo immer „offen“, weil es noch keine Stimmen gibt.

### Prüfprotokoll (trust ledger)

Aufzeichnung, wer wann auf welcher Grundlage was entschieden hat, mit Prüfsummen. Heute: `knowledge` (rund 1.500 Datensätze); hier erst nach der Rechteprüfung (Roadmap M8).

### Prüfpaket (review package)

Eine Auswahl von Verbindungen zu einem Thema, die Fachleute in einem Durchgang prüfen, z. B. „Mitwirkung 1“ (§§ 60–67 SGB I, 25 Verbindungen). Verbindungen, bei denen Modelle uneinig sind, stehen oben.

### Release

Ein versionierter, veröffentlichter Stand aller Daten mit Prüfsummen, Änderungsprotokoll und abgeleitetem Fachstatus. Anwendungen binden einen festen Release ein. Heute: Manifest als Entwurf (`schemas/release-manifest.schema.json`), Export der Herkunft nach PROV-O (`npm run export:prov`); der erste Release ist geplant ([Roadmap M5](roadmap.md#m5-erster-beispiel-release)).

## Warum es kein Feld „Wahrheit“ gibt

`knowledge` kennt einen gewichteten Wert `t`: Modellstimmen, gewichtet nach Stärke und Aktualität der Modelle. Er ordnet Aussagen danach, wie viel Modellunterstützung sie haben. Er ist **keine Wahrscheinlichkeit und keine Rechtsprüfung**; seine Bänder heißen dort trotzdem `verified`, `supported` und `uncertain`.

Mapping the Law führt diesen Wert nur als Teil der Modellbewertung (`score`) und benennt das Band `verified` um (`model_high`). Ein einzelnes Feld „Wahrheit“ gibt es nicht. Stattdessen stehen drei Ebenen nebeneinander:

| Ebene | Wer | Beispiel | Zählt für den Fachstatus |
| --- | --- | --- | --- |
| Modellbewertung | Sprachmodell-Agenten | „2 von 9 stimmen zu · 7 Gegenvorschläge“ | nein |
| Sichtung | Maintainer | „vom Projekt gesichtet“ | nein |
| Fachstatus | geprüfte Fachleute | „offen · noch keine Stimmen“ | ja |

Eine Anwendung entscheidet auf dieser Grundlage, etwa: Sie zeigt eine Aussage nur, wenn der Fachstatus „fachlich bestätigt“ ist, und enthält sich sonst.

## Von `knowledge` zu Mapping the Law

| In `knowledge` | Hier |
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
