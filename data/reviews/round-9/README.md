# Runde 9 · Grobe und genaue Norm am selben Begriff

Datenstand 2026-12-22 · Gesetzesarchiv 2026-12-02 · Basis: Release 0.6.0 nach [Runde 8](../round-8/README.md)

Manche Begriffe führten zugleich zu einem ganzen Paragrafen und zu einem Satz daraus. Runde 9 fragte in 22 Fällen: **Sagt die gröbere Zuordnung neben der genaueren noch etwas Eigenes?** Acht Zuordnungen entfallen, 14 Fälle bleiben. Alle Verbindungen bleiben fachlich offen.

## Eine informierte Prüfung, keine blinde

Anders als in den Runden 7 und 8 kannten die Prüfer den Graphen, die Gesetzestexte, frühere Stimmen und den Zweck der Frage. Sie sollten die Stimmen der laufenden Runde erst nach ihrer eigenen lesen. Das bringt mehr Sachkenntnis, aber weniger Unabhängigkeit: Ein Modell kann sich an eine frühere Entscheidung anlehnen.

## Regel (vor der ersten Stimme festgelegt)

Eine Zuordnung entfällt nur, wenn mindestens ein Modell von Google und eines von OpenAI dieselbe Löschung wählen und höchstens eine gezählte Stimme etwas anderes sagt. Claude hat die Fälle gebaut; Claude-Stimmen würden aufgeführt, aber nicht gezählt. Wortlaut: [`rule.json`](rule.json).

## Stimmen

Drei Modelle, 66 Antworten, alle Zitate stehen wörtlich im Gesetz: `Gemini Neon (XHigh)` (Google), `GPT-6.2 Sol (High)` und `gpt-6.3-astra (high)` (beide OpenAI).

## Entfallen (8)

| Fall | Begriff | entfällt | bleibt |
| --- | --- | --- | --- |
| `R9-02` | Betriebskostennachforderung | § 22 Abs. 1 SGB II | § 22 Abs. 1 Satz 1 SGB II |
| `R9-06` | Aufforderung zur Beantragung einer vorzeitigen Altersrente | § 12a Satz 2 Nr. 1 SGB II | § 12a SGB II |
| `R9-08` | Anerkennung von Garagen-/Stellplatzkosten als Unterkunftskosten | § 22 Abs. 1 SGB II | § 22 Abs. 1 Satz 1 SGB II |
| `R9-09` | Privathaftpflichtversicherung als Unterkunftskosten | § 22 Abs. 1 SGB II | § 22 Abs. 1 Satz 1 SGB II |
| `R9-10` | Antragstellung auf Bedarfe für Unterkunft und Heizung | § 37 Abs. 1 Satz 1 SGB II | § 37 Abs. 1 SGB II |
| `R9-11` | Antragstellung auf Bedarfe für Unterkunft und Heizung | § 37 SGB II | § 37 Abs. 1 SGB II |
| `R9-18` | Weiterbewilligungsantrag | § 37 SGB II | § 37 Abs. 1 SGB II |
| `R9-19` | Begrenzung der Leistungsminderung auf 30 Prozent | § 31a Abs. 4 SGB II | § 31a Abs. 4 Satz 1 SGB II |

Zitate der entfallenen Zuordnungen hängen jetzt an der verbliebenen Zuordnung, die sie abdeckt.

## Was offen blieb

- **`R9-01` und `R9-04`:** § 24 Abs. 1 SGB X besteht aus einem einzigen Satz und stand trotzdem zweimal im Graphen. Alle drei Modelle hielten eine der beiden Zuordnungen für überflüssig, aber nicht dieselbe. Die Regel griff deshalb nicht. Félix Martínez hat danach entschieden, `sgb10_24` zu behalten ([`decisions.json`](../round-10/decisions.json)). Das ist Datenpflege, keine Abstimmung und keine fachliche Freigabe.
- **Schwäche der Frage:** Sie fragte nur nach der gröberen Zuordnung. Ob die genauere neben der gröberen etwas Eigenes sagt, kam erst in [Runde 10](../round-10/README.md) dazu.

## Dateien

`cases.json` (Fälle) · `rule.json` (Regel und Prüfsumme der Fälle) · `votes/` (Originalstimmen). Der [Bau von 0.6.0](../release-0.6.0/rounds-9-10.mjs) prüft jedes Zitat und zählt neu aus; das Ergebnis steht unter `roundNine` in [`review.json`](../../releases/0.6.0/review.json).
