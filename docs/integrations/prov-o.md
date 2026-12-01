# Herkunft und Fassungen (PROV-O)

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Für jede Stimme bleibt nachvollziehbar, von welchem Pseudonym sie stammt, wann sie gespeichert wurde und für welche Fassung sie gilt.

## Stand

Der reine PROV-O-Writer liegt in [`packages/prov`](../../packages/prov/README.md) (`@mappingthelaw/prov`), der Git-Verlauf bleibt im Skript `npm run export:prov`. Die Ausgabe stimmt bytegenau mit dem früheren Skript überein. Release 0.1.0 enthält noch keine Fachstimmen (0 Tripel). RDFLib 7.6.0 prüft den Stimmenverlauf samt Streitfall, veralteter Quelle und Widerruf sowohl im [synthetischen Standardsbeispiel](../../fixtures/synthetic-standards/README.md) als auch über `uv run packages/prov/test/verify-prov.py` samt Gegenproben.

## Grenzen

Eine Prüfsumme zeigt, dass eine Datei unverändert ist. Sie belegt weder, wer sie geschrieben hat, noch ob der Inhalt stimmt.

## Nächster Schritt

Herkunftsangaben auch für FIM-, ELI- und Zuordnungs-Stände ergänzen und für signierte Releases (E7) vorbereiten.
