# Release 0.7.0 · Voraussetzungen (`requires`) aus Runde 11

> **Stand 2026-12-23.** Ein Modell hat den fertigen Stand gelesen; die Korrekturen sind eingearbeitet. Website, Explorer und Pakete lesen 0.7.0.

[0.7.0](../../releases/0.7.0/) übernimmt das Ergebnis der [Runde 11](../round-11/README.md). **Alle 837 Verbindungen bleiben fachlich offen (`expertVotes: 0`, `ausstehend`).**

| | 0.6.0 | **0.7.0** |
| --- | ---: | ---: |
| Begriffe | 269 | **269** |
| Normen | 335 | **335** |
| Verbindungen | 821 | **837** |
| davon `requires` | 89 | **101** |
| davon `related_to` | 136 | **140** |
| davon `governed_by` | 366 | **366** |

| Änderung | Anzahl | Beispiel |
| --- | ---: | --- |
| Neue Verbindung | 19 | Klage → Widerspruchsbescheid |
| Wird `related_to` | 4 | Beschäftigungserlaubnis und Zustimmung der Bundesagentur: Es gibt auch Erlaubnisse ohne Zustimmung. |
| Entfällt als Abkürzung | 3 | Aufhebung der Versagung → Aufforderung zum Antrag; der längere Weg bleibt. |
| Neuer Zeitraum | 4 | Sozialgeld → Bedarfsgemeinschaft endet am 2022-12-31. |
| Zitat ergänzt | 3 | Beide gezählten Prüfer nennen dieselbe Stelle, die bisher fehlte. |
| Ausnahme oder entsprechende Anwendung genannt | 21 | Anhörung: § 24 Abs. 2 SGB X |

## Wie die Stimmen übernommen sind

- **Neue Verbindungen** tragen die Zitate der gezählten Prüfer, nicht das Zitat aus dem Vorschlag. Steht schon `triggers` in der Gegenrichtung, entfällt ein Zitat, das dort schon steht.
- **Verbindungen, die `related_to` werden,** behalten ihre Belege. Ihr Zeitraum ist `unspecified`, weil die Prüfer keinen gemeinsamen genannt haben.
- **R11-A82** beginnt nach einer Entscheidung von Félix Martínez erst am 2026-07-01. Nur OpenAI behält die Verbindung mit diesem Datum; Google nennt dasselbe Datum, aber `triggers`. Sie gilt deshalb als `disputed`.
- **Unveränderte Verbindungen** behalten ihre früheren Modellstimmen. Die Stimmen der Runde 11 dazu stehen in `review.json` unter `roundEleven`. Wo ein gezählter Prüfer die Verbindung nicht behalten wollte, steht das auch in der Modellangabe (`later`); Explorer und Beziehungsseite zeigen es.
- **Claude-Stimmen** sind aufgeführt, aber nicht gezählt.

## Korrekturen vor der Veröffentlichung

`codex-gpt-6` (OpenAI) las den fertigen Entwurf und nannte 16 Punkte. `claude-opus-5-6` (Anthropic) prüfte die übernommenen Punkte am Gesetzestext, Félix Martínez gab die Korrektur frei. Das ist **keine Abstimmung und keine fachliche Freigabe**; `codex-gpt-6` hatte in Runde 11 selbst mitgestimmt. Jede Änderung steht mit Grund in [`corrections.json`](corrections.json), die Stimmen der Runde bleiben unverändert.

| Korrektur | Umfang |
| --- | --- |
| Verbindung zurückgestellt | 5: R11-B16, B19, B28, B32, B33 |
| Belege ergänzt oder erläutert | 13 Verbindungen |
| Ausnahme als eigener Beleg | 21 Verbindungen. Der Beleg beginnt mit „Ausnahme:“ oder „Entsprechende Anwendung:“ und stützt die Verbindung nicht. |
| Widerspruch der Runde 11 genannt | 10 behaltene Verbindungen; die früheren Zahlen bleiben |

Der JSON-LD-Export gibt jetzt auch die Notiz jedes Belegs aus (`rdfs:comment`). Ohne sie sähe eine Ausnahme dort wie ein stützender Beleg aus. Der Bau prüft außerdem, dass `diff-from-0.6.0.json` jede geänderte Verbindung nennt.

**Weiter offen**, mit Grund in `corrections.json` unter `open`:

- Definitionen: „Pflichtverletzung“, „Vorläufige Entscheidung“, die beiden Sperrzeit-Begriffe, „Mehrbedarf“ und die Klagefristen. Jede neue Definition braucht eine eigene Zustimmung.
- Neun Verbindungen aus 0.6.0 haben keinen Zeitraum, obwohl ein Begriff ein Beginndatum hat.
- Beginndaten und frühere Fassungen sind nicht belegt: Das Archiv enthält nur die geltende Fassung.
- Sechs Fälle stehen auf der Nachprüfliste in [`decisions.json`](../round-11/decisions.json).

## Lokal nachbauen und prüfen

```sh
npm run build:packages
gii=~/Jobcenter-research/gii/2026-12-02
beeg=~/Jobcenter-research/gii/2026-12-22
out=$(mktemp -d)/0.7.0
node data/reviews/release-0.7.0/build.mjs --gii "$gii" --gii "$beeg" --out "$out"
diff -qr data/releases/0.7.0 "$out"
node scripts/statute-check.mjs --gii "$gii" --gii "$beeg" --release "$out"
npm run validate
```

Der Bau zählt die Stimmen neu und bricht ab, wenn das Ergebnis von `result.json` abweicht, ein Zitat fehlt oder ein Kreis entsteht. Zwei Läufe ergaben identische Dateien. Alle 853 geprüften Adressen stimmen mit dem Archiv überein.
