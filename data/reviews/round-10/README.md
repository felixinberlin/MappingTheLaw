# Runde 10 · Fehlende Normen, Zeiträume und Definitionen

Datenstand 2026-12-22 · Gesetzesarchiv 2026-12-02, BEEG vom 2026-12-22 · Basis: Release 0.6.0 nach Runde 8, mit den Ergebnissen aus [Runde 9](../round-9/README.md)

Runde 10 schließt die Prüfungen für 0.6.0 ab. 148 Fälle in zwei Teilen: Teil A fragt nach fehlenden Zuordnungen, Zeiträumen und Doppeln, Teil B nach 88 Definitionen und 61 dazu angebotenen Zuordnungen. **Alle Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).**

| Frage | Fälle | übernommen | bleibt wie bisher |
| --- | ---: | ---: | ---: |
| A · Fehlende Zuordnung ergänzen? | 16 | 12 | 4 |
| A · Geltung eines Begriffs ändern? | 4 | 3 | 1 |
| A · Zeitraum einer Zuordnung ändern? | 29 | 18 | 11 |
| A · Doppel aus grober und genauer Stelle entfernen? | 11 | 7 | 4 |
| B · Neue Definition? | 88 | 27 | 61 |
| B · Angebotene Zuordnung zum Begriff? | 61 | 39 | 22 |

Zwei der 18 neuen Zeiträume waren nicht mehr nötig: Die Verbindungen (`R10-P19`, `R10-P24`) entfallen als Doppel.

## Eine informierte Prüfung, keine blinde

Die Prüfer durften alle Werkzeuge, Quellen und früheren Entscheidungen nutzen. Nur die Stimmen dieser Runde sollten sie erst nach ihrer eigenen lesen. Vorgeschlagen hat Teil A `claude-opus-5-6`, ebenso fünf Definitionen in Teil B. Die übrigen 83 Definitionen warten seit [Runde 2](../release-0.2.0/README.md); welches Modell sie schrieb, ist nicht festgehalten.

## Regel (vor der ersten Stimme festgelegt)

Eine Änderung braucht mindestens eine Stimme von Google und eine von OpenAI für **dieselbe** Änderung, jeweils mit wörtlichem Zitat, und höchstens eine gezählte Stimme für etwas anderes. Wortlaut: [`rule.json`](rule.json).

- **Eine Korrektur ist keine Zustimmung.** Wer eine Definition mit `fix` umformuliert, lehnt den vorgelegten Text ab. Das gilt auch, wenn beide korrigieren, denn ihre Texte unterscheiden sich.
- **Zuordnungen zählen einzeln**, unabhängig davon, ob die Definition durchkam.
- **Uneinige Zeiträume:** Stimmen beide einer neuen Zuordnung zu, nennen aber verschiedene Zeiträume, gilt sie als „nicht festgelegt“.

## Stimmen

| Teil | Google | OpenAI | Antworten | Zitate gültig |
| --- | --- | --- | ---: | ---: |
| A (60 Fälle) | `Gemini Carbon (High)` | `gpt-6.3-astra` | 120 | alle |
| B (88 Fälle) | `Gemini Neon (High)` | `gpt-6.3-astra` | 176 | alle |

Die beiden OpenAI-Dateien nannten sich ursprünglich „Codex GPT-6“ und „Codex (GPT-6)“. Félix Martínez, der die Prüfung gestartet hat, hat den Modellnamen berichtigt. An den Antworten wurde nichts geändert.

Je Anbieter gibt es nur eine Stimme. Das ist weniger als in den Runden 7 bis 9. Jede Übernahme beruht also auf genau zwei zustimmenden Modellen.

## 51 neue Zuordnungen

<details>
<summary>Alle Zuordnungen mit Zeitraum</summary>

