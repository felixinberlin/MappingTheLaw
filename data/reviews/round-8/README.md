# Runde 8 · Fehlende Normzuordnungen (`governed_by`) und neue Normknoten

Datenstand 2026-12-22 · Gesetzesarchiv 2026-12-02 · Basis [Release 0.6.0 nach Runde 7](../release-0.6.0/README.md) (`relations.json` SHA-256 `2a4fec66ddd175777077a108f98ce9fb96b048053056e3aa82578f828e4cec9a`)

Nach Runde 7 trugen 203 von 269 Begriffen eine direkte Normzuordnung (`governed_by`); 66 Begriffe hatten noch keine. Runde 8 prüfte 53 weitere `governed_by`-Vorschläge (mit 21 neuen Normknoten aus dem Gesetzesarchiv vom 02.12.2026) zusammen mit 4 Kontrollfällen. **48 Kanten** und **21 neue Normknoten** gingen in das unveröffentlichte [Release 0.6.0](../../releases/0.6.0/) ein (`adopted.json`). Damit tragen **247 von 269 Begriffen** eine direkte Normzuordnung; **203 von 300 Normen** sind über Kanten angebunden. **Alle Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).**

## Regel (vor der ersten Stimme festgelegt)

Die Übernahmeregel wurde am 22.12.2026 vor der ersten Stimme der Runde 8 in `round-8.json` festgelegt:

- **Vorschlagender:** `claude-opus-5-6` (Anthropic).
- **Gezählte Anbieter:** Google und OpenAI. Stimmen aus der Anthropic-Familie werden gegebenenfalls aufgeführt, aber nicht gezählt.
- **Übernahme:** Eine Kante wird übernommen, wenn aus beiden gezählten Anbietern mindestens eine gültige Stimme zustimmt und höchstens eine gültige Stimme insgesamt nicht zustimmt (`bisher` oder `offen`).
- **Zitate:** Eine Zustimmung zählt nur, wenn ihr Zitat wörtlich an der vorgeschlagenen Vorschrift steht.
- **Kontrollfälle:** Kontrollfälle werden nie übernommen. Wer mehr als einen Kontrollfall annimmt, wird gesondert ausgewiesen; seine Stimmen werden nicht nachträglich gestrichen.

## Verblindete Pakete

Die 57 Fälle wurden in zwei deterministisch A/B-verblindeten Paketen vorgelegt (ohne Vorschlagsnotizen, mit vollständigem umschließenden Gesetzestext):

| Paket | Fälle | SHA-256 | Vorschlag ist Option A |
| --- | ---: | --- | ---: |
| `packet-8a.json` | 32 (`R8-01`–`R8-32`) | `65f4b5dc68e4c36e4352aa49d0c457ac4ee7405b981ee9f91fd695c270240996` | 12 |
| `packet-8b.json` | 25 (`R8-33`–`R8-57`) | `46324f239df87cf2cc262cae353f084f19b5c9a2ea00efa5e4f903ce6cc83cfa` | 11 |

## Stimmen

Drei Modelle aus den beiden gezählten Anbieterfamilien gaben insgesamt **171 Antworten** ab. Alle 171 Zitate bestanden die Prüfung gegen das Gesetzesarchiv. Keines der Modelle nahm einen der vier Kontrollfälle an.

| Prüfer | Anbieter | Übernehmen | Bisher | Offen | Kontrollfälle angenommen | Gültige Zitate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `Gemini Neon (High)` | Google | 51 | 6 | 0 | 0 / 4 | 57 / 57 |
| `gpt-6.2-sol` | OpenAI | 45 | 12 | 0 | 0 / 4 | 57 / 57 |
| `gpt-6.3-astra` | OpenAI | 47 | 10 | 0 | 0 / 4 | 57 / 57 |

## Ergebnis

