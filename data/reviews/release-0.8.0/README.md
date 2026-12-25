# Release 0.8.0 · Auslöser (`triggers`) aus Runde 12

[0.8.0](../../releases/0.8.0/) übernimmt [Runde 12](../round-12/README.md) mit ihrer [Nachabstimmung](../round-12/follow-up/README.md), den [Entscheidungen](../round-12/decisions.json) und den [Korrekturen vor der Veröffentlichung](corrections.json). **Alle 838 Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).**

| | 0.7.0 | **0.8.0** |
| --- | ---: | ---: |
| Begriffe | 269 | **269** |
| Normen | 335 | **335** |
| Verbindungen | 837 | **838** |
| davon `triggers` | 63 | **63** |
| davon `related_to` | 140 | **140** |
| davon `requires` | 101 | **101** |
| davon `evidence_for` | 18 | **19** |

| Änderung | Anzahl | Beispiel |
| --- | ---: | --- |
| Neue Verbindung | 24 | Verwaltungsakt → Widerspruch; eine davon ist `evidence_for` |
| Ersetzt ein `related_to` | 2 | Aufhebungs- und Erstattungsbescheid → Verjährung |
| Wird `related_to` (Entscheidung, keine Abstimmung) | 2 | Zuweisung in eine Maßnahme und Arbeitsgelegenheit |
| Entfällt | 21 | 20 durch Abstimmung (z. B. Ablehnungsbescheid → Widerspruch über den Verwaltungsakt), 1 durch Vorabprüfung (`R12-A32`) |
| Neuer Zeitraum | 2 | Meldeversäumnis → Minderungsbescheid endet am 2026-06-30 |
| Neues Zitat | 1 | § 330 Abs. 2 SGB III bei der Rücknahme |
| Ausnahme oder entsprechende Anwendung genannt | 30 | Leistungsminderung: § 31a Abs. 3 SGB II |

## Wie die Stimmen übernommen sind

- **Neue Verbindungen** tragen die Zitate der gezählten Prüfer und, wo es genauer ist, das der zweiten Lesung. Ersetzt eine Verbindung ein `related_to`, bleiben dessen Zitate.
- **`effect` und `start`** (wie die Folge eintritt, was sie in Gang setzt) stehen in `review.json` an jeder `triggers`-Verbindung unter `triggers`. Sie ändern weder Typ noch Schema.
- **Behaltene Verbindungen** behalten ihre früheren Modellstimmen. Bei 6 steht unter `later`, wie viele gezählte Stimmen sie behalten wollten (`R12-A03` geklärt mit 3 von 4, 5 weitere nicht geklärt mit 2 von 4).
- **Ausnahmen** sind eigene Belege und beginnen mit „Ausnahme:“ oder „Entsprechende Anwendung:“. Unmarkierte Ausnahme-Zitate wurden in markierte umgewandelt; parallele Ausnahmen wurden in der Vorabprüfung angeglichen.
- **Zitate entfallener Verbindungen** stehen weiter in 0.7.0.
- **Claude-Stimmen** gibt es in dieser Runde nicht. Claude hat die Fälle gebaut, die zweite Lesung gemacht und den ersten Entwurf erstellt.

## Korrekturen vor der Veröffentlichung

Gemini (Google) hat den fertigen Entwurf (`bd47d99`) gegen die Gesetze geprüft ([`corrections.json`](corrections.json)). Nach Freigabe durch Félix Martínez wurden die Punkte eingetragen; die Stimmen der Runde bleiben unverändert:

- **Eine abgelaufene Verbindung mit widersprüchlichem Zitat entfällt (`R12-A32`):** 0 von 4 gezählten Prüfern wollten *Fortschreibung des Kooperationsplans → Schlichtungsverfahren* behalten; das gespeicherte Zitat aus `§ 15a Abs. 3 Satz 1 SGB II` stammte bereits aus der ab 1. Juli 2026 geltenden Fassung ohne Schlichtung.
- **Eine weitere angenommene Verbindung zurückgestellt (`R12-B47`):** neben `R12-B06` und `R12-B37` (in der zweiten Vorabprüfung folgten `R12-B26` und `R12-B44`, insgesamt 5 zurückgestellt). `§ 5 Abs. 3 Satz 3 SGB II` gilt nur für die bestandskräftige Versagung durch einen anderen Leistungsträger; der allgemeine Versagungsbegriff ist dafür zu weit.
- **Vier einstimmig angenommene Gegenverbindungen behalten (`R12-B03`, `B19`, `B20`, `B34`):** Entscheidung in [`decisions.json`](../round-12/decisions.json) — ein einzelner Satz, der Voraussetzung und Folge ausdrücklich nennt, darf beide Richtungen (`requires` und `triggers`) tragen.
- **Ausnahmen bereinigt und angeglichen:** `§ 32 Abs. 1 Satz 2 SGB II` auf `R12-A38` und `A39` als Ausnahme markiert; parallele Ausnahmen auf `R12-B30` (`§ 88 Abs. 1 Satz 2 SGG`), `B33` (`§ 52 Abs. 2 SGB X`), `B18`/`B28` (`§ 32 Abs. 3 Satz 1 SGB II`), `B34` (`§ 31 Abs. 1 Satz 2 SGB II`) und `A36` (`§ 24 Abs. 2 SGB X`) ergänzt.
- **Zitate vervollständigt und Reichweite klargestellt:** Hinweise zur Reichweite bzw. Übergangsregelung auf `R12-B40`, `R12-A35` und `R12-B13`. (`R12-B26` wurde in der zweiten Vorabprüfung zurückgestellt.)

