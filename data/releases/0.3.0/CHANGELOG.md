# Release 0.3.0

Datenstand 2026-12-11 · Grundlage: Release 0.2.0 (Graph unverändert) und amtliche RIS-Dateien (Entscheidung E27)

- **Graph unverändert:** 268 Begriffe, 244 Normen, 666 Verbindungen; `concepts.json`, `norms.json`, `relations.json`, Modellbewertungen, Fachstatus, `sources.json` und `review.json` sind byte-gleich mit 0.2.0 (`diff-from-0.2.0.json` ist leer). Der Gesetzeswortlaut stammt weiter aus gesetze-im-internet.de vom 2. Dezember 2026.
- **Neu: `eli-markers.json`.** Für 137 von 244 Normen nennt die Datei die Fassung (ELI) und das Element (`art-z…`, `art-z…_abs-z…`) in der amtlichen RIS-Datei sowie deren SHA-256: 48 genau auf den Paragraphen, 35 genau auf den Absatz, 54 auf das umfassende Element. Bei allen 137 geprüften Zitaten steht der Wortlaut in genau diesem Element.
- **Quellen:** SGB II (`bgbl-1/2003/s2955/2026-04-16/2/deu`), SGG (`bgbl-1/1953/s1239/2026-10-22/1/deu`), SGB XII (`bgbl-1/2003/s3023/2026-07-24/1/deu`), GrusiGV (`bgbl-1/2007/s2942/2026-04-16/1/deu`). Die übrigen 107 Normen betreffen Gesetze, die RIS am 10.12.2026 nicht in aktueller Fassung anbietet (unter anderem SGB I, SGB III, SGB X).
- **`eli` in `norms.json` bleibt `unresolved`.** Wie eine ELI für eine einzelne Vorschrift geschrieben wird, ist noch nicht festgelegt; bis dahin stehen Kennungen nur in `eli-markers.json`.
- **Grenzen:** Das RIS-Portal ist in der Testphase. Eine RIS-Datei belegt eine Fassung, nicht ihre Geltung an einem Stichtag. Ein Marker ist eine Adresse mit Zitatprüfung, keine Fachprüfung.
- **Fachleute haben noch keine Verbindung geprüft.** Der Fachstatus aller Verbindungen ist „offen“.
