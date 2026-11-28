# Vorprüfung der Datenrechte

Stand 28.11.2026. Geprüft wurden 1.609 versionierte Dateien unter `content/semantic` und `content/trust` in `knowledge` bei Revision `6a38b82427c52fec512647b202b95673597425df`. Diese Vorprüfung bereitet E8 vor. Die Freigabe erfolgt je Bestand und Feld nach der Sichtung.

## Umfang und Treffer

Die Zeilenzahlen zählen Einträge in den erkannten Listen und Tabellen. Dateiköpfe und Markdown wurden mitgesichtet, gehören aber nicht zu den Datenzeilen. Abgeleitete Tabellen können dieselben Inhalte wie die Quellmodule enthalten. Die Spalte „Text“ zählt nichtleere Werte in den aufgeführten Freitextfeldern einschließlich Listen und Dateiköpfen.

„Zitat“ zählt Zeilen mit mindestens einem Signal, etwa einer längeren Passage in Anführungszeichen, einem langen Satz, einer Kommentarbezeichnung oder einer Randnummer. Ein Signal zeigt, welche Stelle geprüft werden sollte. Es beweist weder eine Übernahme noch eine Lizenz. „Falldaten“ zählt Zeilen mit Mustern für BG- oder Kundennummern, beschrifteten Aktenzeichen, IBANs, Geburtsdaten, E-Mail-Adressen, Anreden mit Namen oder Anschriften mit Hausnummer. Namen, Anschriften und Zitate ohne solche Merkmale können der Suche entgehen. Zwei Durchläufe ergaben identische Zählungen und Trefferlisten. Die private Trefferliste enthält Dateipfade, Zeilenpositionen und unverdächtige Datensatz-IDs, jeweils ohne Textauszug.

| Bestand | Datenzeilen | Textwerte und Felder | Zitat | Falldaten | Vorschlag |
| --- | ---: | --- | ---: | ---: | --- |
| Kanonische Begriffe (`semantic/modules`) | 386 | 4.004. Titel, Definitionen, Erkennungs- und Ausschlusssignale sowie Rohwerte für Kategorie, Verfahrensstufe und Normverweis | 136 | 0 | IDs und Titel für M5 prüfen. Definitionen einzeln freigeben. Erkennungs- und Ausschlusssignale sowie Rohfelder beim ersten Release weglassen. |
| Begriffstabelle (`semantic/graph/concepts.json`) | 386 | 773. Titel, Definitionen und Hinweis | 129 | 0 | Freigabe der Definition aus dem kanonischen Begriff übernehmen. |
| Angenommene Relationen (`semantic/graph/relations.json`) | 668 | 2. Hinweise in Metadaten | 0 | 0 | Kantenfelder und abgeleitete Modellzählungen nach Teilprüfung übernehmen. Freitext-Belege für M5 redaktionell erstellen. |
| Kandidaten (`semantic/graph/candidates.json`) | 559 | 1. Hinweis | 0 | 0 | Eigenen späteren Kandidatenbestand prüfen. |
| Modellnotizen und Sichtungen (`semantic/graph/evidence.json`) | 1.385 | 12.099. 6.608 Modellnotizen sowie Geltungstexte, Sichtungsbegründungen und Hinweis | 659 | 0 | Modellzählungen aus den kodierten Entscheidungen ableiten. Modellnotizen und Freitextbegründungen zurückhalten. |
| Eingaben für Editionen (`semantic/graph/votes.json`) | 1.227 | 1. Hinweis | 0 | 0 | Als Eingabe für die Berechnung behandeln. |
| Konsensartefakte (`semantic/relations/agent-consensus*.json`) | 1.379 | 15.598. 6.346 Modellnotizen sowie Geltungstexte, Begründungen, Titel und Definitionen | 633 | 0 | Ergebnisse als Zählungen nutzen. Rohantworten, eingebettete Definitionen und Begründungen separat prüfen. |
| Typregister (`semantic/relations/predicates*.json`) | 12 | 14. Typbeschreibungen und Hinweise | 1 | 0 | Eigene Beschreibungen prüfen und beibehalten. |
| Graph-Snapshots (`semantic/graph-snapshots`) | 1.937 | 0. Angaben zur Herkunft stehen in den Kopfmetadaten. | 0 | 0 | Herkunft jedes Snapshots prüfen, bevor eine fremde Edition übernommen wird. |
| Quellenregister und Erweiterungen (`semantic/provenance-*.json`) | 1.315 | 292. Titel, Quellenpassagen und Hinweise | 84 | 0 | Für M5 amtliche Fundstellen und Quellenstände prüfen. Übernommene Passagen nach Herkunft und Art der Quelle freigeben. |
| BA-Weisungsrunde (`semantic/weisungen-runde`) | 1.148 | 1.033. Begründungen, Definitionen, Titel, Regeln und Hinweise | 193 | 0 | Freitext für die spätere BA-Rechteprüfung zurückhalten. Norm- und Weisungsverweise getrennt prüfen. |
| Übrige Steuerdateien (`semantic`) | 187 | 495. Titel, Hinweise, Begründungen und Markdown | 1 | 0 | Für den ersten Release nur erforderliche technische Felder auswählen. |
| Prüfprotokoll (`trust/ledger`) | 1.539 | 1.543. Begründungen, Fragen, Positionen, Quellenpassagen, Qualifikation und Markdown | 172 | 0 | Der eine Musterfund war geprüft ein Fehlalarm (Name einer Behörde mit Jahreszahl, keine Personen- oder Falldaten). Freitext und Quellenpassagen zurückhalten. Eine reduzierte Projektion aus geprüften Feldern und Pseudonymen prüfen. |
| Drift-Snapshots und Status (`trust`) | 171 | 172. Werte zum Zitatabgleich und Markdown | 0 | 0 | Status und technische Prüfdaten können nach Feldprüfung in eine Projektion eingehen. |

Bei den 145 Einträgen zu Quellen stehen Textpassagen in `evidenceExcerpt`. Ein Konflikt im Ledger enthält zwei `positions[].excerpt`-Werte. Bei Ledger-Einträgen sind 626 Akteure als Automatisierung gekennzeichnet. Das ist ein Hinweis zur Herkunft. Modellanbieter, mögliche Nutzungsbedingungen und Fremdzitate werden bei einer Freigabe getrennt geprüft. Modellnotizen können sich in mehreren abgeleiteten Dateien wiederholen.

## Teilprüfung für das Mitwirkungspaket

Die aktuelle Demo enthält 18 Begriffe mit Titel und Definition, 9 Normverweise, 25 Begriffsverbindungen und 18 Normzuordnungen. Beim Musterscan der Einträge gab es keinen Falldatenhinweis und neun Signale für lange Sätze. Für M5 bleiben Titel und Definitionen redaktionell zu lesen. Belege in der Release-Datei entstehen aus der amtlichen Fundstelle und dem erfassten Quellenstand.

Für die Feldfreigabe liegen damit drei prüfbare Gruppen vor.

- Graphstruktur und Status aus IDs, Endpunkten, Beziehungsarten, Zeitangaben, Modellzählungen und Sichtungsmarkern.
- Redaktionell geprüfte Titel und Definitionen sowie amtliche Verweise und neu formulierte Belege. Die Freigabe wird in `data/releases/0.1.0/RIGHTS.md` festgehalten.
- Freitext aus Modellrunden, Ledger und BA-Weisungsrunde für die spätere Prüfung nach [M8](../roadmap.md#m8-rechteprüfung-und-datenübernahme).
