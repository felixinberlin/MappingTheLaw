# LegalRuleML

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Ein Format, um geprüfte Regeln mit Ausnahmen und Geltungszeit auszutauschen.

## Stand

Die fachlichen Voraussetzungen, Abbruchgründe und Elementzuordnungen sind in [Kriterien für LegalRuleML-Regeln](../notes/s14-legalruleml-rules.md) beschrieben; ein wohlgeformtes synthetisches OASIS-LegalRuleML-1.0-Beispiel liegt unter [`fixtures/legalruleml/synthetic-example.lrml.xml`](../../fixtures/legalruleml/synthetic-example.lrml.xml) (`test/legalruleml-spec.test.mjs`). Code (`packages/legalruleml`) folgt bewusst noch nicht, weil Release 0.1.0 keine fachlich bestätigten Verbindungen enthält.

## Grenzen

Aus „setzt voraus“ (`requires`) und „Ausnahme zu“ (`exception_to`) entsteht keine vollständige Regel: Bedingungen, Verneinungen, Ermessen, unbestimmte Rechtsbegriffe und die Reihenfolge von Ausnahmen (`Overrides`) fehlen. Ungeprüfte oder unbefristete Verbindungen werden abgelehnt.

## Nächster Schritt

Sobald erste Verbindungen fachlich bestätigt (`fachlich_bestaetigt`) und juristisch für eine Regelform freigegeben sind, `packages/legalruleml` mit Prüfung gegen das offizielle OASIS-XSD umsetzen.