| Fall | Begriff | Norm | Geltung |
| --- | --- | --- | --- |
| `R10-L01` | Aufforderung zur Beantragung einer vorzeitigen Altersrente | § 5 Abs. 3 Satz 1 SGB II | ohne Zeitangabe |
| `R10-L02` | Weiterbewilligungsantrag | § 41 Abs. 3 SGB II | ohne Zeitangabe |
| `R10-L03` | Feststellung einer Pflichtverletzung und Minderung (Sanktion) | § 31 Abs. 1 SGB II | nicht festgelegt |
| `R10-L04` | Feststellung einer Pflichtverletzung und Minderung (Sanktion) | § 31 Abs. 2 SGB II | nicht festgelegt |
| `R10-L05` | Angemessenheit der Bedarfe für Unterkunft und Heizung | § 22 Abs. 1a Satz 1 SGB II | nicht festgelegt |
| `R10-L06` | Antragstellung auf Bedarfe für Unterkunft und Heizung | § 19 Abs. 1 Satz 3 SGB II | seit 2023-01-01 |
| `R10-L07` | Kostensenkungsverfahren und Kostensenkungsaufforderung | § 22 Abs. 1 Satz 11 SGB II | nicht festgelegt |
| `R10-L08` | Anhörung zum Meldeversäumnis | § 31a Abs. 2 SGB II | seit 2026-07-01 |
| `R10-L10` | Karenzzeit für Unterkunftskosten | § 22 Abs. 1 Satz 3 SGB II | nicht festgelegt |
| `R10-L11` | Karenzzeit für Unterkunftskosten | § 22 Abs. 1 Satz 4 SGB II | nicht festgelegt |
| `R10-L12` | Karenzzeit für Unterkunftskosten | § 22 Abs. 1 Satz 5 SGB II | nicht festgelegt |
| `R10-L15` | Minderungszeitraum und Beginn | § 31b Abs. 2 Satz 1 SGB II | seit 2026-07-01 |
| `R10-D03` | Überhangregelung Weiterbildungsmaßnahmen 2024/2025 | § 66 Abs. 1 Satz 1 SGB II | seit 2025-01-01 |
| `R10-D05` | Zustimmung der Bundesagentur für Arbeit | § 4a Abs. 2 Satz 1 AufenthG | nicht festgelegt |
| `R10-D14` | Erreichbarkeitspflicht nach § 7b SGB II | § 7b Abs. 4 Satz 1 SGB II | nicht festgelegt |
| `R10-D21` | Rechtskreiswechsel AsylbLG zu SGB II | § 7 Abs. 1 Satz 2 Nr. 3 SGB II | nicht festgelegt |
| `R10-D21` | Rechtskreiswechsel AsylbLG zu SGB II | § 1 Abs. 3 Satz 1 AsylbLG | nicht festgelegt |
| `R10-D22` | Widerspruchsausschuss | § 36a Abs. 1 Satz 1 SGB IV | ohne Zeitangabe |
| `R10-D22` | Widerspruchsausschuss | § 36a Abs. 2 Satz 2 SGB IV | ohne Zeitangabe |
| `R10-D28` | Aussetzung des Vorrangs der vorgezogenen Altersrente (2023–2026) | § 65 Abs. 1 Satz 1 SGB II | 2023-01-01 bis 2026-12-31 |
| `R10-D29` | Anrechnung einer Bonuszahlung / Einmaleinnahme als Einkommen | § 11 Abs. 2 Satz 1 SGB II | ohne Zeitangabe |
| `R10-D29` | Anrechnung einer Bonuszahlung / Einmaleinnahme als Einkommen | § 11 Abs. 3 Satz 1 SGB II | ohne Zeitangabe |
| `R10-D37` | Antrags- und Rechtsbehelfsbefugnis des Jobcenters gegenüber anderen Trägern | § 5 Abs. 3 Satz 1 SGB II | nicht festgelegt |
| `R10-D43` | Verwendung von Vordrucken und Anlage EKS | § 60 Abs. 2 SGB I | nicht festgelegt |
| `R10-D44` | Vorläufigkeitserklärung / Zusicherung | § 41a Abs. 7 Satz 1 SGB II | ohne Zeitangabe |
| `R10-D44` | Vorläufigkeitserklärung / Zusicherung | § 41a Abs. 7 Satz 2 SGB II | ohne Zeitangabe |
| `R10-D46` | Weiterbildungsgeld | § 87a Abs. 3 Satz 1 SGB III | nicht festgelegt |
| `R10-D48` | Notwendigkeit der beruflichen Weiterbildung | § 81 Abs. 1a Satz 1 SGB III | ohne Zeitangabe |
| `R10-D51` | Zustellung | § 65 Abs. 1 Satz 1 SGB X | ohne Zeitangabe |
| `R10-D52` | Vorläufige Entscheidung | § 41a Abs. 2 Satz 1 SGB II | seit 2026-07-01 |
| `R10-D54` | Abschließende Bewilligung | § 41 Abs. 3 Satz 1 SGB II | ohne Zeitangabe |
| `R10-D54` | Abschließende Bewilligung | § 41a Abs. 3 Satz 1 SGB II | ohne Zeitangabe |
| `R10-D55` | Widerspruchsbescheid | § 85 Abs. 3 Satz 1 SGG | ohne Zeitangabe |
| `R10-D56` | Minderung Pflichtverletzung | § 31a Abs. 1 Satz 1 SGB II | seit 2026-07-01 |
| `R10-D56` | Minderung Pflichtverletzung | § 31a Abs. 7 Satz 1 SGB II | seit 2026-07-01 |
| `R10-D57` | Anrechnung von Elterngeld auf das Grundsicherungsgeld | § 10 Abs. 5 BEEG | ohne Zeitangabe |
| `R10-D61` | Eilklage / Einstweilige Anordnung | § 86b Abs. 3 Satz 1 SGG | ohne Zeitangabe |
| `R10-D63` | Kenntnis über die Rechtsfolgen | § 31 Abs. 1 Satz 1 SGB II | nicht festgelegt |
| `R10-D64` | Leistungsminderung SGB II | § 32 Abs. 1 Satz 1 SGB II | seit 2026-07-01 |
| `R10-D65` | Wiederholtes Meldeversäumnis | § 31a Abs. 4 Satz 1 SGB II | seit 2026-07-01 |
| `R10-D68` | Aufhebung der Minderung bei nachträglicher Mitwirkung | § 31b Abs. 2 Satz 2 SGB II | seit 2026-07-01 |
| `R10-D69` | Nachträgliche Mitwirkung / Bereiterklärung | § 31b Abs. 2 Satz 2 SGB II | seit 2026-07-01 |
| `R10-D70` | Fehlender Nachweis von Eigenbemühungen | § 31 Abs. 1 Satz 2 SGB II | nicht festgelegt |
| `R10-D71` | Pflichtverletzung | § 31 Abs. 2 Satz 1 SGB II | nicht festgelegt |
| `R10-D72` | Leistungsminderung bei Sperrzeit im SGB III | § 31a Abs. 1 Satz 1 SGB II | seit 2026-07-01 |
| `R10-D72` | Leistungsminderung bei Sperrzeit im SGB III | § 31a Abs. 1 Satz 3 SGB II | seit 2026-07-01 |
| `R10-D73` | Fristen bei Verwaltungsakten mit Dauerwirkung (2- und 10-Jahres-Frist) | § 45 Abs. 3 Satz 3 SGB X | nicht festgelegt |
| `R10-D73` | Fristen bei Verwaltungsakten mit Dauerwirkung (2- und 10-Jahres-Frist) | § 45 Abs. 3 Satz 4 SGB X | nicht festgelegt |
| `R10-D76` | Verjährung des Erstattungsanspruchs | § 52 Abs. 2 Satz 1 SGB X | nicht festgelegt |
| `R10-D86` | Sanktionsbescheid wegen Pflichtverletzung | § 31b Abs. 1 Satz 1 SGB II | ohne Zeitangabe |
| `R10-D86` | Sanktionsbescheid wegen Pflichtverletzung | § 31a Abs. 7 Satz 1 SGB II | seit 2026-07-01 |

