# Synthetisches LegalRuleML-Beispiel (S14)

`synthetic-example.lrml.xml` ist eine frei erfundene Beispiel-Datei im Format OASIS LegalRuleML 1.0 für eine fiktive Übungspflicht mit einer Ausnahme (`lrml:Overrides`) und begrenzter Geltungszeit.

- **Nur synthetisch:** Alle Adressen nutzen `https://example.invalid/` und verweisen auf keine echte Norm und keine Verbindung aus Release `0.1.0`.
- **Keine Rechtsauskunft und kein Code-Export:** Solange keine fachlich bestätigten Verbindungen (`fachlich_bestaetigt`) und keine juristische Begleitung für die Regelform vorliegen, bleibt es bei der Abgrenzung in [`docs/notes/s14-legalruleml-rules.md`](../../docs/notes/s14-legalruleml-rules.md) ohne `packages/legalruleml`-Paket.
- **Schema-Prüfung:** Die Datei ist wohlgeformtes XML (`test/legalruleml-spec.test.mjs`). Eine Prüfung gegen das offizielle OASIS-XSD folgt erst zusammen mit einem künftigen Code-Paket.
