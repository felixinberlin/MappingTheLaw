# Release 0.6.0 · Normzuordnungen (`governed_by`) aus den Runden 7 bis 10

[Release 0.6.0](../../releases/0.6.0/) ergänzt fehlende Verbindungen zwischen Begriffen und Gesetzen, entfernt Doppel und berichtigt Zeiträume. **Alle 821 Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).**

| | 0.5.0 | nach Runde 7 | nach Runde 8 | **0.6.0** (nach Runde 10) |
| --- | ---: | ---: | ---: | ---: |
| Begriffe | 269 | 269 | 269 | **269** |
| Begriffe mit Norm | 191 | 203 | 247 | **252** |
| Normen | 279 | 279 | 300 | **335** |
| Verbindungen | 730 | 743 | 791 | **821** |
| davon `governed_by` | 275 | 288 | 336 | **366** |
| davon `related_to` | 136 | 136 | 136 | **136** |

230 der 335 Normen sind mit einem Begriff verbunden (0.5.0: 168).

| Runde | Prüfung | Ergebnis |
| --- | --- | --- |
| [7](../round-7/README.md) | blind, sechs Modelle, drei Anbieter | 13 Zuordnungen |
| [8](../round-8/README.md) | blind, drei Modelle, zwei Anbieter, vier Kontrollfälle | 48 Zuordnungen, 21 Normen |
| [9](../round-9/README.md) | informiert, drei Modelle, zwei Anbieter | 8 Doppel entfernt |
| [10](../round-10/README.md) | informiert, je eine Stimme von zwei Anbietern | 51 Zuordnungen, 36 Normen, 10 Doppel entfernt, 27 Definitionen, 16 Zeiträume von Verbindungen, 3 von Begriffen |

**Blind** heißt: Die Prüfer wissen nicht, welche Seite der Vorschlag ist. **Informiert** heißt: Sie kennen Graph, Gesetzestexte und frühere Entscheidungen, sollten aber die Stimmen der laufenden Runde nicht vorher lesen.

## Korrekturen vor der Veröffentlichung

Nach Runde 10 las `gpt-6.3-astra` (OpenAI) den fertigen Stand noch einmal und nannte 21 Punkte. `claude-opus-5-6` (Anthropic) prüfte sie am Gesetzestext und trug die berechtigten ein. Das ist **keine Abstimmung und keine fachliche Freigabe**; `gpt-6.3-astra` hatte in den Runden 8 bis 10 selbst mitgestimmt. Jede Änderung steht mit Grund in [`corrections.json`](corrections.json), die Stimmen der Runden bleiben unverändert.

| Korrektur | Anzahl | Beispiel |
| --- | ---: | --- |
| Definitionen berichtigt | 23 | Der Erstattungsanspruch verjährt vier Jahre nach Ende des Kalenderjahres. 30 Jahre gelten erst nach einem weiteren Bescheid (BSG, B 11 AL 5/20 R). |
| Zuordnung zurückgenommen | 1 | „Abschließende Bewilligung“ führt nicht mehr zu § 41 Abs. 3 Satz 1 SGB II: Der Satz regelt nur die Dauer. |
| Belege zu früherem Recht ersetzt | 10 | Sie zitieren nur noch Wörter, die in der alten und in der heutigen Fassung stehen. |
| Zeitraum ohne Modellstimme | 2 | Die alten Stimmen galten einem anderen Zeitraum. Die Verbindung gilt als noch nicht bewertet. |
| Satznummern berichtigt | 7 | Ein Satz, der mit „§“ beginnt, wurde bisher nicht gezählt: § 74 Abs. 1 Satz 3 statt Satz 2 SGB II. |
| Verlorene Zitate zurückgeholt | 3 | Beim Entfernen von Doppeln in den Runden 9 und 10 waren Zitate mit anderem Ausschnitt entfallen. |

18 der 23 Definitionen gehören zu den 59, die Runde 10 offen ließ; 41 bleiben offen. Für 16 Definitionen gilt der Wortlaut, den `gpt-6.3-astra` in Runde 10 vorgeschlagen hatte, sieben sind angepasst oder neu formuliert. Über alle 23 sollte die nächste Runde abstimmen.

**Bekannte Grenze:** § 31a Abs. 7 und § 31b Abs. 3 SGB II gelten in neuer Fassung schon seit dem 23. April 2026. Verbindungen, die Prüfer auf den 1. Juli 2026 gelegt haben, blieben so stehen.

