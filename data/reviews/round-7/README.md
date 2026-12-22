# Runde 7 · Fehlende Normzuordnungen (`governed_by`) auf Grundlage von 0.5.0

Datenstand 2026-12-22 · Gesetzesarchiv 2026-12-02 · Basis [Release 0.5.0](../../releases/0.5.0/)

Release 0.5.0 enthält 279 Normknoten, von denen 168 über Kanten im Graphen angebunden sind. 111 Normknoten hatten bislang keine Graphkante (36 gröbere Oberparagraphen neben genaueren Absatzknoten, 18 nur in Belegen zitierte Normen, 7 in früheren Runden abgelöste Normen, 50 ohne Verweis in 0.5.0). Gleichzeitig trugen 78 von 269 Begriffen noch keine direkte `governed_by`-Kante.

Runde 7 stellt 28 vorab geprüfte Ergänzungsvorschläge zusammen, die ausschließlich vorhandene Begriffe mit bisher unverbundenen Normknoten aus 0.5.0 verknüpfen (`round-7.json`). Vier weitere naheliegende Paare wurden bereits vor der blinden Prüfung ausgesondert und mit Begründung dokumentiert (`declinedBeforeBlindCheck`):

- `CONCEPT_BEVOLLMAECHTIGTE_PERSON → norm:sgb10_13`: `sgb10_13` bildet in 0.5.0 nur § 13 Abs. 4 SGB X (Beistand) ab, nicht § 13 Abs. 1 SGB X (Bevollmächtigte).
- `CONCEPT_AUSSCHLUSS_ALTERSRENTE → norm:sgb2_7a`: § 7a SGB II regelt die Altersgrenzentabelle; der Leistungsausschluss steht in § 7 Abs. 4 SGB II.
- `CONCEPT_WERBUNGSKOSTEN_ABSETZUNGEN → norm:estg_9`: Der Begriff beschreibt SGB-II-Absetzungen (§ 11b SGB II), nicht allein § 9 EStG.
- `ELTERNGELD_ANRECHNUNG_SGB_II → norm:sgb2_11a`: § 11a SGB II regelt nicht die Elterngeldanrechnung.

## Blinde Prüfung und Übernahme

Die 28 Vorschläge wurden über `review.mjs` deterministisch und über `SHA-256` A/B-verblindet geprüft (`packetSha256: 8eee5be25300a14149d9f82f2e058142db5d81e6072960d5c09b6973b66a2f2c`). Das Ergebnis der sechs Modelle aus drei Anbieterfamilien und der Bau von Release 0.6.0 stehen in [Prüfrunde 0.6.0](../release-0.6.0/README.md). **Alle Aussagen bleiben fachlich offen.**

## Lokal prüfen

```sh
npm run build:packages
node data/reviews/round-7/review.mjs --gii ~/Jobcenter-research/gii/2026-12-02 --cases >/dev/null
```