</details>

Fünf Begriffe hatten bisher keine Norm und haben jetzt eine: Widerspruchsausschuss, Anrechnung einer Bonuszahlung, Vordrucke und Anlage EKS, Abschließende Bewilligung, Anrechnung von Elterngeld.

**Zweimal gefragt, anders entschieden.** Vier dieser Begriffe lagen schon in den Runden 7 oder 8 vor und kamen dort nicht durch. Runde 10 zeigte auch den Vorschlag für eine neue Definition und bot zum Teil andere Stellen an:

| Begriff | Früher | Jetzt übernommen |
| --- | --- | --- |
| Widerspruchsausschuss | `R7-15` (§ 36a SGB IV) offen, `R8-30` (§ 85 Abs. 2 SGG) offen | § 36a Abs. 1 Satz 1 und Abs. 2 Satz 2 SGB IV |
| Vordrucke und Anlage EKS | `R8-25` (§ 60 Abs. 2 Satz 1 SGB I) offen | § 60 Abs. 2 SGB I |
| Anrechnung einer Bonuszahlung | `R8-28` (§ 11 Abs. 2 Satz 1 SGB II) offen | § 11 Abs. 2 Satz 1 und Abs. 3 Satz 1 SGB II |
| Abschließende Bewilligung | § 41 SGB II in Runde 7 abgelehnt | § 41 Abs. 3 Satz 1 und § 41a Abs. 3 Satz 1 SGB II |

