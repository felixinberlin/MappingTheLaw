# Prüfgraph Brennholz

Datenstand 2. Dezember 2026. Dieser Entwurf erweitert Release 0.1.0 um die
Brennstoffbeschaffung und um getrennte Prüfwege für Anlieferung, einmaliges
Einlagern und wiederkehrende persönliche Hilfe. Die Aussagen sind fachlich offen.

Release 0.2.0 übernimmt Teile dieses Entwurfs. Im veröffentlichten Explorer lässt
sich der [Brennstoffbegriff](https://felixinberlin.github.io/MappingTheLaw/explorer/#concept=CONCEPT_SGB2_KD_ONETIME_HEATING) öffnen.

Im lokalen Entwicklungsserver auf `future-main` öffnet **Prüfgraph Brennholz öffnen** ebenfalls den ursprünglichen Entwurf.

Für einen Vergleich mit dem ursprünglichen Prüfgraphen nach `npm run build:packages`
die Datei erzeugen und im Explorer unter **Eigenen Graphen laden** öffnen.

```sh
node scripts/brennholz-review.ts > /tmp/brennholz-pruefgraph.json
```

## Änderungen am Graphen

- Der vorhandene Begriff für die Heizmittelbevorratung bleibt unter seiner ID
  durchsuchbar. Er führt zusätzlich zum genauen Satz in § 22 Abs. 1 Satz 1
  und wird als Teil der Bedarfe für Unterkunft und Heizung dargestellt.
- Anlieferung, Einlagerung und wiederkehrende Hilfe sind eigene Begriffe.
  Ihre `related_to`-Verbindungen führen zur weiteren Prüfung. Der Härtefall-Mehrbedarf
  hat eine direkte Zuordnung zu § 21 Abs. 6. Die Verweise auf SGB V, IX, XI
  und XII führen zu möglichen anderen Leistungen. Ihr Wortlaut ist in diesem
  Entwurf noch nicht mit einer gespeicherten Fassung abgeglichen.
- Der alte Heizkostenantrag und seine Verbindung zur damaligen Vermögensprüfung
  sind auf 2023 begrenzt. Die früheren `triggers`- und `requires`-Kanten zu
  dieser Antragsart entfallen im Prüfgraphen. Die begrenzte Verknüpfung erhält die
  bisherige Aussage-ID mit neuem Aussage-Digest und bekommt keine früheren
  Modellstimmen zugerechnet. § 37 Abs. 2 Satz 3 und 4 ist separat verlinkt.
- Die `related_to`-Kante zwischen Kostensenkungsaufforderung und Angemessenheit
  bleibt als Verweis erhalten. Die Gegenrichtung allein rechtfertigt keine
  Löschung. Für eine fachliche Bewertung der bestehenden `triggers`-Kante sind
  unter anderem Höhe, Dauer und Zumutbarkeit nach § 22 Abs. 1 zu prüfen.

## Zwei unabhängige Modellstimmen

Die erste Stimme prüfte die Sachfrage anhand öffentlicher Primärquellen ohne
Einsicht in den Graphen oder die frühere Antwort. Die zweite sah die gespeicherten
Quellen, die vorhandenen Aussagen und den Vorschlag aus Graph Studio. Hier stehen
die Entscheidungen in Kurzform. Frühere Modellzahlen bleiben den Aussagen
zugeordnet, für die sie erhoben wurden. Im Fachstatus bleiben beide Stimmen
unberücksichtigt.

| Aussage | Blind | Mit Graph und Daten | Umsetzung im Prüfgraphen |
| --- | --- | --- | --- |
| Tatsächliche, angemessene Beschaffung von Heizmaterial nach § 22 | Zustimmung | Zustimmung | Direkte Normzuordnung und Einordnung in KdU |
| Kosten der erforderlichen Anlieferung | Eingrenzung auf unmittelbare Beschaffung | Eingrenzung auf tatsächliche, notwendige Kosten mit örtlicher Quelle | Prüfhinweis |
| Gesondert bezahltes Einlagern oder Stapeln | Eingrenzung auf einmalige, notwendige Hilfe als örtlich belegte Möglichkeit | Enthaltung zur Kostenzuordnung | Eigener Begriff und offene Verbindung |
| Wiederkehrendes Tragen als ungedeckter Hilfebedarf | Eingrenzung auf Prüfung nach § 21 Abs. 6 und mögliche andere Hilfen | Eingrenzung auf den konkreten Bedarf und die jeweiligen Voraussetzungen | Prüfwege zu Härtefall, Pflege, Haushalt und Teilhabe |
| Automatische Bewilligung, doppelte Berücksichtigung derselben Ausgabe oder allgemeine Vorrangfolge | Ablehnung bzw. Enthaltung zur Vorrangfolge | Ablehnung einer allgemeinen Vorrangfolge | Keine solche Aussage übernommen |
| Frühere Heizkostenanträge und Vermögensprüfung | Außerhalb der blinden Sachfrage | Historischen Verweis behalten und umgekehrtes `requires` verwerfen | Zeitraum 2023 und eigene Normzuordnung |

### Fundstellen

- **Beschaffung und Fälligkeit.** BSG, 8. Mai 2019, B 14 AS 20/18 R, Rn. 10–14,
  zur Beschaffung von Heizöl und Kohle. Die neuere Entscheidung B 14 AS 19/20 R
  erläutert in Rn. 21–24 die Zuordnung fälliger Aufwendungen. Der häufig zitierte
  Beschluss B 7b AS 40/06 R stammt aus einem Heizölverfahren und betrifft im
  Tenor die Verfahrenskosten. [BSG 2019, Entscheidungstext](https://de.openlegaldata.io/case/bsg-2019-05-08-b-14-as-2018-r) · [BSG 2021](https://www.bsg.bund.de/SharedDocs/Downloads/DE/Entscheidungen/2021/2021_05_19_B_14_AS_19_20_R.pdf?__blob=publicationFile&v=2#page=6)
- **Anlieferung und Einlagerung.** Saarlands Handlungsanleitung, Nr. 3.4.1(a),
  nimmt Holzlieferungen als Beispiel für einmalige Heizkosten auf. Cottbus
  erörtert unter Nr. 6.11–6.12 bestimmte Beschaffungsnebenkosten und Einlagerung,
  vor allem bei Kohle und fehlender zumutbarer Hilfe. Das LSG Schleswig-Holstein
  gibt die Aussage zur gelieferten Ware als Vortrag des beklagten Trägers wieder.
  [Saarland](https://www.landkreistag-saarland.de/fileadmin/user_upload/Landkreistag/Veroeffentlichungen/HandlungsanleitungDaten/KdU_Handlungsanleitung_2024.pdf#page=24) · [Cottbus](https://cottbus.de/wp-content/uploads/2025/04/Unterkunftsrichtlinie_CB_202409.pdf#page=28) · [LSG Schleswig-Holstein, L 3 AS 66/18, S. 3–6](https://www.schleswig-holstein.de/DE/justiz/gerichte-und-justizbehoerden/LSG/Presse/Sozialrecht_im_Alltag/Nachweis_von_Heizkosten/Urteil_Heizkosten.pdf?__blob=publicationFile&v=1#page=3)
- **Wiederkehrende Hilfe.** Die BA nennt kleine Haushaltshilfe in Rz. 21.41
  als möglichen Anwendungsfall. BSG B 7 AS 17/23 R, Rn. 28, 32, 36 und 38,
  behandelt die Voraussetzungen eines besonderen unabweisbaren Bedarfs bei
  anderen Ausgaben. Beide Quellen lassen die Einordnung von Tragehilfe im
  konkreten Fall offen. Für die Abgrenzung von Teilhabe und Pflege ist auch
  § 13 Abs. 3 SGB XI einschlägig.
  [BA, § 21](https://www.arbeitsagentur.de/datei/dok_ba034415.pdf#page=19) · [BSG 2024](https://www.bsg.bund.de/SharedDocs/Downloads/DE/Entscheidungen/2024/2024_12_17_B_07_AS_17_23_R.pdf?__blob=publicationFile&v=2#page=8) · [§ 13 SGB XI](https://www.gesetze-im-internet.de/sgb_11/__13.html)
- **Historische Antragstellung.** § 37 Abs. 2 Satz 4 begrenzt die Sonderregel
  auf bis Ende 2023 gestellte Anträge. Die damalige Vermögensprüfung knüpfte
  an den einmonatigen Leistungsanspruch nach Berücksichtigung des Einkommens an.
  [§ 37 SGB II](https://www.gesetze-im-internet.de/sgb_2/__37.html) · [BA, § 12, Rz. 12.29–12.30](https://www.arbeitsagentur.de/datei/dok_ba023900.pdf#page=20)

## Wiederholbare Prüfungen

```sh
node scripts/check-brennholz-sgb2.ts /pfad/zur/gespeicherten/sgb2-regelungstext-1.xml
uv run data/reviews/brennholz/check-rdf.py
npm run check
```

Der ELI-Abgleich erkennt § 21 Abs. 6 auf Absatzebene. Die Satzverweise in
§ 22 und § 37 werden dem jeweiligen Absatz zugeordnet. Das Skript prüft dort
die entscheidenden Textmerkmale. RDFLib vergleicht Turtle und JSON-LD.
pySHACL prüft Struktur und Status und lehnt eine Gegenprobe ohne Fachstatus ab.
SPARQL sucht nach *Brennholz* und liefert beide §-22-Anker mit Fachstatus.
Die Prüfungen vergeben keine fachliche Bestätigung.

## Nachnutzung in Jobcenter-Hilfe

Die Probe mit `knowledge/scripts/graph-snapshot.mjs` fand 666 bereits bekannte
Verbindungen, zwei neue Aussagen zwischen bekannten Knoten und 18 Aussagen mit
neuen Knoten. Ein Snapshot schaltet nur vorhandene Aussagen sichtbar. Er
übernimmt weder die neuen Knoten noch den korrigierten Zeitraum der
wiedererkannten historischen Verknüpfung.

Für die App eignet sich ein optionales Thema **Heizkosten und Brennholz**
im bestehenden Explorer. Nach der Prüfung die Begriffe und Normen in
`knowledge` erfassen und die Verbindungen über `graph-propose.mjs` zur Sichtung
einreichen. Im Explorer genügen dann stabile Links auf die Begriffe und die
vorhandene Rechtsquellen-Ansicht für Normen. Für Fälle in Berlin kann der
Artikel die örtliche Brennstoffhilfe mit ihrer Zuständigkeit verlinken.
Im Formular oder Briefentwurf lassen sich Kauf, Anlieferung und wiederkehrende
Hilfe getrennt erfassen. Voraussetzung dafür ist eine Prüfung der Inhalte
dieser Eingaben und der jeweils zugehörigen Quellen. [Berliner AV-Wohnen](https://sozialrecht.berlin.de/kategorie/ausfuehrungsvorschriften/av-wohnen-573488.html) · [Berliner Hinweise zu festen Brennstoffen](https://sozialrecht.berlin.de/kategorie/sonstige/so-leistungen-heizung-601787.html)
