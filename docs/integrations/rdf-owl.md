# RDF und OWL

> Stand 30.11.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Andere Graphwerkzeuge können den Release ohne eigenen Adapter lesen. RDF ist auch die Grundlage für SHACL und SPARQL. Ein kleines OWL-Vokabular erklärt unsere Begriffe und Beziehungsarten.

## Stand

`packages/release-rdf` erstellt den RDF-Graphen aus dem JSON-LD-Export. `packages/rdf` schreibt ihn als Turtle oder N-Triples und kommt ohne weitere Pakete aus. Darauf baut auch [SKOS für eigene Begriffe](skos.md) auf. So legt nur eine Stelle fest, was im Graphen steht. Unbekannte JSON-LD-Formen führen zu einem Fehler und werden nicht ausgelassen.

| Befehl | Ausgabe |
| --- | --- |
| `npm run --silent export:rdf -- data/releases/0.2.0` | Graph als Turtle |
| `npm run --silent export:rdf -- data/releases/0.2.0 --format ntriples` | Graph als N-Triples |
| `npm run --silent export:rdf -- --vocabulary` | Vokabular als Turtle |

Vor der ersten Ausführung die Pakete mit `npm run build:packages` bauen. `uv run packages/release-rdf/test/verify-rdf.py` prüft die Ausgaben für 0.1.0 danach mit RDFLib 7.6.0:

- JSON-LD, Turtle und N-Triples enthalten denselben Graphen (je 17.447 Tripel). Verglichen werden die Graphen, weil namenlose Knoten in jedem Format anders heißen können.
- Alle 668 Verbindungen haben genau einen Fachstatus. Keine steht zusätzlich als direkte Aussage im Graphen.
- Ein geänderter Fachstatus und ein geänderter Quellenstand fallen beim Vergleich auf.
- Jeder verwendete `mtl:`-Begriff aus dem Release und dem PROV-Testbeispiel ist erklärt.

JSON-LD und PROV-O verwenden jetzt dieselbe Adresse für `mtl:`: `https://mappingthelaw.org/ns#`. SSSOM nutzt das Kürzel `mtl:` weiterhin für Kennungen unter `https://mappingthelaw.org/id/`. Die vollständigen Adressen unterscheiden sich.

Die Downloads stehen auf der Datenseite und unter `#standards/s6`. Die OpenAPI-Datei beschreibt Graph und Datensatzbeschreibung im JSON-Format.

## Grenzen

- Das Vokabular benennt und erklärt Begriffe. Regeln wie `rdfs:domain`, `rdfs:subClassOf` oder `owl:SymmetricProperty` fehlen absichtlich. Programme könnten daraus Schlüsse ziehen, die niemand geprüft hat.
- RDF zeigt nicht, ob eine Verbindung fachlich stimmt.
- Die Adressen unter `mappingthelaw.org` sind vorläufig und lassen sich nicht aufrufen.
- `packages/rdf` liest nur die JSON-LD-Formen unserer Exporte. Es ist kein allgemeiner JSON-LD-Leser.

## Nächster Schritt

Der [SHACL-Prüflauf](shacl.md) prüft 0.2.0 als Turtle und JSON-LD.