- **48 Kanten übernommen** (`adopted.json`), davon **44 einstimmig (`3/3`, `agreed`)** und **4 mit je einer Gegenstimme (`2/3`, `disputed`)**:
  - `R8-21` (`decision.sanktion.pflichtverletzung__ROW_269 → norm:sgb2_31a_1s1`, § 31a Abs. 1 Satz 1 SGB II): `Gemini Neon (High)` und `gpt-6.2-sol` übernehmen, `gpt-6.3-astra` dagegen (Definition beschreibt Spielraum bis 30 %, ab Juli 2026 feste 30 %).
  - `R8-44` (`CONCEPT_ERWERBSEINKOMMEN → norm:grusigv_2_1`, § 2 Abs. 1 GrusiGV): `Gemini Neon (High)` und `gpt-6.3-astra` übernehmen, `gpt-6.2-sol` dagegen.
  - `R8-50` (`ZUSTIMMUNG_BUNDESAGENTUR_FUER_ARBEIT → norm:aufenthg_39_1`, § 39 Abs. 1 AufenthG): `Gemini Neon (High)` und `gpt-6.3-astra` übernehmen, `gpt-6.2-sol` dagegen (§ 39 Abs. 1 regelt Aufenthaltstitel, § 61 Abs. 1 AsylG verweist für die Beschäftigungserlaubnis darauf).
  - `R8-56` (`ERLAUBNIS_ZUR_BESCHAEFTIGUNG_AUSLAENDERBEHOERDE → norm:aufenthg_60a_5b`, § 60a Abs. 5b AufenthG): `Gemini Neon (High)` und `gpt-6.3-astra` übernehmen, `gpt-6.2-sol` dagegen (Absatz 5b enthält selbst keine Wartezeit).
- **21 neue Normknoten** aus dem Gesetzesarchiv vom 02.12.2026 (`norms.json` wächst von 279 auf 300): `sgb2_7_4`, `sgb2_11b_1`, `sgb2_22_5`, `sgb2_41a_6`, `sgb2_74_5`, `sgb3_180_4`, `sgb10_13_1`, `vwzg_2_1`, `grusigv_2_1`, `bgb_633_1`, `asylg_61_1`, `aufenthg_4a_5`, `aufenthg_12a_1`, `aufenthg_18_2`, `aufenthg_24_1`, `aufenthg_39_1`, `aufenthg_39_3`, `aufenthg_39_4`, `aufenthg_49_4a`, `aufenthg_60a_5b`, `aufenthg_95_2`.
- **3 Fälle bleiben offen (`1/3`, nicht übernommen):**
  - `R8-25` (`CONCEPT_VORDROCKE_EKS → norm:sgb1_60_2s1`, § 60 Abs. 2 Satz 1 SGB I): 1 übernehmen (`Gemini Neon (High)`), 2 bisher (`gpt-6.2-sol`, `gpt-6.3-astra` — allgemeine Sollregel begründet keine besondere EKS-Pflicht).
  - `R8-28` (`CONCEPT_SGB2_EINMALEINNAHME_SOFORTBONUS → norm:sgb2_11`, § 11 Abs. 2 Satz 1 SGB II): 1 übernehmen (`Gemini Neon (High)`), 2 bisher (`gpt-6.2-sol`, `gpt-6.3-astra` — Vorschrift belegt keine alternative Anrechnung im Folgemonat).
  - `R8-30` (`CONCEPT_RE_WIDERSPRUCHSAUSSCHUSS → norm:sgg_85_2`, § 85 Abs. 2 SGG): 1 übernehmen (`Gemini Neon (High)`), 2 bisher (`gpt-6.2-sol`, `gpt-6.3-astra` — Vorschrift lässt die konkrete Besetzung als Widerspruchsausschuss offen).
- **2 Fälle bleiben beim bisherigen Stand (`0/3`, abgelehnt):**
  - `R8-26` (`CONCEPT_SELBSTSTAENDIGE_TAETIGKEIT → norm:grusigv_3_1s2`, § 3 Abs. 1 Satz 2 GrusiGV): 0 übernehmen, 3 bisher (Satz 2 definiert nur Betriebseinnahmen, nicht die Tätigkeit selbst).
  - `R8-27` (`income.selfemployment.eks__ROW_274 → norm:grusigv_3_2s1`, § 3 Abs. 2 Satz 1 GrusiGV): 0 übernehmen, 3 bisher (Rechenregel für Ausgabenabzug, keine Formularpflicht Anlage EKS).
- **4 Kontrollfälle (alle `0/3`, nie übernommen):**
  - `R8-03` (`CONCEPT_EK_NETTO → norm:sgb2_11b_2`, § 11b Abs. 2 SGB II)
  - `R8-09` (`CONCEPT_U25_SONDERREGELUNG → norm:sgb2_22_4`, § 22 Abs. 4 SGB II)
  - `R8-19` (`DECISION_TEMPORARY_SGB2_41A → norm:sgb1_42`, § 42 Abs. 1 SGB I)
  - `R8-38` (`RECOVERY_SETTLEMENT_SGB2_41A → norm:sgb2_41a3`, § 41a Abs. 3 Satz 4 SGB II)