Bei den letzten drei ist die Definition selbst noch offen. Diese Zuordnungen sollten Fachleute zuerst ansehen.

## Zeiträume

Der heutige Wortlaut der §§ 31a, 31b und 32 SGB II gilt für Verstöße ab dem 1. Juli 2026 (§ 65a Abs. 2 SGB II). Viele Verbindungen trugen dafür kein oder ein zu frühes Datum.

<details>
<summary>Alle 18 Zeiträume</summary>

| Fall | Begriff | Norm | bisher | jetzt |
| --- | --- | --- | --- | --- |
| `R10-P01` | Minderungsbescheid wegen Meldeversäumnis | § 32 SGB II | ohne Zeitangabe | 2023-01-01 bis 2026-06-30 |
| `R10-P02` | Minderungsbescheid wegen Meldeversäumnis | § 31b Abs. 1 SGB II | ohne Zeitangabe | 2023-01-01 bis 2026-06-30 |
| `R10-P03` | Minderung des Grundsicherungsgeldes um 30 Prozent | § 31a Abs. 1 Satz 1 SGB II | ohne Zeitangabe | seit 2026-07-01 |
| `R10-P04` | Wichtiger Grund | § 32 Abs. 1 Satz 2 SGB II | nicht festgelegt | seit 2026-07-01 |
| `R10-P05` | Wichtiger Grund für Meldeversäumnis | § 32 SGB II | ohne Zeitangabe | seit 2023-01-01 |
| `R10-P06` | Entzug des Regelbedarfs bei Arbeitsverweigerung | § 31a Abs. 7 Satz 1 SGB II | nicht festgelegt | 2024-03-28 bis 2026-03-27 |
| `R10-P07` | Dauer des Entzugs des Regelbedarfs bei Arbeitsverweigerung | § 31b Abs. 3 Satz 1 SGB II | 2024-03-28 bis 2026-06-30 | 2024-03-28 bis 2026-03-27 |
| `R10-P08` | Begrenzung der Leistungsminderung auf 30 Prozent | § 31a Abs. 4 Satz 1 SGB II | nicht festgelegt | seit 2023-01-01 |
| `R10-P09` | Aufhebung der Minderung bei nachträglicher Mitwirkung | § 31a Abs. 1 Satz 2 SGB II | nicht festgelegt | seit 2026-07-01 |
| `R10-P10` | Nachträgliche Mitwirkung / Bereiterklärung | § 31a Abs. 1 Satz 2 SGB II | nicht festgelegt | seit 2026-07-01 |
| `R10-P18` | Leistungsminderung / Sanktion | § 32 SGB II | ohne Zeitangabe | seit 2026-07-01 |
| `R10-P19` | Leistungsminderung / Sanktion | § 31a Abs. 1 SGB II | ohne Zeitangabe | seit 2026-07-01 |
| `R10-P20` | Leistungsminderung / Sanktion | § 31a SGB II | ohne Zeitangabe | seit 2026-07-01 |
| `R10-P23` | Meldeversäumnis | § 32 SGB II | ohne Zeitangabe | seit 2026-07-01 |
| `R10-P24` | Meldeversäumnis | § 32 Abs. 1 Satz 1 SGB II | ohne Zeitangabe | seit 2026-07-01 |
| `R10-P27` | Übergangsregelung zum Wohngeld (Wohngeld-Moratorium) | § 85 Satz 1 SGB II | nicht festgelegt | 2023-01-01 bis 2023-06-30 |
| `R10-P28` | Aussetzung des Vorrangs der vorgezogenen Altersrente (2023–2026) | § 12a Satz 3 SGB II | nicht festgelegt | 2023-01-01 bis 2026-12-31 |
| `R10-P29` | Weiterbewilligungsantrag | § 37 Abs. 1 SGB II | nicht festgelegt | ohne Zeitangabe |