### Zweite Vorabprüfung (25.12.2026)

Ergänzend wurden die Hinweise einer externen Entwurfsprüfung (OpenAI `codex-gpt6`) und einer vierköpfigen informierten Modellprüfung (Google/Gemini) gegen das Gesetzesarchiv abgeglichen und übernommen (`secondReview` in [`corrections.json`](corrections.json), `status: "approved"`). Keine Abstimmung und keine fachliche Freigabe:

- **Zwei weitere angenommene Verbindungen zurückgestellt (`R12-B26`, `R12-B44`):** `R12-B26` (nur Heizenergiekosten, gesetzliche Rückwirkung, befristet bis 31.12.2023) passt nicht zum weiten Begriffspaar; `R12-B44` (Anhörung nach `§ 31a Abs. 2 Satz 3 SGB II`) greift erst beim dritten aufeinander folgenden Meldeversäumnis, nicht schon beim wiederholten.

- **Ausnahmen und Belege vervollständigt:** `§ 41a Abs. 5 Satz 2 Nr. 2 SGB II` auf `R12-A20`; `§ 84 Abs. 1 Satz 2 SGG` (Dreimonatsfrist bei Auslandsbekanntgabe) auf `R12-B48` und `R12-B50`; vollständiger `§ 74 Abs. 1 Satz 1` sowie `§ 74 Abs. 2 SGB II` (`§ 81 Abs. 4 AufenthG`) auf `R12-B09` und `R12-B23`; zusammengeführter `§ 41a Abs. 3 Satz 3` sowie `Satz 4 SGB II` (Nullfestsetzung) auf `R12-B15`; vollständiger `§ 15a Abs. 1 Satz 1` sowie `Satz 2 SGB II` auf `R12-B51`; vollständiger `§ 32 Abs. 1 Satz 1 SGB II` auf `R12-B28` und `R12-A36` samt Verweisung `§ 32 Abs. 2 Satz 1 SGB II`; `§ 60 Abs. 2 Satz 1 SGB I` als Vordruckgrundlage auf `R12-C01`.
- **Reichweiten- und Archivhinweise ergänzt:** drittes aufeinander folgendes Meldeversäumnis auf `R12-A36`, Höchstfrist („spätestens“) auf `R12-B19`, keine Ausschließlichkeit von `§ 31a Abs. 1 Satz 1 SGB II` ab 1. Juli 2026 auf `R12-B34` sowie Hinweis zum fehlenden historischen Wortlaut auf der befristeten Ausnahme `Schlichtungsverfahren → Leistungsminderung / Sanktion`.
- **Beleghygiene:** die beiden buchfremden `model_cited`-Einträge (`§ 24 Abs. 1` und `Abs. 3 SGB II`) auf den 12 betroffenen Anhörungs- bzw. `§ 24 AufenthG`-Verbindungen entfernt; doppelte oder als Teilzeichenkette enthaltene Zitate derselben Fundstelle unter Erhalt von Kommentaren, `normKey` und Ausnahme-Markierungen zusammengeführt.

## Offen für spätere Releases

Alle Punkte mit Fällen: [`corrections.json`](corrections.json) unter `open`.

1. **Fünf behaltene Verbindungen sind nicht geklärt:** `R12-A34`, `A50`, `A51`, `A53`, `A57` (je 2 von 4 Stimmen für Behalten, sichtbar unter `later` und `settled: false`).
2. **Fünf angenommene sind zurückgestellt:** `R12-B06`, `B37`, `B47`, `B26`, `B44`.
3. **Begriffe:** Für die Aufhebung nach § 48 SGB X fehlt ein Begriff; *Abschließende Entscheidung* und *Abschließende Festsetzung nach vorläufiger Bewilligung* stehen noch nicht unter *Verwaltungsakt*; mehrere Definitionen warten auf eine eigene Runde.
4. **Beginndaten:** Das Archiv enthält nur die geltende Fassung der Gesetze.
5. **Verbraucherhinweis:** Wer `triggers` direkt als nächsten Schritt anzeigt, findet jetzt auch *Antragstellung → Untätigkeitsklage* (`start: "time_passes"`, erst nach 6 Monaten ohne zureichenden Grund).

## Lokal nachbauen und prüfen

```sh
npm run build:packages
gii=~/Jobcenter-research/gii/2026-12-02
beeg=~/Jobcenter-research/gii/2026-12-22
out=$(mktemp -d)/0.8.0
node data/reviews/release-0.8.0/build.mjs --gii "$gii" --gii "$beeg" --out "$out"
diff -qr data/releases/0.8.0 "$out"
node scripts/statute-check.mjs --gii "$gii" --gii "$beeg" --release "$out"
npm run validate
```

Der Bau zählt beide Durchgänge neu und bricht ab, wenn ein Ergebnis abweicht, ein Zitat fehlt, ein Kreis entsteht oder ein Begriff seine letzte Verbindung verliert.
