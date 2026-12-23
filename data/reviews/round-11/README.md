# Runde 11 · Was setzt was voraus? (`requires`)

> **Ausgezählt am 2026-12-23, übernommen in [0.7.0](../release-0.7.0/README.md).** Regel und Fälle standen vor der ersten Stimme fest (Commit `b0db410`).

## Ergebnis

| Teil | Fälle | Ergebnis |
| --- | ---: | --- |
| A | 89 | 82 bleiben (3 davon mit neuem Zeitraum), 4 werden `related_to`, 3 entfallen als Abkürzung |
| B | 41 | 24 kommen dazu, 17 nicht (darunter die 5 Kontrollfälle) |

Danach gäbe es 106 statt 89 `requires`-Verbindungen; nach den [Korrekturen vor der Veröffentlichung](../release-0.7.0/README.md#korrekturen-vor-der-veröffentlichung) sind es 101. Gezählt wurden je Teil eine Stimme von Google (Teil A: Gemini Hydrogen, Teil B: Gemini Helium) und eine von OpenAI (codex-gpt-6). Claude Opus 5.6 ist aufgeführt, aber nicht gezählt. Kein Prüfer hat einen Kontrollfall angenommen.

- [`result.json`](result.json): das Ergebnis je Fall
- [`decisions.json`](decisions.json): zwei Entscheidungen von Félix Martínez nach der Zählung und die Nachprüfliste
- [`controls.json`](controls.json): die Kontrollfälle, veröffentlicht nach der letzten Stimme

Basis: Release 0.6.0 · Gesetzesarchiv 2026-12-02, BEEG vom 2026-12-22

`A requires B` heißt: **Ohne B gibt es A nicht, und ein Gesetzestext zeigt das.** Diese Runde prüft alle 89 vorhandenen Verbindungen dieser Art und 41 Fälle für neue.

| Teil | Fälle | Frage |
| --- | ---: | --- |
| A · `cases-a.json` | 89 | Trägt die vorhandene Verbindung so, wie sie ist? |
| B · `cases-b.json` | 41 | Soll diese Verbindung dazukommen? |

## Eine informierte Prüfung, keine blinde

Die Prüfer dürfen das Release, das Gesetzesarchiv und frühere Runden nutzen. Nur die Stimmen dieser Runde lesen sie erst nach ihrer eigenen. Die Hinweise in den Fällen (`hints`) sind rein mechanisch: längerer Weg, fast gleiche Begriffe, Zeitraum, fehlendes Zitat.

Teil B enthält **einige Kontrollfälle, die sicher falsch sind**. Die Prüfer kannten ihre Liste nicht; die Prüfsumme in `rule.json` legte sie vorher fest.

## Drei Fragen je Fall

1. **Trägt das Zitat die Bedingung?** Es nennt sie, oder A richtet sich gegen B, wie ein Widerspruch gegen einen Bescheid. Ein Text, der nur A beschreibt oder nur B definiert, genügt nicht.
2. **Ist B wirklich die Bedingung, und zwar für genau dieses A?** Auf „oder“ und auf einen zweiten Weg ohne B achten.
3. **Sagt die Verbindung etwas Eigenes?** Oder steht es schon in einem längeren Weg?

## Sechs Regeln

Félix Martínez hat sie am 2026-12-23 entschieden. Sie sagen, wie der Graph gebaut ist, nicht, was das Gesetz bedeutet. Sie sind keine fachliche Freigabe.

| Frage | Regel |
| --- | --- |
| Darf es Ausnahmen geben? | Ja, für besondere Fälle; die Vorschrift wird genannt. Nein, wenn es einen gleichwertigen zweiten Weg ohne B gibt. |
| Zählen Rechengrößen? | Ja, wenn sich das Ergebnis ohne sie nicht berechnen lässt. Nein, wenn sie es nur erhöhen oder senken. |
| Zählen Pflicht, Befugnis oder Ermessen im Hintergrund? | Nein, dafür gibt es `related_to`. Runde 6 hatte das beim Ermessen einmal anders entschieden (`r6:ermessen`). |
| Bleibt eine Abkürzung neben dem längeren Weg? | Nur, wenn ein Zitat beide Enden direkt verbindet. |
| Darf `B triggers A` neben `A requires B` stehen? | Ja, wenn jede Richtung ein eigenes Zitat hat. |
| Mehrere `requires` an einem Begriff? | Alle sind nötig. „Eines davon“ lässt sich noch nicht ausdrücken und bleibt draußen. |

## Zählregel

Eine Änderung braucht mindestens eine Stimme von Google und eine von OpenAI für **dasselbe** Ergebnis und höchstens eine gezählte Stimme für etwas anderes. Sonst bleibt alles, wie es ist. Claude hat die Fälle gebaut; Claude-Stimmen werden aufgeführt, aber nicht gezählt. Lehnen alle eine Verbindung ab, nennen aber verschiedene Ergebnisse, bleibt sie und kommt auf eine Nachprüfliste. Wortlaut: [`rule.json`](rule.json). Die Zählung steht in [`tally.mjs`](tally.mjs) und wurde vorab mit erfundenen Stimmen getestet.

## Was nicht zur Abstimmung steht

- **Neun Vorschläge** sind vorher ausgeschieden: fünf nach der Regel zu Ermessen und Befugnis, vier, weil sie eine Verbindung an einem fast gleichen Begriff wiederholen ([`declined.json`](declined.json)).
- **Fast gleiche Begriffe** werden hier nicht zusammengelegt. Sie sind auch kein Grund, eine Verbindung zu streichen. Hinweise darauf gehören in `general`.

## Ablauf

```sh
npm run build:packages
node data/reviews/round-11/build-cases.mjs --gii <Archiv 2026-12-02> --gii <Archiv 2026-12-22> --check
node data/reviews/round-11/review.mjs --gii … --part a --vote <Stimmdatei>
node data/reviews/round-11/review.mjs --gii … --count --controls <Liste>
```

`rule.json` trägt seit dem 2026-12-23 das Datum in `fixedAt`. Seitdem ändern sich weder Fälle noch Regel; `build-cases.mjs` schreibt sie nicht mehr neu. Die Stimmen liegen in `votes-a/` und `votes-b/`. Alle Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).
