# SKOS

> Stand 30.11.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

SKOS beschreibt Begriffe und ihre Bezeichnungen so, dass andere Programme sie lesen können. Der Release nutzt SKOS schon für Begriffe, Hauptbezeichnungen und Definitionen. Mit `packages/skos` können auch andere Projekte **eigene Begriffe** ausgeben, ohne einen Release von uns und unter eigenen Adressen.

## Ausprobieren: der große Pfannkuchen-Streit

In Berlin ist ein Pfannkuchen rund und gefüllt. In vielen anderen Gegenden ist er flach.

```sh
npm run build:packages
npm run --silent example:skos
```

Die Ausgabe enthält zwei getrennte Begriffe und eine Warnung, weil beide „Pfannkuchen“ heißen. **Dasselbe Wort kann Verschiedenes bezeichnen.** Deshalb führt der Export nichts zusammen und verknüpft nichts. In der Demo lässt sich das Beispiel unter `#standards/s6` ausprobieren. Die [Beispieldaten](../../fixtures/pfannkuchen/vocabulary.ts) sind erfunden.

## Stand

`checkSkos` prüft die Bezeichnungen, und `skosToGraph` erstellt den Graphen. Beides ist im [README](../../packages/skos/README.md) mit einem Beispiel zum Kopieren erklärt. Die Regeln stammen aus dem Originaltext der [SKOS-Referenz](https://www.w3.org/TR/skos-reference/#labels):

- Derselbe Text in derselben Sprache hat bei einem Begriff nur eine Rolle: bevorzugt, alternativ oder verborgen (S13).
- Ein Begriff hat je Sprache höchstens eine bevorzugte Bezeichnung (S14).
- `de` und `de-AT` gelten als verschiedene Sprachen.

`uv run packages/skos/test/verify-skos.py` liest das Beispiel mit RDFLib 7.6.0 und prüft S13 und S14 unabhängig von unserem Code. Zwei absichtlich eingebaute Fehler werden erkannt.

## Wörter vorher sortieren

Ein Wort, an dem man ein Thema **erkennt**, ist nicht immer ein **Name** dafür. „Eierkuchen“ ist ein anderer Name, „Pfankuchen“ ein Tippfehler und „in Fett gebacken“ nur ein Hinweis. `checkSkos` kann die Bedeutung nicht beurteilen und lässt alle drei zu. Deshalb sortiert ein Mensch die Wörter vor dem Export. Ob gebeugte Formen wie „Pfannkuchens“ als verborgene Bezeichnungen dienen sollen, entscheidet jedes Projekt selbst. SKOS gibt das nicht vor.

## Grenzen

- **Verborgene Bezeichnungen sind nicht geheim.** Sie stehen in der Datei. Private Daten gehören nicht hinein.
- Der Export erzeugt keine Verknüpfungen zwischen Begriffen, auch nicht aus Verbindungen im Graphen. Ob zwei Begriffe dasselbe bedeuten, prüfen Menschen. Dafür gibt es [SSSOM-Zuordnungen](../../packages/term-links/README.md).
- Alte Kennungen mit Weiterleitung werden noch nicht unterstützt. Eine Weiterleitung wird nie automatisch zu `skos:exactMatch`.
- Einfache Bezeichnungen können keine eigene Quelle und keinen eigenen Prüfstand haben. SKOS-XL wird noch nicht unterstützt.
- Eine gültige Datei zeigt nicht, ob eine Bezeichnung fachlich stimmt.

## Nächster Schritt

Den Export mit den Begriffen eines anderen Projekts erproben. Dessen Daten bleiben dort.
