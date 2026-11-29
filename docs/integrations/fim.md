# FIM: vom Gesetz zur Verwaltungsleistung

> Stand 29.11.2026 · [Roadmap M4](../roadmap.md#m4-offene-standards) · In der Demo: Seite „FIM“ (`#fim`) und im Graphen bei den Normen der drei Beispiele, zum Beispiel `explorer/#norm=sgb1_60&fim=1`

## Was es dem Graphen bringt

Der Graph zeigt, welche Begriffe eine Norm regelt. FIM (Föderales Informationsmanagement) nennt Leistungen der Verwaltung und ihre Rechtsgrundlagen. **Der gemeinsame Paragraph verbindet beides:**

```text
Begriff ──ist geregelt in──► Norm ◄╌╌Rechtsgrundlage laut FIM╌╌ Leistung
        (mit Fachstatus)            (Angabe von FIM, keine Verbindung im Graphen)
```

Ändert sich ein Paragraph, lässt sich nachsehen, welche Begriffe und welche verknüpften Leistungen zu prüfen sind. Automatische Hinweise gibt es noch nicht. Andere Programme können Daten über den amtlichen Leistungsschlüssel verbinden.

## Wie es funktioniert

Das Paket [`packages/fim`](../../packages/fim/README.md) liest nur gespeicherte Dateien. Laden können nur zwei [Befehle](#auf-dem-eigenen-rechner-arbeiten).

1. **Leistungen:** `linkFimServices` vergleicht Gesetz und Paragraph der Rechtsgrundlage mit den Normen. Absätze werden nicht verglichen. Unklare Angaben wie „ff.“ oder „i. V. m.“ werden ausgelassen, und Paragraphen aus einem Bereich („§§ 19-23“) sind mit `inRange` markiert. Der Freigabestatus bleibt erhalten.
2. **Kennungen:** `checkFimReference` bestätigt eine Kennung nur, wenn auch ihr amtlicher Name passt. `F00000102` hieß im Prototyp „Hauptantrag“, in FIM aber „Handelsregisternummer“.
3. **Formularfelder:** `proposeFieldBinding` schlägt ein bestätigtes Feld für einen Begriff vor. Der Status ist immer `proposed`. Bisher gibt es keinen Vorschlag.

Nichts davon ändert Verbindungen, Belege oder den Fachstatus. Ein gemeinsamer Paragraph bedeutet auch keinen Anspruch auf eine Leistung.

## Beispiele

Die Daten stehen in [`fim-beispiele.json`](../../data/links/fim-beispiele.json), alle mit dem Status „gold“. Tests vergleichen den Teil aus dem Graphen mit Release 0.1.0.

| Begriff | Norm im Graphen | Rechtsgrundlage laut FIM | Leistung |
| --- | --- | --- | --- |
| Mitwirkungspflichten und 7 weitere | § 60 Abs. 1 SGB I (auch im kleinen Beispiel) | § 60 SGB I | Grundsicherungsgeld Änderung |
| Einstiegsgeld | § 16b SGB II | § 16b SGB II | Einstiegsgeld zur Eingliederung in Arbeit |
| Erstausstattung | § 24 Abs. 3 SGB II | § 24 Absatz 3 Satz 1 SGB II | Leistungen zur Sicherung des Lebensunterhalts - Einmalige Leistungen |

## Warum nur Beispiele?

- **Rechte:** Für die Daten im FIM-Portal haben wir keine Lizenz gefunden. Die CC BY 4.0 auf docs.fitko.de gilt nur für jene Website. Das heißt nicht, dass die Weitergabe verboten ist, aber die Rechte sind noch nicht geklärt (E25). Auch Links allein sind keine Antwort auf diese Frage, wenn daraus eine große Sammlung entsteht. Unsere CC BY 4.0 gilt nicht für die Angaben aus FIM.
- **XRepository:** Dort gibt es eine [amtliche Codeliste](https://www.xrepository.de/details/urn:de:fim:leika:leistung) mit Leistungsschlüsseln und Namen, aber ohne Rechtsgrundlagen. Damit lassen sich Kennungen prüfen, aber keine Links zu Normen bilden. Ihr eigenes Feld „Lizenz“ ist leer. Nach den [allgemeinen Nutzungsbedingungen](https://www.xrepository.de/cms/impressum.html) darf man die Dokumente unverändert und mit Hinweis auf den Urheber nutzen, und Links sind erwünscht. Um Teile auf anderen Servern für Dritte zu speichern, braucht es vorher eine schriftliche Genehmigung. Deshalb liegt die Liste nicht in diesem Repository. Für das FIM-Portal gelten diese Bedingungen nicht.
- **Abruf:** `fimportal.de/robots.txt` schließt bestimmte KI-Agenten aus. Die Beispiele stammen aus einem automatischen Abruf mit einem KI-Agenten, bevor wir das bemerkt haben. Unsere KI-Agenten rufen dort nichts mehr ab. Neue Daten kommen aus Dateien, die Menschen bereitstellen, oder nach einer Erlaubnis.

**Lokaler Test:** In einem Auszug mit 1.062 Leistungen (nicht der ganze Katalog) passen 83 Leistungen zu 73 von 186 Normen. 52 der 83 haben den Status „gold“ (6), 24 keinen, sechs den Code 8 und eine den Code 1. Was 8 und 1 bedeuten, ist noch nicht geprüft. Alle 233 Zuordnungen wurden mit einem zweiten Verfahren geprüft; 68 davon stammen aus Bereichen. Das ist keine Fachprüfung. **Ohne Link ist nicht gesagt, dass es keine Leistung gibt.**

## Auf dem eigenen Rechner arbeiten

**Die 186 Normen des Graphen sind schon dabei** (`data/releases/0.1.0/norms.json`): mit Schlüssel und Fundstelle und, wo vorhanden, einem Link zum amtlichen Text. Die Gesetzestexte selbst sind nicht enthalten und lassen sich mit diesen Befehlen auch nicht laden. Für Links zu FIM gibt es zusätzlich zwei Quellen:

| Quelle | Inhalt | Wer darf laden? |
| --- | --- | --- |
| [XRepository](https://www.xrepository.de/details/urn:de:fim:leika:leistung) | alle Schlüssel und Namen, keine Rechtsgrundlagen | alle, zu den [Nutzungsbedingungen](https://www.xrepository.de/cms/impressum.html) |
| FIM-Portal | auch Rechtsgrundlagen, die für die Links nötig sind | **nur Menschen**, keine KI-Agenten; Nutzungsrechte sind ungeklärt, bitte selbst klären |

### Schritt für Schritt

Nötig sind [Git](https://git-scm.com/) und [Node.js](https://nodejs.org/) 24 oder neuer.

```sh
git clone https://github.com/felixinberlin/MappingTheLaw.git
cd MappingTheLaw
npm ci
```

**1. Ohne Download:** Normen suchen und ein Beispiel ansehen.

```sh
npm run fim -- norms "§ 60"
npm run fim -- show sgb1_60
```

**2. Amtliche Liste laden und vergleichen:** Das prüft Schlüssel und Namen der Links, aber nicht die Verknüpfung mit der Norm.

```sh
npm run fim -- codelist
npm run fim -- check
```

Eine andere Fassung lädt `npm run fim -- codelist --version 20260626`. `check` endet mit dem Code 2, wenn etwas von Hand zu prüfen ist. Ein anderer Name kann auch eine Umbenennung bedeuten.

**3. Weitere Links erzeugen:** Den ersten Befehl muss ein Mensch in einem eigenen Terminal starten und mit „ja“ bestätigen.

```sh
npm run fim -- services
npm run fim -- link
npm run fim -- show sgb2_16b
npm run fim -- check
```

`services` lädt Leistungen, deren Rechtsgrundlage „Sozialgesetzbuch“, „SGB“ oder „Sozialgerichtsgesetz“ enthält, also nicht den ganzen Katalog. Es liest zuerst `robots.txt`, wartet zwischen den Seiten, folgt keinen Weiterleitungen und speichert nur Schlüssel, Name, Rechtsgrundlage und Status. Ändert sich der Katalog währenddessen, bricht es ab; frühere Daten bleiben dann erhalten.

Am 29.11.2026 hat ein Mensch die Befehle zum ersten Mal mit dem FIM-Portal ausgeführt. Das Ergebnis waren 1.062 Leistungen, 83 davon mit Links zu 73 Normen.

Alles liegt in `local/fim/`. Git beachtet diesen Ordner nicht. **Bitte nicht veröffentlichen.** Zum Löschen reicht es, den Ordner zu entfernen. `npm run fim` zeigt alle Befehle.

Wer schon eine Datei hat, speichert sie als `local/fim/services.json` in der Form `{ "retrievedAt": "JJJJ-MM-TT", "items": [ … ] }`. Die Einträge haben die JSON-Form der FIM-Portal-API: `leistungsschluessel`, `leistungsbezeichnung`, `rechtsgrundlagen` und, falls bekannt, `freigabe_status`. Dann weiter mit `link`. XZuFi- und XDatenfelder-Dateien werden noch nicht gelesen.

### Was der Vergleich gezeigt hat

Am 29.11.2026 mit Fassung 20260703 (15.074 Leistungen): Alle drei Schlüssel der Beispiele stehen in der Liste, aber nur ein Name ist gleich. „Grundsicherungsgeld Änderung“ heißt dort „Bürgergeld Änderung“, „Einstiegsgeld zur Eingliederung in Arbeit“ heißt „Einstiegsgeld“. Von den 83 lokalen Links stehen 82 Schlüssel in der Liste, 67 davon mit gleichem Namen. Bei 6 der 15 anderen beginnt der Name in der Liste mit „vorgesehen zum Löschen“. Ein Schlüssel fehlt. Warum die Angaben abweichen, ist noch nicht geprüft.

## Wie es weitergehen kann

1. Rechte mit der FITKO klären (E25). Danach können im Graphen auch andere Leistungen bei ihren Normen stehen. Bisher sind es nur die drei Beispiele.
2. Abweichungen zwischen Portal und amtlicher Liste klären. Außerdem XZuFi-Dateien lesen und die übrigen Statuscodes klären.
3. Für eine Leistung Formularfelder vorschlagen und von Fachleuten prüfen lassen.
4. Prozesse (XProzess) lesen und geänderte Fassungen des Katalogs melden.
