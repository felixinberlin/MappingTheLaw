# schema.org

> Stand 30.11.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Suchmaschinen können den Release und seine Seiten besser finden. Über die Rechtslage sagt das nichts aus.

## Stand

Der Export in `packages/schema-org` liefert Dataset, DefinedTermSet und Verweise auf Normen mit Link und Quellenstand. RDFLib liest die eingebettete JSON-LD-Ausgabe offline. Typen und Eigenschaften wurden gegen das archivierte schema.org-Vokabular 30.1 geprüft. Beide öffentlichen URLs werden beim Aufruf übergeben.

Wie die JSON-Standards an einer Verbindung zusammenspielen, zeigt die Demo unter `#standards/json`.

## Grenzen

Ein Begriff ist nicht automatisch eine Verwaltungsleistung: Eine Frist oder ein Bescheid ist kein `GovernmentService`. Mapping the Law ist auch nicht der Anbieter einer Leistung.

## Nächster Schritt

Prüfen, ob eine Suchmaschine die Angaben liest. Die Datenseiten für 0.1.0 und 0.2.0 binden dieselben Metadaten ein wie der jeweilige Download `dataset.json`. Am 30.11.2026 stimmten beide veröffentlichten Dateien mit dem Build überein.
