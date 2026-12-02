# Release 0.2.0

Datenstand 2026-12-02 · Grundlage: Release 0.1.0, Prüfgraph Brennholz und die Prüfrunde vom 2. Dezember 2026

- 268 Begriffe, 244 Normen, 666 Verbindungen (davon 258 Zuordnungen „ist geregelt in“).
- **Gesetzestexte:** Jede Norm enthält Wortlaut und Link aus den amtlichen XML-Dateien von gesetze-im-internet.de sowie die Überschrift, soweit vorhanden. `sources.json` nennt Abrufstand und SHA-256 der Archive.
- **Belege mit Fundstelle und Zitat:** 591 Verbindungen tragen ein maschinell wiedergefundenes Zitat (`kind: authored`, Zitat in `note`). Die Fundstelle nennt die Stelle, an der der Abgleich gelang. 12 der abgeglichenen Zitatvorschläge wurden verworfen.
- **Prüfrunden:** Die Modellprüfung hat die Verbindungen und Begriffe des Prüfstands erfasst. Nach Gegenprobe und Zitatabgleich wurden Korrekturen und neue Normzuordnungen übernommen. In der dritten Runde liegen 30 von 500 vorbereiteten Modellentscheidungen vor. `review.json` dokumentiert die Ergebnisse und 145 übernommene Einträge zu Verbindungen, einschließlich entfernter Dubletten.
- **Gültigkeit der Begriffe:** 154 Begriffe mit Zeitraum (in 0.1.0: keiner).
- Doppelte Normschlüssel zusammengeführt: sgg183 → sgg_183, sgg66 → sgg_66, sgg84 → sgg_84, sgg86a → sgg_86a, sgg86b → sgg_86b, sgg87 → sgg_87, sgg88 → sgg_88.
- Verbindungsarten: broader_than 47, close_match 7, evidence_for 3, exact_match 2, exception_to 12, governed_by 258, identifies 2, part_of 20, related_to 221, requires 61, supersedes 2, triggers 31.
- Änderungen gegenüber 0.1.0: 125 neu, 127 entfallen, 473 geändert (`diff-from-0.1.0.json`).
- **Fachleute haben noch keine Verbindung geprüft.** Der Fachstatus aller Verbindungen ist „offen“, jeder Beleg „ausstehend“. Die Modellprüfung ersetzt keine Fachprüfung.
- ELI-Kennungen sind weiter nicht aufgelöst (`eli: unresolved`): automatische Abrufe beim Rechtsinformationsportal sind ausgeschlossen, bis die Nutzung geklärt ist.
