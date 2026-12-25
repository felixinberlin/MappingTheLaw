# Wie die Modellbewertungen entstanden sind

> **Stand: 28.11.2026, Daten aus dem Ausgangsbestand mit knownAt 23.11.2026.** Diese Seite beschreibt, was Fachleute vor sich haben, wenn sie eine Verbindung prüfen: einen Entwurf aus Runden mit Sprachmodell-Agenten. **Übereinstimmung von Modellen ist keine Fachprüfung.** Sie zeigt, wo eine Prüfung wahrscheinlich schnell geht und wo sie am meisten bringt.

Diese Seite dokumentiert die ursprüngliche Modellbewertung für 0.1.0. Die [Prüfrunden für 0.2.0](../data/reviews/release-0.2.0/README.md) ergänzen den Gesetzesabgleich und die Entscheidungen der Gegenproben. Für 0.4.0 kam [eine weitere Stimme und eine blinde Gegenprobe](../data/reviews/release-0.4.0/README.md) hinzu (siehe unten). [Runde 6 für 0.5.0](../data/reviews/release-0.5.0/README.md) umfasst ein Votum zu allen 141 thematischen Verbindungen und eine blinde Gegenprobe zu 24 Vorschlägen aus derselben Modellfamilie. [Die Runden 7 bis 10 für 0.6.0](../data/reviews/release-0.6.0/README.md) prüfen vor allem Normzuordnungen (`governed_by`). Die Runden 7 und 8 waren blinde Gegenproben. In den Runden 9 und 10 kannten die Prüfer Graph, Gesetzestexte und frühere Entscheidungen; die Regel stand jeweils vor der ersten Stimme fest. [Runde 11 für 0.7.0](../data/reviews/release-0.7.0/README.md) prüfte auf dieselbe Weise alle `requires`-Verbindungen; ein Modell las danach den fertigen Stand. [Runde 12 für 0.8.0](../data/reviews/release-0.8.0/README.md) prüfte alle `triggers`-Verbindungen samt Nachabstimmung und Vorabprüfung durch ein weiteres Modell; neben jeder Verbindung stehen dort `effect` und `start`.

Die veröffentlichten Bewertungen beruhen auf einem mit festem Stand ausgewerteten Satz von Modellrunden. Begriffe wie „Verbindung“ und „Modellbewertung“ erklärt das [Datenmodell](data-model.md).

## Kurz gesagt

1. Agenten schlagen Verbindungen zwischen Begriffen vor.
2. Mehrere andere Agenten beantworten zu jeder Verbindung einzeln: ja, nein, oder „anders: <andere Beziehungsart>“, dazu ihre Sicherheit und seit wann die Verbindung gilt.
3. Aus den Antworten entsteht nach festen Regeln ein Wert je Verbindung. Ab einer Schwelle steht die Verbindung im Graphen.
4. Der Maintainer sichtet Verbindungen. Er ist kein Rechtsexperte; seine Sichtung ist Pflege, keine Fachprüfung.
5. Fachleute haben noch keine Verbindung geprüft. Jeder Fachstatus ist „offen“.

## Die Agenten

Neun Agenten haben abgestimmt. Ihre Bezeichnungen stehen so in den Daten; hinter jedem steht ein Sprachmodell.

| Agent | Modell laut Daten | Stärke (1–3) | Abgestimmt am | Hinweis |
| --- | --- | :---: | --- | --- |
| claude-agent | claude-opus-5-5 | 3 | 09.11.2026 | |
| fable-agent | claude-fable-5-2 | 3 | 10.11.2026 | |
| argon-agent | argon | 3 | 12.11.2026 | hat nur 50 von 704 Fragen der Runde beantwortet |
| antigravity-agent | antigravity | 3 | 13.11.2026 | |
| studio-agent | gemini-4-hydrogen | 3 | 16.11.2026 | mehrere synthetische Agenten, zu einer Stimme zusammengefasst |
| neon-agent | gemini-4-neon | 3 | 20.11.2026 | nicht blind; gleicher Anbieter wie studio-agent |
| codex-agent | codex | 2 | 22.10.2026 | |
| luna-agent | luna | 2 | 22.10.2026 | gleicher Anbieter wie codex-agent |
| gemini-agent | gemini | 2 | 22.10.2026 | 88 Antworten aus einem Paket wurden ausgeschlossen (siehe unten) |

