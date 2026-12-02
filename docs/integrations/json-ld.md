# JSON-LD

> Stand 02.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Dieselbe Datei lässt sich als gewöhnliches JSON lesen und mit anderen offenen Daten verknüpfen.

## Stand

Der Export in `packages/open-data` lässt sich über `npm run --silent export:jsonld -- data/releases/0.2.0` lokal ausführen. RDFLib liest alle 666 Verbindungen mit Richtung, Fachstatus und Belegdatum. Den Prüflauf startet `MTL_RELEASE=data/releases/0.2.0 uv run packages/open-data/test/verify-jsonld.py` nach dem Paket-Build.

Wie die JSON-Standards an einer Verbindung zusammenspielen, zeigt die Demo unter `#standards/json`.

## Grenzen

Jede Verbindung ist ein `rdf:Statement` mit Fachstatus, nie eine einfache Aussage. Sonst stünde sie als Tatsache da.

## Nächster Schritt

Den Import in ein weiteres Graphwerkzeug erproben. Am 30.11.2026 stimmte die veröffentlichte Datei `data/releases/0.1.0/graph.json` mit dem Build überein.
