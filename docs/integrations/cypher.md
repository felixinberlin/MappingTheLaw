# Neo4j und Cypher

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Der Graph lässt sich in einer Graphdatenbank erkunden, zum Beispiel mit Wegen zwischen zwei Begriffen.

## Stand

In [`packages/open-data`](../../packages/open-data/README.md), mit eigenen Tests. `node packages/open-data/test/verify-cypher.mjs` importiert Release 0.1.0 zweimal hintereinander in einen lokalen **Neo4j-5.26.34**-Container und bestätigt idempotent 262 `Concept`-Knoten, 186 `Norm`-Knoten, 668 Relationen (alle mit `expertStatus: 'offen'` und `evidenceStatus: 'ausstehend'`), die beiden `UNIQUE`-Constraints sowie eine absichtliche Gegenprobe ohne `expertStatus`.

## Grenzen

Der Fachstatus bleibt an jeder Verbindung. Der Modellwert (`modelScore`) ist als Modellergebnis gekennzeichnet. Beleg-Fundstellen (`evidence`) und einzelne Modellzählungen werden im kompakten Cypher-Export ausgelassen und bleiben in JSON-LD und RDF.

## Nächster Schritt

Dokumentierte Beispiel-Abfragen für Pfadanalysen ergänzen und optional geprüfte FIM-Leistungen als klar getrennte Zusatzdatei exportieren.