Sechs Agenten haben Verbindungen auch vorgeschlagen. Ein Agent bewertet dabei nicht nur fremde Vorschläge; wer vorschlägt, kann auch abstimmen.

## Zwei Verfahren

### 1. Die Konsensrunde

Die erste Runde stellte 704 Fragen („Aufgaben“). Eine Aufgabe ist eine vorgeschlagene Verbindung. Gefordert waren fünf Agenten; eine Antwort gilt als gemeinsam, wenn **mindestens vier** dieselbe Beziehungsart nennen. Daraus ergibt sich ein Zustand je Aufgabe:

| Zustand | Bedeutung | Anzahl |
| --- | --- | ---: |
| `ALMOST_TRUE` | mindestens vier stimmen derselben Beziehungsart zu | 493 |
| `AGENT_REJECTED` | mindestens vier lehnen ab | 132 |
| `STALE` | der Text eines beteiligten Begriffs oder einer Norm hat sich seit der Abstimmung geändert | 69 |
| `INCOMPLETE` | keine gemeinsame Antwort, und es fehlen noch Stimmen | 5 |
| `UNCERTAIN` | gemeinsame Antwort, aber mindestens ein zustimmender Agent mit niedriger Sicherheit | 4 |
| `DISPUTED` | keine gemeinsame Antwort, obwohl alle abgestimmt haben | 1 |

Der Wert 0,8 für `ALMOST_TRUE` ist eine feste Marke, **keine Wahrscheinlichkeit**.

**Veraltet (`STALE`).** Jede Stimme hält fest, wie die beiden Enden der Verbindung beim Abstimmen aussahen. Ändert sich danach der Text eines Begriffs oder einer Norm, gilt die Stimme als veraltet. Seit dem 11.11.2026 betrifft das nur Aufgaben, deren Begriff oder Norm sich wirklich geändert hat, nicht mehr alle.

**Ausgeschlossen (`quarantined`).** 88 Antworten aus einem Antwortpaket von gemini-agent wurden aus der Runde herausgenommen und zählen nicht. Der Grund für den Ausschluss wurde hier nicht unabhängig geprüft.

### 2. Die gewichtete Fassung

Die Ausgangsfassung für Release 0.1.0 folgt dem Profil `agents-best-sharp` (eines von acht Profilen im Ausgangsbestand). Es rechnet alle Stimmen gewichtet zusammen:

- **Gewicht eines Agenten** = Stärke × Aktualität × Abschlag bei gleichem Anbieter × Faktor. Stärke: Stufe 1 = 1, Stufe 2 = 1,5, Stufe 3 = 2. Aktualität: die älteste Runde zählt 0,8, die neueste 1,2. Zwei Agenten desselben Anbieters zählen nicht als zwei unabhängige Meinungen (Abschlag 0,75). Die Gewichte liegen damit zwischen 0,9 (luna-agent) und 2,29 (studio-agent).
- **Sicherheit:** „hoch“ zählt voll, „mittel“ 0,8, „niedrig“ 0,5.
- **Aufnahme:** Eine Verbindung kommt in den Graphen, wenn ihr gewichteter Wert mindestens **0,6** erreicht, mindestens **drei** Agenten geantwortet haben und das Gewicht der Antworten mindestens 3 beträgt.
- **Veraltete Stimmen** zählen mit halbem Gewicht.
- **Schärfere Beziehungsarten** (`carryOtherPredicate`): Wird ein Agent zu „A hängt zusammen mit B“ gefragt und antwortet „anders: setzt voraus“, zählt diese Antwort als Zustimmung für „A setzt B voraus“. Deshalb stehen bei manchen Verbindungen Antworten der Form „anders: <genau diese Beziehungsart>“: Das sind **Zustimmungen aus einer Nachbarfrage**, keine Gegenvorschläge.
- **Bänder:** ab 0,85 heißt eine Verbindung im Ausgangsbestand `verified`, ab 0,6 `supported`, ab 0,3 `uncertain`. Mapping the Law nennt das obere Band `model_high`, weil „verified“ nach einer Fachprüfung klingt.

