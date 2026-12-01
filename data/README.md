# Daten

Versionierte Releases des Graphen im offenen Austauschformat (`schemas/`). Lizenz: CC BY 4.0, siehe `RIGHTS.md` im jeweiligen Release.

| Release | Inhalt | Stand |
| --- | --- | --- |
| [0.1.0](releases/0.1.0/) | gesamter Graph: 262 Begriffe, 186 Normen, 668 Verbindungen | Datenstand 23.11.2026 |

**Was ein Release ist:** das Ergebnis der Modellrunden und der Sichtung durch das Projekt, nicht ihr Protokoll. Jede Verbindung trägt die Zählung der Modellantworten, ihren Wert und ihr Band, und ihre Belege mit Art: von Modellen für diese Verbindung genannte Fundstellen (`model_cited`) oder, ersatzweise, die Normen ihrer Begriffe (`concept_norm`). **Fachleute haben noch keine Verbindung geprüft:** jeder Fachstatus ist „offen“, jeder Beleg „ausstehend“. Anwendungen sollen sich enthalten, solange eine Verbindung nicht fachlich bestätigt ist (`shouldAbstain` im Kern).

| Datei | Inhalt |
| --- | --- |
| `manifest.json` | Format, Version, Zählungen, SHA-256 jeder Datei |
| `concepts.json`, `norms.json`, `relations.json` | der Graph |
| `model-assessments.json` | Zählungen, Wert und Band je Verbindung; keine einzelnen Modellantworten |
| `experts.json`, `expert-votes.json` | Fachleute und Stimmen (in 0.1.0 leer) |
| `expert-status.json` | abgeleitet: Fachstatus und Digest je Verbindung |
| `CHANGELOG.md`, `RIGHTS.md`, `diff-from-none.json` | Änderungen, Rechte, maschinenlesbarer Diff |

**Verknüpfungen:** [links/fim-beispiele.json](links/fim-beispiele.json) zeigt an drei FIM-Leistungen, wie FIM und Graph über einen gemeinsamen Paragraphen zusammenhängen. Enthalten sind Schlüssel, Name, Freigabestatus, Link und zugeordnete Normen. Die Lizenz der Releases gilt für diese Angaben aus dem FIM-Portal nicht. Alle Links sind nicht enthalten, solange die Rechte ungeklärt sind (E25). Wie man lokal weitere Links erzeugt, steht in der [Anleitung](../docs/integrations/fim.md#auf-dem-eigenen-rechner-arbeiten).

Prüfen: `npm run validate` (Schemas, Prüfsummen, Verweise). Neu bauen aus einem Paket von `scripts/sample-from-knowledge.mjs --all`:

- **Mit geklärten Rechten:** `node scripts/build-release.mjs --package <graph.json> --release <x.y.z> --rights cc-by-4.0 --rights-file <RIGHTS.md>`. Die Datei sagt, wer welche Rechte freigegeben hat. Das Skript übernimmt sie unverändert und schreibt nie selbst eine Freigabe.
- **Nur für die eigene Arbeit:** `node scripts/build-release.mjs --package <graph.json> --release <x.y.z> --rights not-cleared --out <Ordner>`. Das Ergebnis hat ein eigenes Format und keine Lizenz. Es darf nicht in `data/releases` liegen, und die Exporte lehnen es ab. Ansehen ist möglich. Die Markierung verhindert Versehen. Sie ist kein Schutz vor absichtlichen Änderungen.

`--previous` wird abgelehnt, weil das Skript keine Releases vergleicht.
