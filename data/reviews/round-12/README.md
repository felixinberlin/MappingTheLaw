# Runde 12 · Was löst was aus? (`triggers`)

> **Festgeschrieben am 2026-12-24, vor der ersten Stimme.** Regel, Fälle und Kontrollliste ändern sich nicht mehr. Die Prüfsummen stehen in [`rule.json`](rule.json).

## Ergebnis

Gezählt am 2026-12-24. Übernommen in [Release 0.8.0](../release-0.8.0/README.md). Über 24 Fälle wurde noch einmal abgestimmt, danach folgten eine zweite Lesung und die Vorabprüfung: [`follow-up/`](follow-up/README.md) · [`corrections.json`](../release-0.8.0/corrections.json). **Die Tabelle zeigt die erste Zählung**; gültig ist sie zusammen mit der Nachabstimmung.

| Teil | Fälle | Ergebnis |
| --- | ---: | --- |
| A | 63 | 50 bleiben (2 davon mit neuem Zeitraum), 12 entfallen, 1 wird `requires` |
| B | 52 | 28 kommen dazu, 24 nicht (darunter die 5 Kontrollfälle) |

Nach der ersten Zählung allein gäbe es 78 statt 63 `triggers`-Verbindungen, nach der Nachabstimmung 69, jeweils ohne Kreis. Gezählt wurden je Teil eine Stimme von Google (Gemini Helium) und eine von OpenAI (codex-gpt6). Kein Prüfer hat einen Kontrollfall angenommen.

- Bei 35 der 50 bleibenden Verbindungen sagten beide „bleibt“. **Bei 15 waren sie uneins**; dann bleibt nach der Regel alles, wie es ist. Das ist kein bestätigtes Ergebnis.
- Von den 24 nicht aufgenommenen lehnten beide 18 ab, bei 6 waren sie uneins.
- Félix Martínez hat danach drei Fälle zum Aufbau des Graphen entschieden (R12-A04, A55, A60), nach der zweiten Lesung zwei neue Verbindungen zurückgestellt (R12-B06, B37) und vier einstimmig angenommene Gegenverbindungen mit demselben Satz zugelassen (R12-B03, B19, B20, B34): [`decisions.json`](decisions.json). Die Vorabprüfung für 0.8.0 stellte zusätzlich R12-B47 zurück und entfernte R12-A32: [`corrections.json`](../release-0.8.0/corrections.json). Die Stimmen und das gezählte Ergebnis bleiben, wie sie sind.

[`result.json`](result.json): das Ergebnis je Fall · [`controls.json`](controls.json): die Kontrollfälle, veröffentlicht nach der letzten Stimme

Basis: Release 0.7.0 · Gesetzesarchiv 2026-12-02, BEEG vom 2026-12-22

`A triggers B` heißt: **Ist A da, nennt ein Gesetzestext B als das, was danach kommt.** Wie bei einer Türklingel: Jemand klingelt, danach kann jemand öffnen. Es heißt nicht, dass B immer eintritt oder nur durch A.

| Teil | Fälle | Frage |
| --- | ---: | --- |
| A · `cases-a.json` | 63 | Trägt die vorhandene Verbindung so, wie sie ist? |
| B · `cases-b.json` | 52 | Soll diese Verbindung dazukommen? |

## Warum diese Runde

Die 63 Verbindungen wurden noch nie einzeln streng geprüft. Frühere Stimmen waren sich fast immer einig: Nur an einer gibt es einen Gegenvorschlag, 32 beruhen auf höchstens zwei Antworten. Bei `requires` sagte solche Einigkeit wenig.

Außerdem steckt in `triggers` Verschiedenes. Drei Beispiele aus dem Release:

| Verbindung | Was danach kommt |
| --- | --- |
| Aufhebungs- und Erstattungsbescheid → Erstattungspflicht | folgt aus dem Gesetz |
| Selbständige Tätigkeit → Einstiegsgeld | die Behörde kann es leisten |
| Widerspruchsbescheid → Klage | die Person kann jetzt klagen |

Regelsprachen trennen das: L4 unterscheidet „muss“ und „darf“ und fragt, was gilt, wenn eine Pflicht erfüllt oder verletzt wird. LegalRuleML kennt Pflicht und Erlaubnis. Die Prüfer nennen deshalb zu jeder Verbindung zwei Angaben. Sie stehen neben der Verbindung und entscheiden nicht über sie.

| Angabe | Werte |
| --- | --- |
| `effect`: Wie folgt B? | `law` (aus dem Gesetz), `authority_must`, `authority_should`, `authority_may`, `court_may`, `person_may` |
| `start`: Was setzt B in Gang? | `occurs` (A selbst), `not_followed` (A wird nicht befolgt), `time_passes` (nach A vergeht eine Frist) |

## Drei Fragen je Fall

