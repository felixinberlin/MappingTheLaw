# Eine Verbesserung in den Graphen bringen

Ein Beitrag beginnt mit einer überprüfbaren Änderung an einem Begriff, einer Norm oder einer Verbindung. Für den aktuellen Stand Release 0.7.0 stehen [Graph und Quellen](../data/releases/0.7.0/), [Änderungsprotokoll](../data/releases/0.7.0/CHANGELOG.md) und [Modellentscheidungen](../data/releases/0.7.0/review.json) bereit (frühere Stände wie 0.6.0 bleiben im selben Verzeichnis erhalten). Nenne diese Version in deinem Vorschlag. Dadurch können andere dieselbe Aussage finden, auch wenn sie in einer späteren Fassung geändert wurde.

## 1. Einen kleinen Vorschlag beschreiben

| Beobachtung | Sinnvolle Änderung | Was den Vorschlag prüfbar macht |
| --- | --- | --- |
| Ein Begriff ist schwer zu verstehen | Bezeichnung oder Definition überarbeiten | Begriffs-ID, neuer Wortlaut, Bedeutung und gegebenenfalls Fundstelle |
| Eine Zuordnung ist zu grob | Zur einschlägigen Normstelle verknüpfen | Begriffs-ID, bisherige und vorgeschlagene Normstelle, Grund für die Änderung |
| Eine Aussage ist zu weit gefasst | Voraussetzung, Ausnahme, Richtung oder Zeitraum präzisieren | Verbindungs-ID, neue Aussage, Fundstelle und Quellenstand |
| Ein eigener Begriff oder eine Verbindung fehlt | Genau einen neuen Begriff oder eine neue Aussage vorschlagen | Abgrenzung zu vorhandenen Einträgen, Endpunkte, Beziehungstyp und Beleg |

Im [Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/) kannst du eine Aussage auswählen und die Adresse kopieren. Für den Vergleich stehen `concepts.json`, `norms.json` und `relations.json` im Release. Suche zuerst, ob es dieselbe Aussage oder Normzuordnung bereits gibt. Ein genauerer Beleg kann eine bestehende Verbindung verbessern. Eine zusätzliche Verbindung lohnt sich, wenn sie eine eigene Aussage ausdrückt. Was eine Normzuordnung aussagt und wann sie trägt, erklärt [„Ist geregelt in“](governed-by.md).

Für ein öffentliches Issue genügt diese Vorlage:

```text
Release und Explorer-Link:
Betroffener Begriff oder Verbindungs-ID:
Bisherige Aussage:
Vorgeschlagene Änderung:
Fundstelle mit Gesetz, Paragraph, Absatz oder Satz:
Quellenstand (Datum des Abgleichs) und Link zur amtlichen Quelle:
Warum trägt die Stelle die Änderung? Welche Voraussetzung oder Ausnahme bleibt?
Herkunft des Vorschlags (selbst geprüft, Modellvorschlag oder beides):
```

Beschreibe ausschließlich allgemeine Zusammenhänge. Verwende eigene Formulierungen und Links auf amtliche Quellen. Ein Issue ist öffentlich. Lass Falldaten, Schreiben aus Beratungen und persönliche Angaben weg. [Beitragsregeln](../CONTRIBUTING.md)

### Historisches Beispiel aus 0.2.0

