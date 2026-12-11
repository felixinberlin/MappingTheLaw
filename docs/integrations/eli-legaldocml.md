# ELI und LegalDocML.de

> Stand 11.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Feste Kennungen für Gesetze, ihre Fassungen und Paragraphen. Damit lässt sich sagen, was sich zwischen zwei Fassungen geändert hat und welche Verbindungen zu prüfen sind.

## Stand

Die Pakete [`@mappingthelaw/legaldocml`](../../packages/legaldocml/README.md), [`@mappingthelaw/eli`](../../packages/eli/README.md) und [`@mappingthelaw/neuris`](../../packages/neuris/README.md) sowie der Offline-Befehl `npm run eli:pilot` (`--xml` und `--xml-dir`) sind umgesetzt und getestet:

- **`@mappingthelaw/legaldocml`:** Offline-Parser für amtliche RIS-XML-Dateien (`LegalDocML.de 1.9` / `norm/0.1`) inklusive `<akn:inline refersTo="amtliche-abkuerzung">` (z. B. `GrusiGV`), `Art.`/`Artikel`-Nummern und Fassungsvergleich (`diffLegalDocMlVersions`).
- **`@mappingthelaw/eli`:** Einzel-Resolver (`resolveNormsFromLegalDocMl`) und gesetzesübergreifender Korpus-Resolver (`resolveNormsAcrossCorpus`) mit HTML-Absatzanker-Links (`.../art-z*.html#art-z*_abs-z*`) und Präzisionsrangfolge.
- **`@mappingthelaw/neuris`:** Reine Offline-Helfer für Allowlist/URL-Bau (`/v1/legislation`, `/v1/rechtsprechung`), Hydra-Antworten, XSS-bereinigtes Artikel-HTML (`parseNeurisArticleHtml`) und `normenkette`-Zuordnung ohne Einfluss auf Fachstatus oder Stimmen.
- **Offline-Abgleich SGB II:** Gegen die lokal gespeicherte amtliche SGB-II-XML-Datei (`eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu`, 156 Artikel, SHA-256 `7a9ea928…`) ordnet der Resolver alle 71 SGB-II-Normen aus Release 0.1.0 zu (`31` `exact_paragraph`, `27` `exact_absatz`, `13` `coarser_match`, `0` `ambiguous`, `115` `unresolved`; § 59 SGB II ergibt `art-z59`). Weitere Gesetze (`GrusiGV`, `SGG`) und Fassungsunterschiede sind mit synthetischen Offline-Fixtures getestet. Die ELI-Angaben beider Releases bleiben `unresolved`. Der Gesetzeswortlaut in 0.2.0 stammt aus Gesetze-im-Internet-XML und hat ein eigenes Quellenregister.

## ELI-Marker

`npm run eli:markers -- --release <Release-Ordner> --xml-dir <Ordner mit gespeicherten RIS-Dateien> --out <Datei>` schreibt für jede Norm eines Releases eine Datei nach [`schemas/eli-markers.schema.json`](../../schemas/eli-markers.schema.json):

- **Adresse:** Element (`art-z…` oder `art-z…_abs-z…`), Fassung (`expressionEli`) und SHA-256 der Datei, aus der es stammt.
- **Zitatprüfung:** `found`, wenn jedes wörtliche Stück des Zitats in genau diesem Element steht; `not_found`, wenn eine Person nachsehen soll; `not_checked` ohne verwendbares Zitat oder ohne Treffer.
- **Eine Fassung je Gesetz:** Liegen zwei Dateien desselben Gesetzes vor, bricht der Befehl ab. So mischt ein Release keine Fassungen.
- **Nicht gespeichert:** GUIDs (sie unterscheiden sich zwischen zwei RIS-Dokumenten mit demselben Wortlaut), Portal-Links und Gesetzestext.
- **Nicht in `data/releases`:** Ein veröffentlichtes Release bleibt unverändert; der Befehl schreibt dort nicht hinein, und `norms.json` behält `eli: "unresolved"`. Ein neues Release übernimmt die Marker über seinen Builder: [Release 0.3.0](../../data/reviews/release-0.3.0/README.md) enthält sie für den Graphen von 0.2.0.

**Probelauf (11.12.2026, lokal, nicht veröffentlicht):** Release 0.2.0 gegen die amtlichen RIS-Dateien, die eine Person für SGB II (`2026-04-16/2`), SGG (`2026-10-22/1`), SGB XII (`2026-07-24/1`) und GrusiGV (`2026-04-16/1`) gespeichert hat: 137 von 244 Normen zugeordnet (`48` `exact_paragraph`, `35` `exact_absatz`, `54` `coarser_match`, `0` `ambiguous`), bei allen 137 steht das Zitat im zugeordneten Element. Die übrigen 107 Normen betreffen Gesetze, die das RIS-Portal in der Testphase noch nicht in aktueller Fassung anbietet (unter anderem SGB I, III, X).

