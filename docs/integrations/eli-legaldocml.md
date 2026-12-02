# ELI und LegalDocML.de

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Feste Kennungen für Gesetze, ihre Fassungen und Paragraphen. Damit lässt sich sagen, was sich zwischen zwei Fassungen geändert hat und welche Verbindungen zu prüfen sind.

## Stand

Die Pakete [`@mappingthelaw/legaldocml`](../../packages/legaldocml/README.md), [`@mappingthelaw/eli`](../../packages/eli/README.md) und [`@mappingthelaw/neuris`](../../packages/neuris/README.md) sowie der Offline-Befehl `npm run eli:pilot` (`--xml` und `--xml-dir`) sind umgesetzt und getestet:

- **`@mappingthelaw/legaldocml`:** Offline-Parser für amtliche RIS-XML-Dateien (`LegalDocML.de 1.9` / `norm/0.1`) inklusive `<akn:inline refersTo="amtliche-abkuerzung">` (z. B. `GrusiGV`), `Art.`/`Artikel`-Nummern und Fassungsvergleich (`diffLegalDocMlVersions`).
- **`@mappingthelaw/eli`:** Einzel-Resolver (`resolveNormsFromLegalDocMl`) und gesetzesübergreifender Korpus-Resolver (`resolveNormsAcrossCorpus`) mit HTML-Absatzanker-Links (`.../art-z*.html#art-z*_abs-z*`) und Präzisionsrangfolge.
- **`@mappingthelaw/neuris`:** Reine Offline-Helfer für Allowlist/URL-Bau (`/v1/legislation`, `/v1/rechtsprechung`), Hydra-Antworten, XSS-bereinigtes Artikel-HTML (`parseNeurisArticleHtml`) und `normenkette`-Zuordnung ohne Einfluss auf Fachstatus oder Stimmen.
- **Offline-Abgleich SGB II:** Gegen die lokal gespeicherte amtliche SGB-II-XML-Datei (`eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu`, 156 Artikel, SHA-256 `7a9ea928…`) ordnet der Resolver alle 71 SGB-II-Normen aus Release 0.1.0 zu (`31` `exact_paragraph`, `27` `exact_absatz`, `13` `coarser_match`, `0` `ambiguous`, `115` `unresolved`; § 59 SGB II ergibt `art-z59`). Weitere Gesetze (`GrusiGV`, `SGG`) und Fassungsunterschiede sind mit synthetischen Offline-Fixtures getestet. Die ELI-Angaben beider Releases bleiben `unresolved`. Der Gesetzeswortlaut in 0.2.0 stammt aus Gesetze-im-Internet-XML und hat ein eigenes Quellenregister.

## Grenzen

Nur Kennungen aus amtlichen Quellen; die Kennungen aus dem Prototyp werden nicht übernommen. Eine gespeicherte XML-Datei belegt nur diese Fassung, noch nicht ihre Gültigkeit für jedes Stichtagsdatum im Graphen. Eine neue Fassung oder ein verknüpftes Urteil ändert keine fachliche Aussage; sie zeigt nur, was zu prüfen ist. Kein automatisierter Abruf vom RIS-Portal (`robots.txt` untersagt `/` auf `testphase.` und `docs.rechtsinformationen.bund.de`).

## Nächster Schritt

Weitere Gesetze (insbesondere SGB I, SGB III und SGB X) über manuell gespeicherte amtliche Dateien prüfen, Fassungszeiträume mit den Gültigkeitsdaten der Relationen abgleichen sowie Metadatenrechte und Profilvalidierung gegen das RIS-Schema (GPL-3.0) klären, bevor ein späteres Release ELIs befüllt.
