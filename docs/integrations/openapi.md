# OpenAPI

> Stand 02.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Beschreibt maschinenlesbar, welche Dateien eines Releases es gibt und wie sie aufgebaut sind.

## Stand

Der Build stellt `openapi.json` und zwei statische GET-Adressen pro Release für 0.1.0 und 0.2.0 bereit.

| Pfad relativ zur Website | Antwort |
| --- | --- |
| `data/releases/0.2.0/graph.json` | Qualifizierter Graph als JSON-LD |
| `data/releases/0.2.0/dataset.json` | schema.org-Datensatzbeschreibung als JSON-LD |

Die Dateien werden als `application/json` ausgeliefert. Die JSON-LD-Kontexte stehen in den Dateien.
Die Datenseite unter `data/releases/0.2.0/` verlinkt die Downloads und bindet die Datensatzbeschreibung in HTML ein.

Nach `npm run build` prüft `uv run schemas/openapi/verify.py` die fertige OpenAPI-Datei mit einem unabhängigen Werkzeug.
`npm test` ruft die Dateien beider Releases eines lokalen Builds unter einem Website-Unterpfad ab und prüft ihre JSON-Schemas.

Wie die JSON-Standards an einer Verbindung zusammenspielen, zeigt die Demo unter `#standards/json`.

## Grenzen

Es gibt keinen Server mit einer Schnittstelle, nur Dateien. Nur diese werden beschrieben.

## Nächster Schritt

Die Beschreibung mit einem weiteren Programm zum Abrufen erproben. Am 30.11.2026 lieferte GitHub Pages beide Dateien mit Status 200 als `application/json` aus.