## Runde 7 · Sechs Stimmen aus drei Anbieterfamilien (28 Vorschläge)

Alle sechs Modelle prüften dasselbe deterministisch über `SHA-256` A/B-verblindete Paket (`packetSha256: 8eee5be25300a14149d9f82f2e058142db5d81e6072960d5c09b6973b66a2f2c`) mit vollständigem umschließenden Absatzwortlaut und ohne Vorschlagsnotizen. Sämtliche 168 Einzelantworten bestehen den Zitatabgleich gegen das Gesetzesarchiv vom 02.12.2026 ohne Fehler.

| Prüfer | Anbieter | Unabhängig vom Vorschlagenden | Übernehmen | Bisher | Offen | Hinweis |
| --- | --- | --- | ---: | ---: | ---: | --- |
| `gemini-neon` | Google | nein (gleiche Modellfamilie) | 19 | 9 | 0 | |
| `gemini-hydrogen` | Google | nein (gleicher Anbieter) | 16 | 11 | 1 | |
| `codex-gpt-6` | OpenAI | ja | 13 | 13 | 2 | |
| `gpt-5.6-luna` | OpenAI | ja | 16 | 12 | 0 | |
| `claude-opus-5-6` | Anthropic | ja | 14 | 14 | 0 | Kannte vor seiner Stimme die Summen von Codex und dessen offene Fälle `R7-15` und `R7-23`; ohne diese Stimme bleiben 11 Übernahmen bei 5 von 5 und zwei (`R7-05`, `R7-18`) bei 4 von 5. |
| `claude-sonnet-5-6` | Anthropic | ja | 15 | 12 | 1 | |

**Übernahmeregel Runde 7:** Übernommen wurden Vorschläge mit mindestens **5 von 6** Stimmen über alle drei Anbieterfamilien hinweg (bei `R7-05` und `R7-18` wich allein `gpt-5.6-luna` ab, weshalb beide in `model-assessments.json` als `disputed` mit `5/6` gezählt bleiben). Für eine Festlegung dieser Schwelle 5 von 6 vor den Stimmen wurde kein früherer Beleg gefunden.

| Gruppe (Runde 7) | Fälle | Ergebnis in 0.6.0 |
| --- | --- | --- |
| **6/6 einstimmig übernehmen** (11) | `R7-01` (`§ 65a SGB I`), `R7-02`/`03` (`§ 46 SGB I`), `R7-04` (`§ 7 SGB II`), `R7-06` (`§ 74 SGB II`), `R7-11` (`§ 136 SGB III`), `R7-13` (`§ 309 SGB III`), `R7-14` (`§ 404 SGB III`), `R7-16`/`17` (`§ 43 SGB VI`), `R7-19` (`§ 240 SGB VI`) | übernommen (`agreed`, 6/6) |
| **5/6 übernehmen** (2) | `R7-05` (`CONCEPT_MITGLIED_DER_BEDARFSGEMEINSCHAFT → sgb2_7`), `R7-18` (`CONCEPT_RE_VERSICHERUNGSRECHTLICHE_VORAUSSETZUNGEN → sgb6_43`) | übernommen (`disputed`, 5/6) |
| **4/6 offen** (1) | `R7-15` (`CONCEPT_RE_WIDERSPRUCHSAUSSCHUSS → sgb4_36a`: Google 2/2 und Anthropic 2/2 übernehmen, OpenAI uneinig mit `offen` und `bisher`) | bleibt offen in `review.json` |
| **0/6 bis 2/6 bisher** (14) | `R7-07`–`10`, `R7-12`, `R7-20`–`28` (darunter Anbieter-Gegensatz bei § 78 SGG: Google 2/2 für Übernahme, OpenAI/Anthropic 0/4) | nicht übernommen (`bisher`) |

## Runde 8 · Drei blinde Stimmen aus zwei gezählten Anbietern (57 Fälle)

Auf Grundlage des Zwischenstands nach Runde 7 prüfte [Runde 8](../round-8/README.md) 53 weitere `governed_by`-Vorschläge von `claude-opus-5-6` (Anthropic) samt 21 neuen Normknoten sowie 4 Kontrollfälle in zwei A/B-verblindeten Paketen (`packet-8a.json`, 32 Fälle; `packet-8b.json`, 25 Fälle).

