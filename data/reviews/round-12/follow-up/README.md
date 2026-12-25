# Runde 12 · Nachabstimmung

> **Festgeschrieben am 2026-12-24, vor der ersten neuen Stimme.** Wer hier noch abstimmt, liest vorher weder die Stimmen noch das Ergebnis der ersten Abstimmung.

24 Fälle ([`cases.json`](cases.json)):

- **23 Fälle aus Runde 12**, wörtlich übernommen und mit derselben Nummer. Bei einigen stehen unter `alsoRead` weitere Absätze derselben Gesetze oder des Gesetzes, auf das der Fall verweist. `readTogether` nennt Fälle mit ähnlicher Frage: Gleiche Gründe sollen dort zu gleichen Antworten führen.
- **Ein neuer Fall mit einem anderen Typ**, R12-C01: Vorläufige Angaben (Anlage EKS) `evidence_for` Vorläufige Entscheidung. Was der Typ bedeutet, steht in [`rule.json`](rule.json) unter `evidence_for`.

Warum ein Fall dabei ist, steht hier absichtlich nicht. Es ist kein Hinweis auf eine richtige Antwort.

Bedeutung, drei Fragen und Regeln zum Aufbau des Graphen gelten unverändert aus [`../rule.json`](../rule.json).

## Zählregel

Die ersten Stimmen bleiben gültig, die neuen kommen dazu. Über alle Stimmen eines Falls gilt dieselbe Regel wie bisher: **mindestens eine Stimme von Google und eine von OpenAI für dasselbe Ergebnis und höchstens eine gezählte Stimme für etwas anderes.** Sonst bleibt der Graph, wie er ist, und der Fall gilt als nicht geklärt.

Es gibt je eine neue Stimme von Google und OpenAI. Danach wird nicht weiter abgestimmt, bis ein Ergebnis passt. Claude hat die Fälle gebaut; Claude-Stimmen zählen nicht. Kontrollfälle gibt es diesmal keine.

[`tally.mjs`](tally.mjs) ist mit erfundenen Stimmen getestet.

```sh
node data/reviews/round-12/follow-up/build-cases.mjs --gii <Archiv 2026-12-02> --gii <Archiv 2026-12-22> --check
node data/reviews/round-12/follow-up/review.mjs --gii … --vote <Stimmdatei>
node data/reviews/round-12/follow-up/review.mjs --gii … --count
```

## Ergebnis

Gezählt am 2026-12-24 mit je einer neuen Stimme von Google (`gemini-neon-medium`) und OpenAI (`openai-r12-second-1224`): [`result.json`](result.json). Übernommen in [Release 0.8.0](../../release-0.8.0/README.md) (mit den [Korrekturen vor der Veröffentlichung](../../release-0.8.0/corrections.json)). 15 der 24 Fälle sind geklärt, 9 nicht.

| Ergebnis | Fälle |
| --- | --- |
| Verbindung entfällt | 9: A01, A02, A08, A13, A17, A18, A30, A58, A59 |
| Verbindung bleibt, geklärt | 1: A03 |
| Verbindung bleibt, **nicht geklärt** | 6: A32, A34, A50, A51, A53, A57 |
| kommt dazu | 2: B29, C01 (`evidence_for`) |
| kommt nicht dazu, geklärt | 3: B25, B27, B42 |
| kommt nicht dazu, **nicht geklärt** | 3: B10, B21, B35. B10 war in der ersten Zählung noch angenommen. |

Zusammen mit der ersten Zählung und [`decisions.json`](../decisions.json) hätte der Graph 844 statt 837 Verbindungen, davon 69 statt 63 `triggers`, ohne Kreis und ohne Begriff, der jede Verbindung verliert.

## Zweite Lesung

[`second-reading.json`](second-reading.json): Claude Opus 5.6 hat jede Verbindung, die sich ändern würde, mit beiden Definitionen am Gesetzestext gelesen. **Das ist keine Stimme und keine Freigabe**, sondern eine Liste von Vorschlägen, über die Félix Martínez entscheidet. Claude hat auch die Fälle gebaut; ein Modell eines anderen Anbieters sollte einen Release-Entwurf zusätzlich lesen.

- **Zwei neue Verbindungen zurückgestellt** (Entscheidung von Félix Martínez, 2026-12-24)**:** B37 (Verwaltungsakt → Bekanntgabe) steht gegen ein `requires` in derselben Richtung. B06 (Widerspruchsbescheid → Präklusion) gilt nur bei der abschließenden Entscheidung, der Begriff umfasst aber jeden Widerspruchsbescheid. So sind es 842 Verbindungen und 67 `triggers`.
- **Acht genauere Zitate** für sieben Verbindungen, alle im Archiv gefunden.
- **Sechs Hinweise zur Reichweite** und drei Lücken, vor allem: Für die Aufhebung nach § 48 SGB X fehlt ein Begriff.

Eine Modellprüfung, keine Rechtsberatung. Alle Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).