</details>

Für eine Verbindung mit neuem Zeitraum zählen nur noch die zwei Stimmen aus Runde 10, denn frühere Modelle hatten den alten Zeitraum beurteilt. Ihre Zahlen stehen als `earlierAssessment` weiter in `review.json`.

Drei Begriffe haben ein neues Enddatum: „Arbeitslosengeld II“ und „Sozialgeld“ enden am 31.12.2022, „Dauer des Entzugs des Regelbedarfs bei Arbeitsverweigerung“ am 27.03.2026.

## Doppel

| Fall | Begriff | entfällt | bleibt |
| --- | --- | --- | --- |
| `R10-O01` | Potenzialanalyse | § 15 Abs. 1 Satz 1 SGB II | § 15 Abs. 1 SGB II |
| `R10-O04` | Kostensenkungsverfahren und Kostensenkungsaufforderung | § 22 Abs. 1 SGB II | § 22 Abs. 1 Satz 12 SGB II, § 22 Abs. 1 Satz 9 SGB II, § 22 Abs. 1 Satz 10 SGB II |
| `R10-O05` | Direktzahlung der Miete/Heizkosten an Dritte | § 22 Abs. 7 Satz 2 SGB II, § 22 Abs. 7 Satz 1 SGB II | § 22 Abs. 7 SGB II |
| `R10-O07` | Leistungsminderung / Sanktion | § 31a Abs. 1 SGB II, § 31a Abs. 4 SGB II | § 31a SGB II |
| `R10-O08` | Feststellung einer Pflichtverletzung und Minderung (Sanktion) | § 31a Abs. 4 SGB II, § 31a Abs. 1 SGB II | § 31a SGB II |
| `R10-O10` | Meldeversäumnis | § 32 Abs. 1 Satz 1 SGB II | § 32 SGB II |
| `R10-O11` | Vermittlungsbudget | § 44 Abs. 1 Satz 1 SGB III | § 44 SGB III |

Zitate der entfallenen Zuordnungen hängen jetzt an der verbliebenen Stelle. In `R10-O02` und `R10-O03` wollten beide Prüfer kürzen, aber in entgegengesetzter Richtung: Der eine wollte den ganzen Absatz behalten, der andere die einzelnen Sätze. Das ist eine offene Grundsatzfrage.

## 27 neue Definitionen

Assistenz zur sozialen Teilhabe im Alltag, Verkürzter Bewilligungszeitraum bei Fiktionsbescheinigung, Bildungsgutschein, Nachholung der Mitwirkung und nachträgliche Leistung, Vorrangprüfung, Widerspruchsausschuss, Anhörung vor einer Leistungsminderung, Aufforderung zur Beantragung vorrangiger Leistungen, Aussetzung des Vorrangs der vorgezogenen Altersrente (2023–2026), Angemessenheit der Bedarfe für Unterkunft und Heizung, Direktzahlung der Miete/Heizkosten an Dritte, Mitteilung über unangemessene Unterkunfts- und Heizaufwendungen, Antrags- und Rechtsbehelfsbefugnis des Jobcenters gegenüber anderen Trägern, Verzicht auf Ansprüche auf Sozialleistungen, Unwirksamkeit des Verzichts auf Sozialleistungen, Notwendigkeit der beruflichen Weiterbildung, Widerspruchsbescheid, Anrechnung von Elterngeld auf das Grundsicherungsgeld, Einstiegsgeld, Kosten des Wohnungswechsels / Umzugskosten, Kenntnis über die Rechtsfolgen, Leistungsminderung SGB II, Minderungsbescheid wegen wiederholtem Meldeversäumnis, Aufhebung der Minderung bei nachträglicher Mitwirkung, Nachträgliche Mitwirkung / Bereiterklärung, Anhörung vor Erlass eines Erstattungsbescheides, Übergangsregelung für Meldeversäumnisse.

## Offen für später

