# Synthetisches Standardsbeispiel

Die Seiten zu PROV-O (`#standards/s9`) und SSSOM (`#standards/s2`) und die Tests verwenden diesen Graphausschnitt in Version 0.1.0. Alle Abstimmungen,
Prüfungen und Zeitpunkte sind simuliert. Die Fundstelle zu § 60 SGB I dient als Beispiel für einen datierten Beleg.
Ein Download enthält den gesamten simulierten Stimmenverlauf, der andere die beiden Begriffszuordnungen.

## Personas wiederverwenden

`personas.ts` enthält stabile IDs für Beratung, Anwaltschaft, Forschung, Verwaltung und einen Gast.
Die ersten vier simulieren stimmberechtigte Rollen. Der Gast liefert einen Hinweis. Die IDs und Profile sind für
Demos und Tests bestimmt. In neuen Szenarien können die Personas unterschiedliche Positionen einnehmen.

`fixture.ts` zeigt die Einzelprüfung, Bestätigung mit Enthaltung, einen Widerspruch, der eine frühere Stimme ersetzt,
und den Wechsel auf eine neue Fassung. Die neue Fassung ändert den Geltungsbereich und macht die bisherigen Stimmen
veraltet. Das Beispiel trägt keine Stimmen in den veröffentlichten Graphen ein.

## Exporte unabhängig prüfen

```sh
npm run build:packages
uv run --prerelease=allow fixtures/synthetic-standards/verify.py
```

RDFLib prüft Verknüpfungen der Stimmen zu Personas, Fassungen, Belegen und Zeitpunkten.
sssom-py validiert die zwei Zuordnungen gegen sein Schema. Der Prüflauf kontrolliert auch die Prädikate und Prüfmetadaten.
Die Python-Werkzeuge laufen isoliert. Die erstmalige Auflösung benötigt Zugriff auf den Paketindex.
`npm run check` bleibt offline und prüft die Fachstatus, die SSSOM-Rücklesbarkeit und die Website.
