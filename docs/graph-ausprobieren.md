# Graph ausprobieren und weiterprüfen

Release 0.8.0 vom 25. Dezember 2026 enthält 269 Begriffe, 335 Normen und 838 Verbindungen. 252 Begriffe führen direkt zu einer Norm, 230 Normen sind mit einem Begriff verbunden. Für 180 Normen nennt es Fassung (ELI) und Stelle im amtlichen RIS-Text. 140 Verbindungen sagen nur, dass zwei Themen zusammengehören (`related_to`). Alle 838 Verbindungen sind fachlich offen. [Änderungen und Prüfmethode](../data/reviews/release-0.8.0/README.md) · ältere Stände (`0.7.0`, `0.6.0`, `0.5.0`, `0.4.0`, `0.3.0`, `0.2.0`, `0.1.0`) bleiben im Ordner `data/releases/` unverändert erhalten.

## Im Browser anfangen

1. Im [Graph-Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/) nach „Kostensenkung“ suchen oder den [Begriff für einmalige Heizkosten](https://felixinberlin.github.io/MappingTheLaw/explorer/#concept=CONCEPT_SGB2_KD_ONETIME_HEATING) öffnen.
2. Eine Verbindung auswählen. Die Detailansicht zeigt Belege mit Quellenstand, Geltungszeitraum, Modellbewertung und Fachstatus. Bei einer Norm lässt sich der gespeicherte Wortlaut aufklappen. Ein Stichtag filtert nach den erfassten Zeiträumen der Verbindungen. Der gespeicherte Gesetzeswortlaut gehört zum Quellenstand des Releases.
3. Das [Mitwirkungspaket](https://felixinberlin.github.io/MappingTheLaw/#paket) bietet einen kleineren Einstieg und ein Übungsformular. Seine Links öffnen die dazugehörige Fassung 0.1.0 im Explorer. In der [Referenzanwendung](https://felixinberlin.github.io/MappingTheLaw/reference/) lässt sich nachvollziehen, warum bei offenem Fachstatus die Antwort ausbleibt.

Die [Datenseite für 0.8.0](https://felixinberlin.github.io/MappingTheLaw/data/releases/0.8.0/) bietet JSON-LD, Turtle, N-Triples und `eli-markers.json`. Für **Eigenen Graphen laden** im Explorer eignet sich `graph-package.json`. Der Browser verarbeitet diese Datei lokal. Für Anwendungen sind die [versionierten Quelldateien](../data/releases/0.8.0/) maßgeblich. Dort stehen auch Gültigkeit der Begriffe, Quellenregister und SHA-256-Prüfsummen.

## Lokal starten und prüfen

Voraussetzung ist Node 24 oder neuer. Im Wurzelverzeichnis einer frischen Arbeitskopie:

```sh
npm ci
npm run dev
```

Die Ausgabe nennt den Port. Unter `/explorer/` öffnet sich der ganze Graph, unter `/reference/` die Referenzanwendung. Die statischen Downloads sind unter `/data/releases/0.8.0/` erreichbar. Der Build für GitHub Pages liegt in `apps/demo/dist`.

Die folgenden Befehle brauchen nach der Installation weder einen Server noch ein Modell:

```sh
npm run check
npm run --silent export:jsonld -- data/releases/0.8.0 > /tmp/mtl-0.8.0.jsonld
npm run --silent export:rdf -- data/releases/0.8.0 > /tmp/mtl-0.8.0.ttl
```

Wer die gespeicherten XML-Archive hat, kann den Release separat reproduzieren. Die [Quellenliste](../data/releases/0.8.0/sources.json) enthält Archiv-URLs und Prüfsummen. Den Pfad zu den archivierten Gesetzen als `--gii` übergeben (bei Archiven von verschiedenen Tagen mehrmals) und mit `--out` in einen neuen Ordner schreiben. Die [Anleitung zum Nachbau](../data/reviews/release-0.8.0/README.md#lokal-nachbauen-und-prüfen) zeigt die Befehle.

## Eine kleine Modellprüfung fortsetzen

Wer eine konkrete Änderung beitragen möchte, findet eine Issue-Vorlage, ein ausführbares lokales Beispiel und den Weg in den nächsten Release unter [Graph weiterentwickeln](graph-weiterentwickeln.md).

- Mit einer konkreten Frage beginnen, etwa welcher Absatz eine Normzuordnung trägt oder ob ein `related_to` präziser gefasst werden kann. Release, IDs und Quellenstand festhalten. In [review.json](../data/releases/0.8.0/review.json) steht, was in den Prüfrunden 4 bis 12 übernommen wurde oder offen blieb; die [Eingaben zu 0.2.0](../data/reviews/release-0.2.0/) enthalten darüber hinaus 470 vorbereitete Fälle der dritten Runde. Bei Normzuordnungen lässt sich zuerst prüfen, ob der Abschnitt bereits verlinkt ist.
- Für parallele Arbeit eignen sich kleine thematische Pakete oder blinde A/B-Pakete (jeweils 3–5 Fälle bzw. thematisch gebündelte Batches). Für jede Aufgabe die bestehende und die vorgeschlagene Fassung als A/B in einer aus `SHA-256` abgeleiteten Reihenfolge zeigen, jeweils samt dem vollständigen umschließenden Gesetzestext (ganzer Absatz statt Einzelsatz) und den Begriffsdefinitionen. Den Lösungsschlüssel erst nach der Antwort zur Zuordnung verwenden. Die [Promptvorlage](agent-prompts.md#current-graph-review-prompt) und der Leitfaden [`.agents/skills/graph-review/SKILL.md`](../.agents/skills/graph-review/SKILL.md) beschreiben das Vorgehen.
- Je Fall Schlüssel, Entscheidung, Fundstelle, Quellenstand und Begründung speichern. `offen` ist ein Ergebnis, wenn der Gesetzestext die Wahl nicht trägt. Ein Wortlauttreffer zeigt die Fundstelle. Die Begründung muss erklären, wie sie zur Aussage passt und welche Ausnahmen fehlen könnten.
- Modellentscheidungen gehören in einen Modellprüfstand. Die [30 dokumentierten Gegenproben](../data/reviews/release-0.2.0/round-3.json) zeigen das Format. Weitere 470 vorbereitete Fälle bleiben offen. Nach Abschluss jedes kleinen Pakets den Stand im eigenen Arbeitszweig sichern, damit die nächste Sitzung weiterarbeiten kann.
- Veröffentlichte Datenordner bleiben fest. Übernommene Vorschläge fließen in einen neuen Release mit Diff, Quellenstand, Rechtevermerk und separatem Fachstatus ein. Vor einem öffentlichen Push gelten die [Commit- und Scanregeln](../AGENTS.md#git).

Für menschliche Fachprüfung gibt es einen eigenen [Leitfaden](reviewer-guide.md). Rückmeldungen beziehen sich auf die abstrakte Aussage und ihre amtliche Fundstelle. Das Übungsformular speichert Dateien lokal.