1. **Führt das Zitat von A zu B?** Ein Text, der nur A beschreibt oder nur B definiert, genügt nicht.
2. **Setzt wirklich A die Sache in Gang?** Ist A nur eine von mehreren Voraussetzungen, passt `requires` von B zu A oder gar nichts.
3. **Sagt die Verbindung etwas Eigenes?** Oder steht es schon in einem längeren Weg oder am Oberbegriff?

## Regeln zum Aufbau des Graphen

Sie sagen, wie der Graph gebaut ist, nicht, was das Gesetz bedeutet. Félix Martínez hat sie vor der ersten Stimme entschieden.

| Frage | Regel | Stand |
| --- | --- | --- |
| Ein Typ oder mehrere? | Ein Typ. `effect` und `start` werden daneben festgehalten. | entschieden am 2026-12-24 |
| Löst eine Aufforderung aus, was bei Nichtbefolgen kommt? | Ja, wenn das Gesetz es nennt. Das Versäumnis selbst löst sie nicht aus. | entschieden am 2026-12-24 |
| Hängt der Widerspruch an jedem Bescheid einzeln? | Nein, am Verwaltungsakt allgemein. Einzeln nur, wenn eine Vorschrift dafür etwas Eigenes sagt. | entschieden am 2026-12-24 |
| Bleibt eine Abkürzung neben dem längeren Weg? | Nur, wenn ein Zitat beide Enden direkt verbindet (wie in Runde 11). | entschieden am 2026-12-24 |
| Darf es Ausnahmen geben? | Ja, die Vorschrift wird genannt (wie in Runde 11). | entschieden am 2026-12-24 |
| Darf `A triggers B` neben `B requires A` stehen? | Ja, ein eigenes Zitat genügt. | entschieden am 2026-12-23 |

## Suchrunde

Je ein Modell von OpenAI (`codex-gpt6`) und Google (`gemini-helium`) hat `discovery.json` (alle 269 Begriffe mit Vorschriften und vorhandenen `triggers`) und das Gesetzesarchiv nach fehlenden Verbindungen durchsucht. Dazu kam eine zweite Liste von graph-studio, aus der nur Kennungen, Fundstellen und Zeiträume übernommen sind. [`discover.mjs`](discover.mjs) prüft Kennungen, Zitat, Zeitraum und Doppelungen.

| Quelle | Vorschläge | neu in Teil B | schon auf der Liste | ausgeschieden |
| --- | ---: | ---: | ---: | ---: |
| Beim Lesen gesammelt (Claude Opus 5.6; zwei von graph-studio) | 35 | 32 | – | 3 |
| `codex-gpt6` | 2 | 1 | 1 | 0 |
| `gemini-helium` | 23 | 8 | 15 | 0 |
| graph-studio, zweite Liste | 26 | 11 | 6 | 9 |

Ausgeschieden sind Doppelungen an fast gleichen Begriffen, der Widerspruch gegen einzelne Bescheide (Regel oben) und eine Verbindung, deren Zitat erst nach dem Ende des Begriffs gilt. Gründe: [`declined.json`](declined.json). Diese Auswahl traf Claude Opus 5.6. **Ein Vorschlag ist keine Stimme**, auch nicht, wenn ihn mehrere gemacht haben. Wer abstimmt, öffnet `proposals.json` erst danach.

Teil B enthält **einige Kontrollfälle, die sicher falsch sind**. Die Prüfer kannten ihre Liste nicht; die Prüfsumme in `rule.json` legte sie vorher fest.

## Zählregel

Wie in Runde 11: Eine Änderung braucht mindestens eine Stimme von Google und eine von OpenAI für **dasselbe** Ergebnis und höchstens eine gezählte Stimme für etwas anderes. Sonst bleibt alles, wie es ist. Claude-Stimmen werden aufgeführt, aber nicht gezählt. Neu:

- Eine neue Verbindung scheidet nur aus, wenn genau ihr Rückweg schon `triggers` ist. Längere Wege und Kreise werden nur vermerkt, denn Verfahren können zu einem früheren Schritt zurückkehren.
- Eine Verbindung weicht dem Oberbegriff nur, wenn dessen vorgeschlagene Verbindung angenommen wird.

Wortlaut: [`rule.json`](rule.json). Die Zählung in [`tally.mjs`](tally.mjs) ist mit erfundenen Stimmen getestet.

## Ablauf

```sh
npm run build:packages
# Fälle nachprüfen
node data/reviews/round-12/build-cases.mjs --gii <Archiv 2026-12-02> --gii <Archiv 2026-12-22> --check
# Abstimmen und zählen
node data/reviews/round-12/review.mjs --gii … --part a --vote <Stimmdatei>
node data/reviews/round-12/review.mjs --gii … --count --controls <Liste>
```

Eine informierte Prüfung, keine blinde. Alle Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).