Der Wert ordnet Verbindungen danach, wie viel Modellunterstützung sie haben. Er ist keine Wahrscheinlichkeit und keine Rechtsprüfung.

## Spätere Stimmen

| Agent | Modell laut Daten | Abgestimmt am | gezählt in | Hinweis |
| --- | --- | --- | --- | --- |
| graph-studio-full-stack-audit-v1 | experimentelles graph-studio (AI Studio) | 12.12.2026 | 0.4.0 | nicht blind: 642 von 666 Stimmen folgen der Prüfrunde von 0.2.0 |

Die Stimme erhöht nur die Zähler in `model-assessments.json`: Zustimmung, Ablehnung, Gegenvorschlag oder nur „gefragt“. `score` und `band` bleiben beim Wert von 0.1.0. Gegenvorschläge zählen nur als Vorschläge; übernommen wird eine Änderung erst nach blinder Gegenprobe und Zitatabgleich ([Prüfrunde 0.4.0](../data/reviews/release-0.4.0/README.md)).

## Wie eine Runde die nächste verbessert

- **Mehr und stärkere Agenten:** Spätere Runden kamen mit stärkeren Modellen hinzu; neuere Stimmen zählen etwas mehr.
- **Schärfere Beziehungsarten:** Seit dem 21.11.2026 verlassen vage Verbindungen den Graphen, wenn die Modelle eine genauere Art nennen; die genauere tritt an ihre Stelle.
- **Gezielte Neubewertung:** Ändert sich ein Begriff oder eine Norm, werden nur die betroffenen Stimmen veraltet und neu gefragt.
- **Rückkopplung durch Fachleute (geplant):** Wo Fachleute den Modellen widersprechen, soll das Gewicht der betreffenden Agenten in der nächsten Runde sinken ([Roadmap, Strang F](roadmap.md#strang-f-freiwillige-fachleute)).

## Bekannte Schwächen

- **Gemeinsame Fehler.** Sprachmodelle lernen aus ähnlichen Texten. Wenn sie sich einig sind, kann das ein gemeinsamer Irrtum sein. Der Abschlag für gleiche Anbieter mildert das nur.
- **Nicht immer blind.** neon-agent hat die Ergebnisse anderer gekannt; studio-agent fasst mehrere synthetische Agenten zu einer Stimme zusammen.
- **Keine Rechtsprechung, keine Kommentare.** Die Agenten arbeiteten mit Gesetzestexten und den Beschreibungen im Graphen, nicht mit Urteilen oder Fachliteratur.
- **Keine Belege je Verbindung.** Die Daten nennen zu einer Verbindung keine Fundstelle mit Quellenstand; die Notizen der Modelle sind keine Belege.
- **Vage Beziehungen.** 261 von 668 Verbindungen (39 %) sind „hängt zusammen mit“. Solche Aussagen sind schwer zu prüfen.
- **Geltungszeiträume.** Die Agenten geben an, seit wann eine Verbindung gilt. Manche Angaben wirken fraglich, etwa „seit 01.01.2023“ bei Mitwirkungspflichten nach SGB I, die deutlich älter sind.

## Nicht nachgeprüfte Angaben

Diese Angaben stehen so im Ausgangsbestand, sind hier aber nicht unabhängig nachvollzogen:

- der Grund für den Ausschluss der 88 gemini-Antworten;
- die genaue Herkunft der Gewichte einzelner Agenten (die Formel ist dokumentiert; die Einzelwerte sind übernommen);
- die Zuordnung der Modellbezeichnungen zu konkreten Modellversionen.

Die Zählungen der Runde (493, 132, 69, 5, 4, 1; 704 Aufgaben; 88 ausgeschlossene Antworten) stammen aus dem Feld `round` der Daten vom 23.11.2026.