## 17 nicht vorgeschlagene Begriffe

Folgende 17 Begriffe ohne direkte Normzuordnung wurden in Runde 8 begründet nicht vorgeschlagen (`round-8.json`):

### Braucht den früheren Gesetzestext (nicht im Archiv vom 2026-12-02) (6)
- `ALG2_001`: § 19 SGB II in der Fassung bis 31.12.2022; der Begriff braucht außerdem ein Enddatum.
- `SOZG_001`: § 19 Abs. 1 Satz 2 SGB II in der Fassung bis 31.12.2022; der Begriff braucht außerdem ein Enddatum.
- `EGV_001`: § 15 SGB II in der Fassung bis 2023.
- `SCHLICHTUNGSVERFAHREN_SGB2`: § 15a SGB II in der Fassung bis 30.06.2026; der geltende § 15a regelt etwas anderes.
- `CONCEPT_BUERGERGELDBONUS_2023`: § 16j SGB II ist weggefallen.
- `CONCEPT_SGB2_VERMOEGENSPRUEFUNG_EINMONATIG`: § 12 Abs. 6 SGB II in der Fassung für 2023.

### Braucht ein weiteres Gesetz im Archiv (2)
- `ELTERNGELD_ANRECHNUNG_SGB_II`: Vermutlich § 10 BEEG; das BEEG liegt nicht im Archiv.
- `CONCEPT_ZAHLUNGSAUFFORDERUNG_ODER_MAHNUNG`: Vermutlich § 3 VwVG; das VwVG liegt nicht im Archiv.

### Definition vorher klären (2)
- `DEC_GRANT_FINAL_SGBII_41`: Nennt § 41 SGB II, beschreibt aber die abschließende Entscheidung und den Vertrauensschutz; sechs Modelle lehnten § 41 in Runde 7 ab.
- `CONCEPT_SCHLICHTUNGSVERFAHREN_ABWICKLUNG`: Beschreibt die Abwicklung im Fachverfahren VERBIS; im geltenden Gesetzestext nicht gefunden.

### Keine Vorschrift im geprüften Gesetzestext gefunden (4)
- `CONCEPT_AKTENZEICHEN`: Büroangabe der Behörde.
- `CONCEPT_RE_CONFIRMATORY_BIAS`: Begriff aus der Psychologie.
- `CONCEPT_RE_QUALITAETSSICHERUNG`: Fachlicher Standard; §§ 20, 21 SGB X und § 13 SGB VI regeln ihn nicht.
- `CONCEPT_BEREITE_MITTEL`: Vermutlich durch Rechtsprechung geprägt; die Verfügbarkeit steht nicht in § 11 SGB II.

### Im Brennholz-Paket bewusst offen gehalten (3)
- `CONCEPT_BRENNSTOFF_EINLAGERUNG`: Einordnung im Einzelfall offen.
- `CONCEPT_SGB2_BRENNSTOFFLIEFERUNG`: Einordnung im Einzelfall offen.
- `CONCEPT_HEIZUNG_PERSOENLICHE_HILFE`: Einordnung im Einzelfall offen.

## Dateien in diesem Ordner

- `round-8.json` — Regel, Paket-Prüfsummen, 57 Vorschläge/Kontrollfälle, 21 neue Normknoten und die 17 nicht vorgeschlagenen Begriffe mit Grund.
- `packet-8a.json`, `packet-8b.json` — die beiden A/B-verblindeten Prüfpakete (32 und 25 Fälle), deren SHA-256-Prüfsummen beim Release-Bau verifiziert werden.
- `votes/` — die sechs ursprünglichen Modell-Antwortdateien (`gemini-neon-high-8a.json`, `gemini-neon-high-8b.json`, `gpt-6.2-sol-high-8a.json`, `gpt-6.2-sol-high-8b.json`, `gpt-6.3-astra-high-8a.json`, `gpt-6.3-astra-high-8b.json`); beim Bau von Release 0.6.0 werden jedes Zitat und die Auswertung in `result.json` gegen diese Dateien geprüft.
- `result.json` — Vollständige Auswertung aller drei gezählten Modelle mit Zitatprüfung und Kontrollfall-Zählung.
- `adopted.json` — Unverändert übernommene Normen, Verbindungen und Modellbewertungen samt Zielzahlen (`expectedCounts`) für den Bau von Release 0.6.0.
