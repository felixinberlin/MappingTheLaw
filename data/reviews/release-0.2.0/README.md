# Was sich im Graphen 0.2.0 verbessert hat

[Release 0.2.0](../../releases/0.2.0/) baut auf 0.1.0, dem [Prüfgraphen Brennholz](../brennholz/) und einer Modellprüfung anhand des Gesetzesstands vom 2. Dezember 2026 auf. Der [maschinenlesbare Diff](../../releases/0.2.0/diff-from-0.1.0.json) führt neue, entfallene und geänderte Verbindungen anhand ihrer IDs auf.

| Merkmal | 0.1.0 | 0.2.0 | Nutzen |
| --- | ---: | ---: | --- |
| Begriffe | 262 | 268 | Der Prüfgraph Brennholz ergänzt Begriffe zu einmaligen Heizkosten und ihrer Abgrenzung. |
| Normen | 186 | 244 | Jede Norm enthält einen Link und den Wortlaut aus der gespeicherten amtlichen Fassung. Sieben Paare doppelter SGG-Schlüssel sind zusammengeführt. |
| Verbindungen | 668 | 666 | Präzisere Normzuordnungen und Beziehungstypen, weniger Mehrfachverweise zwischen denselben Begriffen. |
| Verbindungen mit maschinell abgeglichenem Zitat | 0 | 591 | Prüfende können das Zitat neben der Aussage lesen und zur amtlichen Fundstelle wechseln. |
| Begriffe mit Gültigkeitsangabe | 0 | 154 | Beginn oder Ende der Gültigkeit kann beim Einlesen des Releases berücksichtigt werden. |
| Fachstimmen | 0 | 0 | Alle Verbindungen bleiben fachlich offen. |

### Drei Beispiele

- **Antrag auf Unterkunfts- und Heizleistungen.** Die neue Zuordnung zu § 37 Abs. 1 Satz 1 SGB II verweist auf das allgemeine Antragserfordernis. Die Gegenprobe hat Satz 2 als Zuordnung verworfen. Er regelt gesonderte Anträge für die dort genannten Leistungen.
- **Mitteilung über zu hohe Unterkunftskosten.** Die Begriffsdefinition unterscheidet die Mitteilung nach § 22 Abs. 1a Satz 2 SGB II von der vorübergehenden Anerkennung höherer Kosten. Eigene Zuordnungen machen die Frist und die Ausnahme bei unwirtschaftlicher Kostensenkung auffindbar.
- **Näherer Bereich des Jobcenters.** Die Definition folgt den Kriterien aus § 7b Abs. 1 SGB II und verweist für nähere Vorgaben zur Wegezeit auf die Verordnung. Die neue Normzuordnung führt direkt zum definierenden Satz 3.

## Wie die Änderungen zustande kamen

Die ersten beiden Modellrunden erfassten 686 Verbindungen des Prüfstands und 268 Begriffe. Änderungen an Verbindungstyp, Richtung, Zielnorm, Zeitraum oder Bestand brauchen eine zustimmende Gegenprobe und einen maschinell auffindbaren Beleg. Für eine `related_to`-Verbindung, die als redundant eingestuft wurde, prüft der Builder, ob eine konkretere Verbindung zwischen denselben Begriffen erhalten bleibt.

In Runde 3 folgten Gegenproben zu weiteren Änderungsvorschlägen. Claude hatte 500 Fälle in 36 Paketen vorbereitet. Aus dem abgebrochenen Lauf liegt kein abgeschlossenes Urteil vor. Codex und ein Subagent haben vier Pakete ganz oder teilweise anhand der gespeicherten Gesetzestexte bearbeitet. Die 30 Ergebnisse umfassen 21 Stimmen für den Vorschlag, drei für den bisherigen Stand und sechs Enthaltungen. Nach Zitatabgleich enthält der Graph 17 zusätzliche Normzuordnungen, eine präzisierte Normzuordnung und zwei verbesserte Definitionen. Eine bestätigte Normzuordnung war bereits vorhanden. Die übrigen 470 Fälle der Runde bleiben offen. Die [Entscheidungen in Runde 3](round-3.json) nennen je Fall die Fundstelle, die Wahl und den Grund.

Die Gegenprobe vergleicht zwei Fassungen mit wechselnder A/B-Reihenfolge. Bei Normzuordnungen zeigen die Aufgaben auch, welche Normen bereits hinterlegt sind. Die Urteile stammen von Sprachmodellen. Ein maschineller Treffer zeigt, wo ein Wortlaut vorkommt. Ob er die Aussage mit ihren Voraussetzungen und Ausnahmen trägt, bleibt Gegenstand der Fachprüfung. Fachstatus und Belegstand sind deshalb überall `offen` bzw. `ausstehend`. Rechtsprechung, Weisungen und Verwaltungspraxis waren außerhalb dieser Prüfrunden. ELI-Kennungen bleiben `unresolved`.

## Lokal nachbauen und prüfen

Mit den am 2. Dezember 2026 gespeicherten Zip-Archiven und entpackten XML-Dateien aus gesetze-im-internet.de. [`sources.json`](../../releases/0.2.0/sources.json) nennt die 18 Archive samt SHA-256.

```sh
npm run build:packages
node data/reviews/release-0.2.0/build.mjs --gii <Ordner-mit-den-Gesetzen>
node scripts/statute-check.mjs --gii <Ordner-mit-den-Gesetzen> --release data/releases/0.2.0
npm run check
```

Der Builder prüft Zitate bis zur Ebene von Paragraph, Absatz oder Satz. Findet er ein Zitat nur im umgebenden Absatz oder Paragraphen, gibt der Beleg diese Fundstelle an. Nummern in Aufzählungen werden mit dem umgebenden Wortlaut geprüft. Die 12 verworfenen Zitate und die Gründe stehen in [`rejected-quotes.json`](rejected-quotes.json).

`relations.json` und `concepts.json` enthalten die Entscheidungen der bisherigen Runden, `concept-validity.json` die übernommenen Zeitangaben des Wissens-Repositorys (Stand `d8d65af`). `build.mjs` baut daraus zusammen mit den Gegenproben aus `round-3.json` den Release. Im Release selbst dokumentiert [`review.json`](../../releases/0.2.0/review.json) Urteile, übernommene Vorschläge und offene Fälle.

Das Schwesterprojekt graph-studio gab den Anstoß, redundante `related_to`-Verbindungen und Begriffe ohne Normzuordnung systematisch zu prüfen. Die Entscheidungen und gesetzlich belegten Zuordnungen stammen aus den hier dokumentierten Runden.