**API-Abfrage (11.12.2026, acht Anfragen nach E27):**

- **SGB I, III und X** fehlen in `/v1/legislation`, auch bei Suche nach Titel und Untertitel. Die 107 offenen Normen bleiben offen, bis NeuRIS diese Gesetze anbietet.
- **SGB II:** Die neueste Fassung in der API ist `2026-04-16/2`, die Fassung der Marker von 0.3.0. Der Gesetze-im-Internet-Text, aus dem die Zitate stammen (Stand 28.10.2026), nennt dasselbe Änderungsgesetz als letzte Änderung (G v. 16.4.2026 I Nr. 107). Marker und Zitate beziehen sich also auf denselben Rechtsstand.
- **Nicht mehr erreichbar:** Die Adresse `…/2003/s2955/2026-07-01/1/deu/2026-07-14/regelungstext-verkuendung-1.xml` (SGB II, Fassung 01.07.2026), die die RUML-Datei des Explorers als Quelle nennt, liefert `404`; ebenso die SGB-I-Adresse `…/1975/s3015/2026-07-29/1/deu/2026-07-28/…`. Eine in RUML eingebettete Fassung ist deshalb keine Quelle für Marker; Marker stützen sich nur auf Dateien, die die API ausliefert.

## Rechte und Abruf

**Veröffentlichen (entschieden am 11.12.2026, [E27](../roadmap.md#offene-entscheidungen)):** ELI-Kennungen, Element-Kennungen (eIds) und SHA-256-Prüfsummen dürfen in Releases stehen. Sie sind Tatsachenangaben zu amtlichen Werken, die keinen Urheberrechtsschutz genießen (§ 5 Abs. 1 UrhG). NeuRIS stellt die Daten öffentlich bereit (§ 2 Abs. 1 Nr. 3 DNG); sie dürfen für jeden Zweck genutzt werden (§ 4 Abs. 1 DNG), und öffentliche Stellen berufen sich nicht auf das Recht des Datenbankherstellers nach § 87b UrhG (§ 2 Abs. 5 DNG). Das Projekt spiegelt kein vollständiges XML-Korpus und keine Rechte Dritter. Sobald NeuRIS Nutzungsbedingungen veröffentlicht (§ 4 Abs. 3 DNG, etwa zur Quellenangabe), prüfen wir sie erneut.

**Abruf (entschieden am 11.12.2026, [E27](../roadmap.md#offene-entscheidungen)):** Programme und KI-Agenten dürfen die dokumentierte öffentliche API (`https://testphase.rechtsinformationen.bund.de/v1/…`) und die Bulk-ZIP-Dateien (`/v1/bulk-zip-links`) nutzen: höchstens eine Anfrage pro Sekunde, bei `429` die Wartezeit aus `Retry-After` abwarten, keine Webseiten des Portals durchsuchen. Abgerufene Dateien werden mit Datum und SHA-256 gespeichert; Tests und `npm run check` bleiben offline. Die `robots.txt` (`Disallow: /`) richtet sich an Crawler der Websites; die API-Dokumentation lädt ausdrücklich zur Nutzung durch Programme ein, auch für Bulk-Downloads zu Forschungszwecken (Quelle: [`digitalservicebund/ris-search`](https://github.com/digitalservicebund/ris-search), Ordner `api-docs/`, gelesen am 11.12.2026).

## Grenzen

Das RIS-Portal ist in der Testphase; sein Datenbestand ist unvollständig, und Kennungen können sich noch ändern. Nur Kennungen aus amtlichen Quellen; die Kennungen aus dem Prototyp werden nicht übernommen. Eine gespeicherte XML-Datei belegt nur diese Fassung, noch nicht ihre Gültigkeit für jedes Stichtagsdatum im Graphen. Eine neue Fassung oder ein verknüpftes Urteil ändert keine fachliche Aussage; sie zeigt nur, was zu prüfen ist.

## Nächster Schritt

Festlegen, wie eine ELI für eine einzelne Vorschrift geschrieben wird; erst dann kann ein Release `eli` in `norms.json` aus den Markern befüllen (in 0.3.0 bleibt es `unresolved`). Weitere Gesetze (insbesondere SGB I, SGB III und SGB X) über manuell gespeicherte amtliche Dateien prüfen, Fassungszeiträume mit den Gültigkeitsdaten der Relationen abgleichen sowie die Profilvalidierung gegen das RIS-Schema (GPL-3.0) klären, bevor ein späteres Release ELIs befüllt.
