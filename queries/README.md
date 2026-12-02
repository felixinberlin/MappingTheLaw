# SPARQL-Abfragen für Graph-Releases

Geprüfte SPARQL-1.1-Abfragen auf den RDF-Export von Mapping the Law (`graph.ttl` und `graph.json`).

## Regeln

- **Keine direkten Tripel:** Jede Abfrage liest beschriebene Aussagen (`rdf:Statement`) und nie vereinfachte Kanten wie `?a mtl:requires ?b`.
- **Immer mit Fachstatus:** Jede Abfrage gibt `mtl:expertStatus` zurück (oder zählt danach). Modellergebnisse (`mtl:modelResult`) bleiben getrennt.
- **Kein öffentlicher Abfragedienst:** Die Dateien laufen lokal gegen statische Release-Exporte.

## Enthaltene Abfragen (Release 0.1.0)

| Datei | Frage | Erwartete Zeilen |
| --- | --- | ---: |
| `status-summary.rq` | Verbindungen nach Fachstatus und Belegstand zählen | 1 (`offen`, `ausstehend`, `668`) |
| `unreviewed-by-norm.rq` | Offene Verbindungen zu § 66 SGB I (Zielnorm oder Beleg) | 34 |
| `concept-chains-to-norm.rq` | Zweistufige Begriffsketten über `governed_by` auf § 66 SGB I | 22 |
| `model-disagreement-open.rq` | Offene Verbindungen mit Ablehnung oder Gegenvorschlag von Modellen | 68 |
| `mitwirkung-worklist.rq` | Prüfliste Mitwirkung (§§ 60–67 und § 65a SGB I) | 86 |

## Unabhängige Prüfung

```sh
uv run queries/verify.py
MTL_RELEASE=data/releases/0.2.0 uv run queries/verify.py
```

Das Skript prüft mit **RDFLib 7.6.0** offline beide Formate (`graph.ttl` aus `scripts/export-rdf.mjs` und `graph.json` aus `scripts/export-jsonld.mjs`), vergleicht alle Ergebnismengen auf Gleichheit, prüft die aktuellen Statuszählungen gegen die Quelldateien und hält 0.1.0 zusätzlich gegen die erwarteten Ergebnisse in `expected-0.1.0.json` und bestätigt über absichtliche Gegenproben:

1. Eine geänderte `mtl:expertStatus`-Aussage verschiebt die Zählung in `status-summary.rq` und entfernt die Verbindung aus `unreviewed-by-norm.rq`.
2. Ein direktes Tripel ohne `rdf:Statement` wird von keiner Abfrage zurückgegeben.
