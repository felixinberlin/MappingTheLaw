# Oberfläche

> **Stand: 02.12.2026.** Leitlinien für die gemeinsame Website aus Demo (`/`), Graph-Explorer (`/explorer/`) und statischer Referenzanwendung (`/reference/`). Die Statusregeln stehen in [expert-voting.md](expert-voting.md), die Meilensteine in der [Roadmap](roadmap.md).

## Grundsätze

1. **Prüfpaket → eine Verbindung → nächste.** Das ist der ganze Ablauf. Eine Prüfung dauert wenige Minuten (siehe [Strang F](roadmap.md#strang-f-freiwillige-fachleute)).
2. **Vier Angaben je Verbindung, immer in dieser Reihenfolge:** Beleg mit Quellenstand, Geltungszeitraum, Modellbewertung, Fachstatus.
3. **Modellbewertung und Fachstatus stehen in getrennten Zeilen mit eigener Beschriftung.** Es gibt keinen gemeinsamen Wert und keine gemeinsame Farbe.
4. **Status nach Form, nicht nur nach Farbe:** ● offen, ◐ strittig, ✓ fachlich bestätigt, ✕ fachlich abgelehnt, ↻ veraltet. So bleibt der Status auch ohne Farbwahrnehmung lesbar (Ziel WCAG 2.2 AA).
5. **Lesbare Bezeichnungen statt Kennungen.** „hat Frist“ statt `HAS_DEADLINE`; die technische ID nur in einer Detailzeile.
6. **Konkrete Daten statt „aktuell“.** „Quellenstand 23.11.2026 · gilt seit 01.01.2005“.
7. **Keine Versprechen.** Keine Wörter wie „rechtssicher“, „garantiert“ oder „verifiziert“ für Daten, die keine Fachleute geprüft haben. Im Fuß jeder Seite: „Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall.“
8. **Wenig Rahmen.** Eine gemeinsame obere Leiste statt Seitenleiste. Die Graph-Ansicht im Explorer ist immer mit einer barrierearmen Liste gekoppelt; persönliche Fortschrittsanzeigen und Community-Bereiche folgen später.

## Bildschirm 1: Prüfpaket (in der Demo)

```text
┌ Mapping the Law · Demo ───────────── Prüfpaket · Suche · Über ┐
│                                                               │
│  Prüfpaket „Mitwirkung 1“ · 15 Verbindungen · 3 geprüft       │
│  ──────────────────────────────────────────────────────────── │
│  ● offen     Versagung → erfordert → schriftlicher Hinweis    │
│  ● offen     Versagung → erfordert → angemessene Frist        │
│  ◐ strittig  Nachholung → ermöglicht → nachträgliche Leistung │
│  ✓ bestätigt Antrag → löst aus → Angabe von Tatsachen         │
│  …                                       [Weiter prüfen →]    │
│                                                               │
│  Allgemeine Rechtsinformation, keine Rechtsberatung.          │
└───────────────────────────────────────────────────────────────┘
```

Ein Klick auf eine Verbindung öffnet ihre Angaben (Beleg, Geltung, Modelle, Fachstatus). In Demo und Explorer öffnet „Diese Verbindung einschätzen“ dort das Formular aus Bildschirm 2 (`@mappingthelaw/vote-form`), zum Ausprobieren. „Im Graph ansehen“ führt von der Verbindung, ihren Begriffen und Normen an die passende Stelle im Explorer (`/explorer/#relation=…`, `#concept=…`, `#norm=…`); von dort geht es für Verbindungen und Normen des Prüfpakets zurück in die Liste. Selbst geladene Graphen und Fassungen haben keine solchen Links, weil der Explorer den veröffentlichten Release zeigt. Adressen in der Demo: `#paket&relation=…`, `#paket&norm=…` und `#paket&formular`.

## Bildschirm 2: Eine Verbindung prüfen

```text
┌ Verbindung 4 von 15 ─────────────────────────────── [Überspringen] ┐
│                                                                    │
│  „Vor einer Versagung wegen fehlender Mitwirkung muss schriftlich  │
│   auf diese Folge hingewiesen werden.“                             │
│   Versagung  →  erfordert  →  schriftlicher Hinweis                │
│                                                                    │
│  Beleg      § 66 Abs. 3 SGB I ↗ · Quellenstand 23.11.2026          │
│  Gilt       seit 01.01.2005                                        │
│  Modelle    8 von 8 antwortenden stimmen zu (keine Fachprüfung)    │
│  Fachstatus offen · 1 von 3 nötigen Stimmen                        │
│                                                                    │
│  Ihre Einschätzung                                                 │
│  ○ Stimmt so                                                       │
│  ○ Stimmt nur eingeschränkt   → Eingrenzung, Fundstelle, Stand *   │
│  ○ Stimmt nicht               → Fundstelle, Stand *                │
│  ○ Andere Beziehung           → Beziehung, Fundstelle, Stand *     │
│  ○ Nicht mein Fachgebiet      (zählt nicht, nächste Verbindung)    │
│                                                                    │
│  Anmerkung (optional, keine Angaben aus Einzelfällen)              │
│  [                                                    ]            │
│                                                                    │
│  Allgemeine Einschätzung, keine Rechtsberatung.  [Stimme speichern]│
└────────────────────────────────────────────────────────────────────┘
```

- Die Aussage steht als Satz oben; die Verbindung `s → p → o` darunter, klein.
- Felder mit `*` erscheinen erst, wenn die Wahl sie verlangt, und sind dann Pflicht.
- „Nicht mein Fachgebiet“ ist **keine** Stimme und keine Enthaltung: Die Verbindung wird übersprungen und nicht gezählt.
- Die Wahl besteht aus vier Karten mit Symbol und Text (Radio-Knöpfe). Fehler stehen am Feld und in einer verlinkten Übersicht in der Reihenfolge der Felder. Formular, Fehler und Ergebnis kommen beim Öffnen ins Bild und erhalten den Fokus.
- „Stimme speichern“ (in der Demo „Stimme erzeugen“) erzeugt die Stimmen-Datei als Vorschau und Download für einen Maintainer (Entscheidungen E4 und E14). Kein Konto, kein Server.
- Vor der ersten Stimme erscheint die Erklärung aus [expert-voting.md](expert-voting.md#erklärung-zur-stimme-entwurf-wird-fachlich-geprüft).

### Wahl in der Oberfläche und im Datenformat

| Beschriftung | Wert in der Stimmen-Datei | Pflichtangaben |
| --- | --- | --- |
| Stimmt so | `zustimmen` | – |
| Stimmt nur eingeschränkt | `eingrenzen` | Eingrenzung, Fundstelle, Quellenstand |
| Stimmt nicht | `ablehnen` | Fundstelle, Quellenstand |
| Andere Beziehung | `alternative` | vorgeschlagene Beziehung, Fundstelle, Quellenstand |
| Nicht mein Fachgebiet | keine Datei | – |

Die Enthaltung (`enthalten`) bleibt im Datenformat erhalten, braucht in der ersten Oberfläche aber keinen eigenen Knopf.

## Diagramm (`#diagramm`)

Das Prüfpaket gibt es auch als Diagramm. Es wird aus denselben Daten erzeugt wie die Liste, nicht gezeichnet: Jede Linie ist genau eine Verbindung oder Zuordnung aus den Daten, und ein Test stellt sicher, dass nichts hinzukommt oder fehlt.

- **Aufbau:** oben eine Zeile mit den Paragraphen, darunter die Begriffe beim Paragraphen, zu dem sie gehören. Pfeile zeigen vom Subjekt zum Objekt; symmetrische Beziehungsarten („hängt zusammen mit“) haben keinen Pfeil. Gestrichelt: „ist geregelt in“ (Begriff → Paragraph). Kräftig und farbig: Modelle uneinig.
- **Wachstum:** Schritt 0 zeigt einen einzigen Begriff, den am stärksten verbundenen, vor der blassen Paragraphenzeile. Jeder Schritt fügt eine Verbindung hinzu, vom Start aus nach außen; die zuletzt hinzugekommene ist hervorgehoben. Die Positionen ändern sich nie, deshalb passen alle Bilder einer Folge genau übereinander. Die Reihenfolge folgt der Struktur des Graphen, nicht einer Zeitachse, weil die Daten keine Zeitpunkte je Verbindung haben.
- **Bildunterschrift im Bild:** Paket, Datenstand, Schritt und „keine Fachprüfung“ stehen in jedem Bild, damit jeder Screenshot für sich verständlich bleibt.
- **Export:** „Als SVG herunterladen“ speichert den aktuellen Schritt mit festen Farben.

Bildfolge und Video: `npm run frames -w @mappingthelaw/demo` schreibt jeden Schritt als SVG, ohne Browser. Vier davon stehen im README; ein Test hält sie mit den Daten gleich. Aus allen Schritten entsteht mit `ffmpeg` ein kurzes Video (Befehl in [AGENTS.md](../AGENTS.md)); das Video bleibt außerhalb von Git. Echte Zeitpunkte könnten später aus einer dokumentierten Versionsgeschichte kommen.

Verbinden mehrere Verbindungen dasselbe Begriffspaar, verlaufen sie als nebeneinanderliegende Bögen mit getrennten Beschriftungen. Bekannte Grenze: Bei vielen sich kreuzenden Linien bleibt das Diagramm dicht; die Liste ist dann die besser lesbare Ansicht.

## Release 0.2.0 im Explorer

Die Ansicht zeigt die Fassung und ihren Quellenstand. Die Normansicht bietet den gespeicherten Wortlaut zum Aufklappen. Belege an Normzuordnungen sind in der Verbindungsansicht verfügbar.

## Später

- **Teilweise umgesetzt: Graph laden.** Die Demo lädt eine Graph-Datei aus dem eigenen Rechner („Graph laden“): ein Graph-Paket ersetzt das Beispiel, eine Fassung (Snapshot) wählt Aussagen aus dem geladenen Graphen aus. Gelesen und geprüft wird mit dem Kern (`readGraphFile`). Die Datei bleibt im Browser; nach einem Neuladen der Seite erscheint wieder das Beispiel. Ab 150 Verbindungen fragt das Diagramm nach, die Liste bleibt die lesbare Ansicht. Ein eigenes Paket erzeugt `node scripts/sample-from-knowledge.mjs --knowledge <pfad-zum-quellbestand> --all` (oder `--paragraphs`).
- **Startzustand wählen (teilweise umgesetzt):** Die Demo beginnt mit dem Beispiel und lädt auf Wunsch den ganzen Graphen; der Explorer beginnt mit dem ganzen Graphen. Ein leerer Start ist noch eine Idee. Die ursprüngliche Überlegung: Beim Öffnen der Demo oder des Explorers wählen, womit man beginnt: (1) mit einem **leeren Graphen**, um selbst Begriffe und Verbindungen anzulegen oder einen eigenen Rechtsbereich zu beginnen; (2) mit dem **kleinen Beispielgraphen** (heute: Prüfpaket „Mitwirkung“, 25 Verbindungen), gut zum Lernen und für Tutorials; (3) mit dem **vollständigen Beispielgraphen** (alle veröffentlichten Verbindungen eines Releases). Offene Fragen: Wo liegt ein selbst angelegter Graph (nur im Browser, als Datei zum Herunterladen, später als Vorschlag per Pull Request)? Wie bleibt erkennbar, dass ein eigener Graph keine Modellbewertung und keinen Fachstatus hat? Zusammenhang mit dem Wachstums-Diagramm: Der leere Start und das Abspielen ab Schritt 0 erzählen dieselbe Geschichte.

- Fortschritt je Person („Meine Beiträge“), sobald es Freiwillige gibt.
- Bildschirm „Änderungen“: Eine Norm ändert sich, nur die betroffenen Verbindungen werden erneut geprüft; sobald Drift und Release-Diff im Kern sind.
- Graph-Ansicht: im Explorer umgesetzt, immer zusammen mit der Liste.
- Weitere Sprachen: Übersetzungen liegen in den Anwendungen, nicht hier (Roadmap, E21).
