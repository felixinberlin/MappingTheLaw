# SPARQL

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Fragen über mehrere Verbindungen hinweg, zum Beispiel: Welche ungeprüften Verbindungen hängen an § 66 SGB I?

## Stand

Fünf SPARQL-1.1-Abfragen liegen im Ordner [`queries/`](../../queries/README.md) samt erwarteten Ergebnissen für Release 0.1.0 (`queries/expected-0.1.0.json`) und Beispielansicht unter `#standards/s8` in der Demo:

| Datei | Frage | Zeilen (Release 0.1.0) |
| --- | --- | ---: |
| `status-summary.rq` | Verbindungen nach Fachstatus und Belegstand zählen | 1 (`offen`, `ausstehend`, `668`) |
| `unreviewed-by-norm.rq` | Offene Verbindungen zu § 66 SGB I (Zielnorm oder Beleg) | 34 |
| `concept-chains-to-norm.rq` | Zweistufige Begriffsketten über `governed_by` auf § 66 SGB I | 22 |
| `model-disagreement-open.rq` | Offene Verbindungen mit Ablehnung oder Gegenvorschlag von Modellen | 68 |
| `mitwirkung-worklist.rq` | Prüfliste Mitwirkung (§§ 60–67 und § 65a SGB I) | 86 |

`uv run queries/verify.py` prüft alle fünf Abfragen mit **RDFLib 7.6.0** identisch gegen Turtle und JSON-LD, bestätigt den Fachstatus in jeder Antwort und prüft zwei Gegenproben (geänderter Fachstatus und direktes Tripel ohne `rdf:Statement`).

Für Release 0.2.0 vergleicht `MTL_RELEASE=data/releases/0.2.0 uv run queries/verify.py` die Ergebnisse beider Exporte. Die Tabelle und die Beispiele in der Demo bleiben auf 0.1.0 festgelegt.

## Grenzen

Jede Abfrage liest beschriebene Aussagen (`rdf:Statement`) statt direkter Kanten und nennt den Fachstatus. Modellergebnisse bleiben getrennt. Wir schreiben keine eigene Abfragesprache und planen keinen öffentlichen Abfragedienst.

## Nächster Schritt

Die Abfragen bei Bedarf mit einer zweiten unabhängigen SPARQL-Engine prüfen und weitere Prüflisten ergänzen.