**Übernahmeregel Runde 8 (vor der ersten Stimme festgelegt):** Zustimmung aus beiden gezählten Anbieterfamilien (Google, OpenAI) und höchstens eine Gegenstimme oder offene Stimme; Claude-Stimmen zählen wegen der Familie des Vorschlagenden nicht; Kontrollfälle werden nie übernommen. Alle 171 Einzelantworten (`Gemini Neon (High)`, `gpt-6.2-sol`, `gpt-6.3-astra`) bestanden die Zitatprüfung. Keines der Modelle nahm einen der vier Kontrollfälle an.

| Gruppe (Runde 8) | Fälle | Ergebnis in 0.6.0 |
| --- | --- | --- |
| **3/3 einstimmig übernehmen** (44) | 44 Vorschläge über `SGB I`, `SGB II`, `SGB III`, `SGB X`, `SGG`, `VwZG`, `BGB`, `AsylG`, `AufenthG` | übernommen (`agreed`, 3/3) |
| **2/3 übernehmen mit Gegenstimme** (4) | `R8-21` (`sgb2_31a_1s1`), `R8-44` (`grusigv_2_1`), `R8-50` (`aufenthg_39_1`), `R8-56` (`aufenthg_60a_5b`) | übernommen (`disputed`, 2/3) |
| **1/3 offen** (3) | `R8-25` (`sgb1_60_2s1`), `R8-28` (`sgb2_11`), `R8-30` (`sgg_85_2`) | nicht übernommen (`offen`) |
| **0/3 bisher** (2) | `R8-26` (`grusigv_3_1s2`), `R8-27` (`grusigv_3_2s1`) | nicht übernommen (`bisher`) |
| **Kontrollfälle** (4) | `R8-03`, `R8-09`, `R8-19`, `R8-38` (alle 0/3) | nie übernommen (`Kontrolle`) |

17 weitere Begriffe ohne Normzuordnung wurden begründet nicht vorgeschlagen; die vollständige Liste und alle Einzelstimmen stehen in [Runde 8](../round-8/README.md).

## Runde 9 · Drei informierte Stimmen (22 Fälle)

Acht gröbere oder doppelte Zuordnungen entfallen, weil eine andere Stelle denselben Begriff schon trägt. In 14 Fällen bleibt alles, wie es war. [Einzelheiten](../round-9/README.md)

## Runde 10 · Zwei informierte Stimmen (148 Fälle)

Je Fall gab es eine Stimme von Google und eine von OpenAI. Übernommen ist nur, worin beide übereinstimmen. Bei 59 Definitionen verlangt mindestens eine Stimme einen anderen Wortlaut; die Runde ließ dort den bisherigen Text stehen. [Alle Änderungen und offenen Punkte](../round-10/README.md)

**Datenpflege:** § 24 Abs. 1 SGB X stand doppelt im Graphen, weil der Absatz nur einen Satz hat. Der Knoten `sgb10_24_1s1` entfällt nach Entscheidung von Félix Martínez, mit ihm zwei doppelte Zuordnungen. Eine Zuordnung aus Runde 8 (`SGB10_P24_ANHOERUNG_ERSTATTUNG`) hängt jetzt an `sgb10_24`.

## Lokal nachbauen und prüfen

Nach `npm ci` mit dem [Gesetzesarchiv](../../releases/0.6.0/sources.json) vom 02.12.2026, dem BEEG vom 22.12.2026 und denselben vier amtlichen RIS-Dateien wie in Release 0.3.0 ausführen. Für **180 von 335 Normen** entstehen ELI-Marker (`quoteNotFound: 0`).

```sh
npm run build:packages
gii=~/Jobcenter-research/gii/2026-12-02
beeg=~/Jobcenter-research/gii/2026-12-22
out=$(mktemp -d)/0.6.0
node data/reviews/release-0.6.0/build.mjs --gii "$gii" --gii "$beeg" --xml-dir ~/Jobcenter-research/ris/2026-11-29 --xml-dir ~/Jobcenter-research/ris/2026-12-11 --out "$out"
diff -qr data/releases/0.6.0 "$out"
node scripts/statute-check.mjs --gii "$gii" --gii "$beeg" --release "$out"
npm run validate
```

Der Nachbau ergab identische Dateien. Alle 849 geprüften Adressen stimmten mit dem Archiv überein (20 Gesetze geladen; das VwVG liegt im selben Ordner wie das BEEG, trägt aber keine Norm).
