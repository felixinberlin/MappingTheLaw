# Daten

Versionierte Releases des Graphen im offenen Austauschformat (`schemas/`). Lizenz: CC BY 4.0, siehe `RIGHTS.md` im jeweiligen Release.

| Release | Inhalt | Stand |
| --- | --- | --- |
| [0.8.0](releases/0.8.0/) | 269 Begriffe, 335 Normen, 838 Verbindungen, davon 63 Auslöser (`triggers`) und 19 Belege (`evidence_for`). Ergebnis der [Prüfrunde 12, ihrer Nachabstimmung und der Korrekturen vor Veröffentlichung](reviews/release-0.8.0/README.md). Neben `triggers` stehen `effect` und `start` in `review.json`. Begriffe und Normen wie in 0.7.0. | Datenstand 25.12.2026 |
| [0.7.0](releases/0.7.0/) | 269 Begriffe, 335 Normen, 837 Verbindungen, davon 101 Voraussetzungen (`requires`). Ergebnis der [Prüfrunde 11 und der Korrekturen danach](reviews/release-0.7.0/README.md). Ausnahmen sind eigene, gekennzeichnete Belege. Begriffe und Normen wie in 0.6.0. | Datenstand 23.12.2026 |
| [0.6.0](releases/0.6.0/) | 269 Begriffe, 335 Normen, 821 Verbindungen, davon 366 Normzuordnungen (`governed_by`). Ergebnis der [Prüfrunden 7 bis 10](reviews/release-0.6.0/README.md): 252 von 269 Begriffen haben eine Norm, 230 von 335 Normen sind verbunden, 180 Normen haben ELI-Marker. | Datenstand 22.12.2026 |
| [0.5.0](releases/0.5.0/) | 269 Begriffe, 279 Normen, 730 Verbindungen. Fünf genauere und 17 neue Verbindungen nach [blinder Gegenprobe](reviews/release-0.5.0/README.md). 136 bleiben `related_to`. | Datenstand 12.12.2026 |
| [0.4.0](releases/0.4.0/) | 268 Begriffe, 279 Normen, 713 Verbindungen. „Hängt zusammen mit“ von 221 auf 141, 55 neue Verbindungen (Runden 4 und 5), 31 genauere Normen, eine weitere Modellstimme (graph-studio); jede Änderung blind gegengeprüft ([Prüfrunden](reviews/release-0.4.0/README.md)). | Datenstand 12.12.2026 |
| [0.3.0](releases/0.3.0/) | Graph von 0.2.0 unverändert, dazu ELI-Marker: für 137 von 244 Normen Fassung und Element in der amtlichen RIS-Datei mit Zitatprüfung ([Bau](reviews/release-0.3.0/README.md)). | Datenstand 11.12.2026 |
| [0.2.0](releases/0.2.0/) | 268 Begriffe, 244 Normen, 666 Verbindungen. Gesetzeswortlaut, Zitatabgleich und dokumentierte Modellprüfungen. | Datenstand 02.12.2026 |
| [0.1.0](releases/0.1.0/) | gesamter Graph: 262 Begriffe, 186 Normen, 668 Verbindungen | Datenstand 23.11.2026 |

**Informierte Prüfung für 0.8.0** · [Runde 12](reviews/round-12/README.md) mit allen 63 `triggers`-Verbindungen und 52 weiteren Fällen sowie einer [Nachabstimmung über 24 Fälle](reviews/round-12/follow-up/README.md).

**Informierte Prüfung für 0.7.0** · [Runde 11](reviews/round-11/README.md) mit allen 89 `requires`-Verbindungen und 41 weiteren Fällen.

**Informierte Prüfungen für 0.6.0** · [Runde 10](reviews/round-10/README.md) mit 148 Fällen zu fehlenden Normen, Zeiträumen und Definitionen; [Runde 9](reviews/round-9/README.md) mit 22 Paaren aus grober und genauer Norm.

**Vorschläge vor der Gegenprobe** · [Runde 8 auf Grundlage von 0.6.0 nach Runde 7](reviews/round-8/README.md) dokumentiert 53 weitere `governed_by`-Vorschläge, 4 Kontrollfälle, 21 neue Normknoten und 17 begründet nicht vorgeschlagene Begriffe; [Runde 7 auf Grundlage von 0.5.0](reviews/round-7/README.md) bündelt 28 fehlende `governed_by`-Normzuordnungen samt reproduzierbarem A/B-Paket; [Runde 6 auf Grundlage von 0.4.0](reviews/round-6/README.md) enthält Modellstimmen zu allen 141 `related_to`.

