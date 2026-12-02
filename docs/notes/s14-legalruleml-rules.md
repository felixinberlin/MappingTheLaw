# Kriterien für LegalRuleML-Regeln (S14)

> Stand 01.12.2026 · Bauplan: [S14](../standards-plan.md) · Integration: [LegalRuleML](../integrations/legalruleml.md)

LegalRuleML steht am Ende der Standard-Reihe, weil jede Regel eine starke fachliche Aussage über Pflichten, Ausnahmen und Zeitbereiche ausdrückt. Die veröffentlichten Releases enthalten noch keine fachlich bestätigten Verbindungen; deshalb entsteht zunächst nur diese Abgrenzung mit einem synthetischen Beispiel. Ein Exportpaket (`packages/legalruleml`) folgt erst, sobald bestätigte Verbindungen und eine fachliche Begleitung vorliegen.

## Voraussetzungen für eine Regel

Eine Verbindung oder Gruppe von Verbindungen darf nur dann in LegalRuleML übertragen werden, wenn alle fünf Punkte gleichzeitig erfüllt sind:

1. **Bestätigter Fachstatus:** `expertStatus === "fachlich_bestaetigt"` (Quorum und Rollenvielfalt erreicht; nicht `offen`, `strittig`, `fachlich_abgelehnt` oder `korrektur_vorgeschlagen`).
2. **Geprüfte Belege:** `evidenceStatus === "geprueft"` mit aktueller Fundstelle und aktuellem Quellenstand ohne offene Drift-Warnung.
3. **Eindeutige Geltungszeit:** `applicability.mode` ist nicht `unspecified`, und Anfangs- oder Enddaten sind ausdrücklich belegt.
4. **Fachlich geprüfte Regelform:** Eine Juristin oder ein Jurist hat die Bedingungen, Verneinungen, die deontische Einordnung (Pflicht, Verbot, Erlaubnis) und die Vorrangfolge von Ausnahmen (`Overrides`) ausdrücklich freigegeben.
5. **Rückverweis auf den Release:** Jede Regel nennt in `LegalSources` / `References` die genaue `relationId` und den zugehörigen `relationDigest`.

## Ausschluss- und Abbruchgründe

Ein künftiger Exporter muss bei folgenden Fällen mit einer klaren Begründung abbrechen und darf keine Regel ausgeben:

- **Fehlende Bestätigung:** Jede Verbindung mit einem anderen `expertStatus` als `fachlich_bestaetigt` oder mit `evidenceStatus !== "geprueft"`.
- **Rohe Graphkanten ohne Regelprüfung:** Reine `requires`- oder `exception_to`-Verbindungen genügen nicht, weil sie weder Bedingungen noch Verneinungen oder Vorrangregeln festlegen.
- **Ermessen:** Normen mit behördlichem Ermessen (etwa „kann“-Vorschriften) lassen sich nicht als automatische Rechtsfolge ohne Hinweis auf die Ermessensausübung darstellen.
- **Unbestimmte Rechtsbegriffe:** Begriffe wie „angemessene Frist“ oder „wichtiger Grund“ bleiben ohne ausdrückliche fachliche Eingabeforderung und Enthaltungsregel (`shouldAbstain`) ausgeschlossen.
- **Unbestimmter Zeitraum oder Quellenänderung:** `applicability.mode === "unspecified"` sowie offene Quellenänderungen aus der Drift-Prüfung.

## Abbildung auf OASIS LegalRuleML 1.0

| Graph- oder Release-Angabe | Element in LegalRuleML 1.0 | Hinweis |
| --- | --- | --- |
| Norm mit Fundstelle und Quellenstand | `lrml:LegalSources` / `lrml:LegalSource` | nur geprüfte Fundstellen; keine erfundenen ELI-Kennungen |
| `relationId` und `relationDigest` | `lrml:References` / `lrml:Reference` | macht jede Änderung am Digest nachvollziehbar |
| Geltungszeitraum (`from`, `until`) | `lrml:TimeInstants` / `lrml:TemporalCharacteristics` | bei `unspecified` Abbruch |
| Bestätigte Hauptaussage | `lrml:PrescriptiveStatement` (mit `ruleml:Rule`) | erst nach fachlicher Freigabe |
| Geprüfte Ausnahme mit Vorrang | `lrml:OverrideStatement` / `lrml:Overrides` | Vorrangfolge muss ausdrücklich geprüft sein |
| Pseudonyme Fachprüfung | `lrml:Context` / `lrml:Association` | trennt Urheber der Auslegung von der Rechtsquelle |

## Synthetisches Beispiel

Das erfundene Beispiel [`fixtures/legalruleml/synthetic-example.lrml.xml`](../../fixtures/legalruleml/synthetic-example.lrml.xml) zeigt diesen Aufbau an einer fiktiven Übungspflicht („Vorlage eines Übungsnachweises“) samt Ausnahme („Nachweis liegt bereits vor“), ausdrücklichem `lrml:Overrides` und festem Zeitraum im Jahr 2026. Es verweist ausschließlich auf `https://example.invalid/` und trifft keine Aussage über reales Sozialrecht.