- **59 Definitionen** brauchen einen neuen Wortlaut. 18 davon wurden [vor der Veröffentlichung berichtigt](../release-0.6.0/README.md#korrekturen-vor-der-veröffentlichung), ohne neue Abstimmung. Mindestens ein Prüfer fand den Vorschlag besser als den heutigen Text, aber noch nicht richtig. Für die übrigen 41 gilt bis zu einer Abstimmung die bisherige Definition. Alle Korrekturen stehen in [`votes-b/`](votes-b/).
- **28 der 39 Zuordnungen aus Teil B** gehören zu Begriffen, deren Definition noch offen ist. Nach einer neuen Definition sollten sie noch einmal gelesen werden.
- **Mögliche doppelte Begriffe**, von beiden Prüfern genannt:
  - Zustimmung der Bundesagentur (`CONCEPT_BA_APPROVAL`, `ZUSTIMMUNG_BUNDESAGENTUR_FUER_ARBEIT`)
  - Anhörung vor einer Minderung (`CONCEPT_SGB2_ANHOERUNG_LEISTUNGSMINDERUNG`, `ANHOERUNG_MINDERUNG`)
  - Umzug unter 25 (`CONCEPT_SGB2_KD_MOVE_U25`, `CONCEPT_U25_SONDERREGELUNG`)
  - Ablehnung nach § 44 SGB X (`CONCEPT_RUECKNAHME_ABLEHNUNG_SGB_X_44`, `DECISION_UEBERPRUEFUNGSABLEHNUNG`)
  - Vorläufige Leistung (`CONCEPT_SGB2_VORLAUFIGE_LEISTUNG`, `DECISION_TEMPORARY_SGB2_41A`)
  - Leistungsminderung (`CONCEPT_SGB2_LEISTUNGSMINDERUNG`, `LEISTUNGSMINDERUNG_SGB_II`)
  - Minderungsbescheid (`DEC_SANCTION_BREACH_SGBII_31`, `decision.sanktion.pflichtverletzung__ROW_269`)
- **17 Begriffe ohne Norm.** Die Gründe stehen in [Runde 8](../round-8/README.md#17-nicht-vorgeschlagene-begriffe). Nachgetragen ist nur die Zahlungsaufforderung: § 3 Abs. 3 VwVG lag jetzt vor, die Prüfer waren sich aber nicht einig (`R10-L14`).
- **Zeiträume zum Nachprüfen:** Der Minderungsbescheid wegen Meldeversäumnis endet am 30.06.2026, hat aber drei Verbindungen ab dem 01.07.2026 (`governed_by` § 65a Abs. 2 SGB II, `related_to`, `supersedes`). Die Mitteilung über unangemessene Aufwendungen beginnt am 01.07.2026, ihre `requires`-Verbindung schon 2023.
- **Genauere oder fehlende Stellen:** § 330 Abs. 3 Satz 1 SGB III zur gebundenen Rücknahme, § 37 Abs. 2 SGB X zur Bekanntgabe, § 35 Abs. 1 Satz 3 SGB X zum Ermessen, § 48 Abs. 1 SGB X zum alten Minderungsbescheid, § 22 Abs. 1 Satz 7 und 8 SGB II zur Karenzzeit.

<details>
<summary>Die 59 Begriffe mit offener Definition</summary>

- `R10-D01` Anhörung Beteiligter gemäß § 24 SGB X
- `R10-D02` Persönliche Anhörung
- `R10-D03` Überhangregelung Weiterbildungsmaßnahmen 2024/2025
- `R10-D05` Zustimmung der Bundesagentur für Arbeit
- `R10-D06` Betriebskostenguthaben / Rückzahlung
- `R10-D09` Fiktionsbescheinigung nach § 74 SGB II
- `R10-D10` Gewinn
- `R10-D11` Grenzen der Mitwirkung und Zumutbarkeit
- `R10-D12` Kooperationsplan
- `R10-D13` Leistungen zur Eingliederung von Selbständigen
- `R10-D14` Erreichbarkeitspflicht nach § 7b SGB II
- `R10-D15` Wegfall des Leistungsanspruchs bei ungenehmigter Abwesenheit
- `R10-D16` Feststellungsbescheid über Meldeversäumnis
- `R10-D18` Persönliches Erscheinen
- `R10-D19` Potenzialanalyse
- `R10-D21` Rechtskreiswechsel AsylbLG zu SGB II
- `R10-D23` Ablehnungsbescheid nach Überprüfungsantrag § 44 SGB X
- `R10-D26` Aufforderung zur Beantragung einer vorzeitigen Altersrente
- `R10-D29` Anrechnung einer Bonuszahlung / Einmaleinnahme als Einkommen
- `R10-D32` Karenzzeit für Unterkunftskosten
- `R10-D34` Umzug von Personen unter 25 Jahren
- `R10-D35` Leistungsminderung / Sanktion
- `R10-D36` Versagung wegen fehlender Mitwirkung
- `R10-D40` Vorläufige Bewilligung von Leistungen
- `R10-D41` Sonderregelung für Personen unter 25 Jahren
- `R10-D42` Versagung oder Entziehung von Sozialleistungen wegen fehlender Mitwirkung
- `R10-D43` Verwendung von Vordrucken und Anlage EKS
- `R10-D44` Vorläufigkeitserklärung / Zusicherung
- `R10-D45` Erwerb des Berufsabschlusses in drei statt zwei Jahren
- `R10-D46` Weiterbildungsgeld
- `R10-D47` Übernahme von Weiterbildungskosten
- `R10-D49` Werbungskosten und Absetzungen vom Einkommen
- `R10-D50` Wohnsitzregelung / Wohnsitzauflage
- `R10-D51` Zustellung
- `R10-D52` Vorläufige Entscheidung
- `R10-D53` Ablehnung des Überprüfungsantrages
- `R10-D54` Abschließende Bewilligung
- `R10-D56` Minderung Pflichtverletzung
- `R10-D59` Begrenzung der Leistungsminderung auf 30 Prozent
- `R10-D60` Kosten der Unterkunft und Heizung
- `R10-D61` Eilklage / Einstweilige Anordnung
- `R10-D65` Wiederholtes Meldeversäumnis
- `R10-D67` Minderungszeitraum und Beginn
- `R10-D70` Fehlender Nachweis von Eigenbemühungen
- `R10-D71` Pflichtverletzung
- `R10-D72` Leistungsminderung bei Sperrzeit im SGB III
- `R10-D73` Fristen bei Verwaltungsakten mit Dauerwirkung (2- und 10-Jahres-Frist)
- `R10-D75` Erstattung zu Unrecht erbrachter Leistungen ohne Verwaltungsakt
- `R10-D78` Vermittlungsbudget
- `R10-D79` Verpflichtung per Verwaltungsakt (§ 15a SGB II)
- `R10-D80` Rechtsfolgenbelehrung und Präklusionswarnung
- `R10-D81` Wichtiger Grund für Pflichtverletzung
- `R10-D82` Wichtiger Grund für Meldeversäumnis
- `R10-D83` Wichtiger Grund
- `R10-D84` Widerspruch gegen die Anrechnung von Elterngeld
- `R10-D85` Zustimmung der Bundesagentur für Arbeit zur Beschäftigung
- `R10-D86` Sanktionsbescheid wegen Pflichtverletzung
- `R10-D87` Versagungsbescheid wegen fehlender Mitwirkung
- `R10-D88` Darlehensgewährung für Schuldenübernahme KdU

</details>

## Dateien

- `rule.json`: Regel und Prüfsummen der Fälle.
- `cases-a.json`, `cases-b.json`: Fälle mit Gesetzestext, bisherigen Verbindungen und Vorschlag. Die Begründungen nennen teils `tools/earlier-wording.txt`. Diese Arbeitsdatei mit früheren Fassungen der §§ 19, 31 bis 32 SGB II ist nicht Teil des Repositorys.
- `votes-a/`, `votes-b/`: Originalstimmen mit Zitat und Begründung.
- `new-norms.json`: Wortlaut der vorgeschlagenen neuen Normen; 36 davon sind im Release.
- `decisions.json`: Entscheidung zur Datenpflege bei § 24 SGB X.

Der [Bau von 0.6.0](../release-0.6.0/rounds-9-10.mjs) prüft jedes Zitat, zählt die Stimmen neu und wendet nur an, was die Regel erfüllt. Das Ergebnis steht unter `roundTen` in [`review.json`](../../releases/0.6.0/review.json).