Ein Release enthält den Graphen, Modellbewertungen und Belege. Zu den Belegarten gehören von Modellen zitierte Fundstellen (`model_cited`), ersatzweise herangezogene Normen der Begriffe (`concept_norm`) und vom Projekt übernommene Belege (`authored`). Die [Prüfrunde zu 0.2.0](reviews/release-0.2.0/README.md) beschreibt die Änderungen und den Zitatabgleich. Alle Verbindungen sind fachlich „offen“ und ihr Belegstand ist „ausstehend“. Anwendungen sollen sich bei diesem Status enthalten (`shouldAbstain` im Kern).

| Datei | Inhalt |
| --- | --- |
| `manifest.json` | Format, Version, Zählungen, SHA-256 jeder Datei |
| `concepts.json`, `norms.json`, `relations.json` | der Graph |
| `model-assessments.json` | Zählungen, Wert und Band je Verbindung; keine einzelnen Modellantworten |
| `experts.json`, `expert-votes.json` | Fachleute und Stimmen (bisher leer) |
| `expert-status.json` | abgeleitet: Fachstatus und Digest je Verbindung |
| `CHANGELOG.md`, `RIGHTS.md`, `diff-from-*.json` | Änderungen, Rechte, maschinenlesbarer Diff |
| `sources.json`, `review.json` (ab 0.2.0) | Gesetzesquellen und Ergebnisse der Modellprüfung |
| `eli-markers.json` (ab 0.3.0) | je Norm Fassung (ELI), Element und SHA-256 der amtlichen RIS-Datei sowie die Zitatprüfung ([Schema](../schemas/eli-markers.schema.json)) |

Die [Datenseite](https://felixinberlin.github.io/MappingTheLaw/data/releases/0.8.0/) bietet Exporte und ein Explorer-Paket. [Graph ausprobieren](../docs/graph-ausprobieren.md) beschreibt den Einstieg.

**Verknüpfungen:** [links/fim-beispiele.json](links/fim-beispiele.json) zeigt an drei FIM-Leistungen, wie FIM und Graph über einen gemeinsamen Paragraphen zusammenhängen. Enthalten sind Schlüssel, Name, Freigabestatus, Link und zugeordnete Normen. Die Lizenz der Releases gilt für diese Angaben aus dem FIM-Portal nicht. Alle Links sind nicht enthalten, solange die Rechte ungeklärt sind (E25). Wie man lokal weitere Links erzeugt, steht in der [Anleitung](../docs/integrations/fim.md#auf-dem-eigenen-rechner-arbeiten).

Mit `npm run validate` lassen sich Schemas, Prüfsummen und Verweise prüfen. Der [Bau von 0.3.0](reviews/release-0.3.0/README.md#lokal-nachbauen-und-prüfen) ergänzt die ELI-Marker aus vier RIS-Dateien. Der [Bau von 0.2.0](reviews/release-0.2.0/README.md#lokal-nachbauen-und-prüfen) verwendet die gespeicherten Gesetzesfassungen und die Entscheidungen der Prüfrunden. Ein allgemeines Release kann aus einem Paket von `scripts/sample-from-knowledge.mjs --all` gebaut werden.

- **Mit geklärten Rechten:** `node scripts/build-release.mjs --package <graph.json> --release <x.y.z> --rights cc-by-4.0 --rights-file <RIGHTS.md>`. Die Datei sagt, wer welche Rechte freigegeben hat. Das Skript übernimmt sie unverändert und schreibt nie selbst eine Freigabe.
- **Nur für die eigene Arbeit:** `node scripts/build-release.mjs --package <graph.json> --release <x.y.z> --rights not-cleared --out <Ordner>`. Das Ergebnis hat ein eigenes Format und keine Lizenz. Es darf nicht in `data/releases` liegen, und die Exporte lehnen es ab. Ansehen ist möglich. Die Markierung verhindert Versehen. Sie ist kein Schutz vor absichtlichen Änderungen.

`--previous` wird abgelehnt, weil das Skript keine Releases vergleicht.
