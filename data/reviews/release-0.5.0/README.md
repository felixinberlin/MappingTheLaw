# Release 0.5.0 · Was die blinde Gegenprobe verändert hat

Von 24 Vorschlägen aus [Runde 6](../round-6/README.md) gingen 22 in [0.5.0](../../releases/0.5.0/) ein. Fünf der 141 thematischen Verbindungen aus 0.4.0 erhielten eine genauere Richtung und einen stärkeren Typ. 136 bleiben `related_to`. 16 neue Verbindungen zwischen Begriffen und eine Normzuordnung bringen den Graphen von 713 auf 730 Verbindungen. Die Weiterbildungsprämie ist nun mit der Teilnahme an einer geförderten Weiterbildung verbunden. Die Attestkosten bleiben allein über eine Norm angebunden.

| Fälle | Ergebnis |
| --- | --- |
| R6-01 | Die Aufforderung zur Mitwirkung bleibt mit der Bezeichnung von Beweismitteln thematisch verbunden. Nur die Vorlage von Urkunden oder die Zustimmung dazu hängt vom Verlangen ab. Vor einem `triggers` die beiden Handlungen getrennt modellieren. |
| R6-02 bis 06 | Viermal `triggers`, einmal `requires`. Bei der Wohnsitzregelung ersetzt der Beleg aus dem Aufenthaltsgesetz zwei Verweise auf § 24 SGB II. |
| R6-07 bis 12 | Sechs Ergänzungen zu Mitwirkung, ihren Grenzen und dem Aufwendungsersatz. |
| R6-13 | Keine neue Verbindung vom Antrag zur Direktzahlung. Der Vorschlag beginnt am 01.01.2023, der Antragsbegriff erst am 01.10.2026. Für eine neue Gegenprobe den zeitlichen Bezug klären. |
| R6-14 bis 24 | Elf Ergänzungen zu Unterkunft, Pflichtverletzungen, Erstattung und Weiterbildung. |

## So wurde entschieden

GPT-6 (Codex) stimmte auf den ursprünglichen IDs [106-mal zu, machte sechs Gegenvorschläge und enthielt sich 29-mal](../round-6/votes.json). Dazu kamen 18 Vorschläge für neue Verbindungen. GPT-6.3 Astra erhielt in einer eigenen Sitzung ohne bisherigen Gesprächsverlauf nur das A/B-Paket. Die Reihenfolge ergibt sich aus dem Hash des Fallschlüssels. Bei Ergänzungen ist eine Option leer. Diese Struktur kann einen neuen Vorschlag erkennbar machen. Beide Modelle gehören derselben Familie an. **Alle 730 Verbindungen sind fachlich offen.**

[Die Antworten](blind.json) enthalten die Prüfsumme des Pakets, Auswahl, Fundstelle, Wortlaut und Grund. [Der Builder](build.mjs) erzeugt das Paket erneut, prüft die Prüfsumme und gleicht jedes Fragment mit dem gezeigten Text und dem adressierten Satz im Gesetzesarchiv ab. Nur die Wahl des Vorschlags erlaubt eine Änderung. Einschränkungen stehen außerhalb der Zitate. Die [Auflösung](../../releases/0.5.0/review.json) unter `roundSix.entries` enthält auch beide zurückgestellten Vorschläge.

Die fünf Ersetzungen ändern die Tripel-ID. Der [Diff](../../releases/0.5.0/diff-from-0.4.0.json) zählt daher 22 Zugänge und fünf Abgänge. Neue IDs beginnen mit zwei Modellzustimmungen ohne übertragene Stimmen. Der bisherige Stand von R6-01 behält den dokumentierten Gegenvorschlag. Die A/B-Entscheidung dazu steht im Prüfprotokoll. Die Gegenprobe deckte nur die 24 Vorschläge ab. Der Wortlaut vom 02.12.2026 belegt keine vollständige Fassungsgeschichte.

## Lokal nachbauen und prüfen

Nach `npm ci` mit dem [Gesetzesarchiv vom 02.12.2026](../../releases/0.5.0/sources.json) ausführen. Die 279 Normen und 150 ELI-Zuordnungen stammen unverändert aus [0.4.0](../release-0.4.0/README.md).

```sh
npm run build:packages
gii=~/Jobcenter-research/gii/2026-12-02
out=$(mktemp -d)/0.5.0
node data/reviews/release-0.5.0/build.mjs --gii "$gii" --out "$out"
diff -qr data/releases/0.5.0 "$out"
node scripts/statute-check.mjs --gii "$gii" --release "$out"
npm run validate
```

Der Nachbau ergab identische Dateien. Alle 746 geprüften Adressen in 18 Gesetzen stimmten mit dem Archiv überein.