Beim Begriff `CONCEPT_SGB2_KD_APPLICATION` standen zwei neue Zuordnungen zur Wahl. § 37 Abs. 1 Satz 1 SGB II nennt das allgemeine Antragserfordernis. Satz 2 zählt bestimmte Leistungen auf, die gesondert zu beantragen sind. Die Gegenprobe behielt Satz 1 als genaueren Anker und wählte für Satz 2 den bisherigen Stand. So ist erkennbar, welche Stelle die Aussage trägt und warum eine naheliegende Nachbarstelle ausgeschieden ist. Der Fachstatus der übernommenen Zuordnung ist offen. [Begriff im Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/#concept=CONCEPT_SGB2_KD_APPLICATION) · [Entscheidungen und Quellenstand vom 02.12.2026](../data/reviews/release-0.2.0/round-3.json)

## 2. Die Änderung lokal ausprobieren

Eine frische Arbeitskopie mit Node 24 oder neuer genügt. Contributors können für den Versuch von `main` ausgehen. Im Maintainer-Checkout beginnen Integrationszweige auf `future-main`. [Git-Regeln](../AGENTS.md#git)

```sh
npm ci
npm run build
```

Der Build erzeugt `apps/demo/dist/data/releases/0.7.0/graph-package.json`. Das folgende Beispiel ändert nur eine Bezeichnung in einer Kopie. Die Begriffs-ID und damit die Verbindungen bleiben erhalten.

```sh
node --input-type=module - <<'NODE'
import { readFileSync, writeFileSync } from 'node:fs';
import { readGraphPackage } from '@mappingthelaw/core';

const file = 'apps/demo/dist/data/releases/0.7.0/graph-package.json';
const graph = readGraphPackage(JSON.parse(readFileSync(file, 'utf8')));
const concept = graph.concepts.find(({ id }) => id === 'CONCEPT_SGB2_KD_APPLICATION');
if (!concept) throw new Error('Der Beispielbegriff fehlt.');
concept.label = 'Antrag auf Unterkunfts- und Heizleistungen';
graph.package = 'Prüfstand 0.7.0 · Bezeichnung';
writeFileSync('/tmp/mtl-0.7.0-bezeichnung.json', JSON.stringify(readGraphPackage(graph), null, 2) + '\n');
NODE
npm run dev
```

Öffne unter `/explorer/` **Eigenen Graphen laden** und wähle die Datei. Suche nach der neuen Bezeichnung und folge denselben Verbindungen wie in der veröffentlichten Fassung. Der Import bleibt im Browser. Die [Anleitung zum Ausprobieren](graph-ausprobieren.md) zeigt auch den Einstieg mit einem bereits heruntergeladenen Graphpaket.

Für Änderungen an mehreren zusammenhängenden Aussagen zeigt der [Prüfgraph Brennholz](../data/reviews/brennholz/README.md) den nächsten Schritt. Er hält die Änderungen in `statements.ts`, baut deterministisch auf einem festen Release auf und lässt sich als eigene Datei importieren. Ein solches Prüfpaket hilft anderen, Änderungen als Graph zu lesen und den Diff unabhängig nachzuvollziehen.

## 3. Menschen und Modelle einsetzen

**Menschen** können eine einzelne Fundstelle prüfen, einen schwierigen Begriff verständlicher beschreiben oder die Ausnahmen einer Aussage benennen. Ein belegter Hinweis im Issue kann bereits in die nächste Datenfassung einfließen. Für eine formale Fachstimme braucht das Projekt den vertraulichen Übergabeweg, den geprüften Einwilligungstext und beschlossene Abstimmungsregeln. Der [Leitfaden für Fachleute](reviewer-guide.md) zeigt den Ablauf und Übungen. Das heutige Formular dient der Übung. Die erzeugte Datei bleibt auf dem eigenen Gerät.

**Modelle** können Vorschläge sortieren, Dubletten finden, amtliche Zitate abgleichen und eine Gegenprobe begründen. Für kleine thematische Stichproben eignen sich drei bis fünf Fälle zu einer Frage; größere Bereinigungen wie in den Runden 4 und 5 von 0.4.0 teilen die Fälle auf blinde Teilpakete auf (siehe [`.agents/skills/graph-review/SKILL.md`](../.agents/skills/graph-review/SKILL.md)). Jeder Prüfer erhält denselben Quellenstand, möglichst mit dem ganzen umschließenden Absatz statt einzelner Sätze, damit Querverweise innerhalb einer Norm sichtbar bleiben. Kehrt ein Vorschlag die Richtung um, zeigt die bisherige Fassung ihre eigenen Endpunkte. Für A/B-Gegenproben wird die Zuordnung zur vorgeschlagenen Fassung erst nach dem Urteil über `SHA-256` aufgelöst. Speichere das Ergebnis je Paket zeitnah, einschließlich der Enthaltungen. [Promptvorlage](agent-prompts.md#current-graph-review-prompt)

Seit Runde 9 gibt es daneben die **informierte Prüfung**: Die Modelle dürfen Graph, Gesetzesarchiv und frühere Entscheidungen nutzen und lesen nur die Stimmen der laufenden Runde nicht vorher. Sie eignet sich für Definitionen, Zeiträume und Doppel, bei denen der Zusammenhang zählt. [Vergleich beider Wege](governed-by.md#blind-oder-informiert) · [Beispiel Runde 10](../data/reviews/round-10/README.md)

Der Textabgleich lässt sich mit `scripts/lib/statutes.mjs` und `scripts/statute-check.mjs` automatisieren. Die sachliche Gegenprobe klärt, ob der Abschnitt die Beziehung mit ihrer Richtung, ihren Voraussetzungen und Ausnahmen trägt. Wenn die Fassungen von Rechtsprechung, Weisungen oder nicht vorliegenden älteren Normtexten abhängen, bleibt der Fall offen und die fehlende Quelle wird benannt. Modellurteile gehen in ein Prüfprotokoll wie [`round-5.json`](../data/reviews/release-0.4.0/round-5.json). Der fachliche Abstimmungsweg bleibt separat.

Formulare wie die Anlagen EK und EKS sind seit 0.4.0 mit `evidence_for` an den Sachverhalt angebunden, den sie belegen (Formular → Sachverhalt), nicht mit `part_of`.

Für die 470 noch offenen Vorschläge der dritten Runde sind vorhandene Zuordnungen ein guter erster Abgleich. Bei Änderungen an bestehenden Aussagen und Zeiträumen lohnt sich eine kleine thematische Stichprobe zuerst. Die Antworten der veröffentlichten Fassung stehen fest. Neue Antworten gehören in einen neuen Prüfstand und anschließend in einen neuen Release.

## 4. Vom Vorschlag zum nächsten Release

1. **Vorschlag abgeben.** Ein Issue reicht für eine konkrete Korrektur. Ein Pull Request kann zusätzlich einen kleinen reproduzierbaren Prüfstand enthalten. Nenne Basisversion, passende IDs, Quellenstand, Entscheidung und den Befehl für den lokalen Test.
2. **Diff prüfen.** Bezeichnungen und Belege können sich bei gleicher Aussage-ID ändern. Wenn Subjekt, Art oder Objekt wechselt, wird die ID mit `releaseRelationId` aus dem Kern neu abgeleitet. Änderungen an Belegen oder Zeiträumen können auch bei gleicher ID den Digest ändern. Für die Prüfhistorie gehören alte und neue ID beziehungsweise der Fassungsvergleich in den Diff.
3. **Prüfstatus ableiten.** Belege, Modellbewertungen und Fachstatus haben eigene Felder. Bei einer geänderten Aussage zählt nur eine Modellbewertung, die sich auf diese Fassung bezieht. Den Fachstatus errechnet der Kern aus passenden Fachstimmen. Geänderte Fassungen oder Quellenstände können eine frühere Stimme veralten lassen. [Datenmodell](data-model.md) · [Fachabstimmung](expert-voting.md)
4. **Neue Fassung bauen.** Der gewählte Basisrelease bleibt unverändert. Übernommene Vorschläge fließen in einen neuen versionierten Ordner mit Manifest, Prüfsummen, Rechtevermerk, Änderungsprotokoll und maschinenlesbarem Diff ein. Der Builder für 0.7.0 reproduziert genau diese Fassung. Für eine Folgefassung werden Basis, Version und Quellenstand ausdrücklich erfasst. [Bau von 0.7.0](../data/reviews/release-0.7.0/README.md#lokal-nachbauen-und-prüfen)
5. **Prüfen und integrieren.** `npm run check` prüft Schemas, Daten und Oberflächen. Bei neuen Gesetzeszitaten den Offline-Abgleich mit den archivierten XML-Dateien ausführen. Beim Export prüfen, ob Richtung, Fundstelle und Fachstatus erhalten bleiben. Der Maintainer kuratiert die freigegebenen Änderungen für `main` und scannt die genaue Commit-Spanne vor dem Push. [Prüfbefehle](../AGENTS.md#checks)

Zusammengehörige Sachfragen können in mehreren kleinen Prüfpaketen reifen. Ein veröffentlichter Stand kann bereits nutzbar und nachvollziehbar sein, während weitere Vorschläge geprüft werden.
