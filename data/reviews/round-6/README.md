# Runde 6 · Modellprüfung zu 0.4.0

**Votum vom 12.12.2026** · Ich würde sechs der 141 Verbindungen vom Typ `related_to` schärfen, 106 als thematische Nachbarschaften behalten und mich bei 29 enthalten. Außerdem schlage ich 17 neue Verbindungen zwischen Begriffen und eine Normzuordnung vor. Die Vorschau unten enthält alle Entwürfe. Die [blinde Gegenprobe für 0.5.0](../release-0.5.0/README.md) bestätigte fünf Änderungen und 17 Ergänzungen.

| Merkmal | [0.4.0](../../releases/0.4.0/) | Vorschau mit allen 24 Vorschlägen |
| --- | ---: | ---: |
| Begriffe | 268 | 269 |
| Nur über Normen angebundene Begriffe | 2 | 1 |
| Normen | 279 | 279 |
| Verbindungen insgesamt | 713 | 731 |
| Davon `related_to` | 141 | 135 |
| Fachstimmen | 0 | 0 |

[Alle Stimmen mit Gründen](votes.json) · [Vorschläge mit Richtung, Geltung, Wortlaut und Grenzen](round-6.json) · [Prüfung und Export](review.mjs)

## Sechs Änderungen zur Gegenprobe

Die Fallnummern beziehen sich auf die Reihenfolge in `round-6.json`. `triggers` bedeutet „kann auslösen“. Die beiden Bescheidfälle betreffen denselben Mechanismus an zwei bereits mit `close_match` verbundenen Zielbegriffen.

| Fall | Vorgeschlagene Richtung | Prüfpunkt |
| --- | --- | --- |
| 01 | Aufforderung zur Mitwirkung → `triggers` → Vorlage von Beweisurkunden | [§ 60 Abs. 1 Satz 1 Nr. 3 SGB I](https://www.gesetze-im-internet.de/sgb_1/__60.html) trennt die Bezeichnung von der Vorlage auf Verlangen. Der Zielbegriff bündelt beides. Wenn die Einschränkung verloren geht, zuerst den Begriff teilen. |
| 02 und 03 | Minderungsbescheid wegen wiederholtem Meldeversäumnis → `triggers` → Minderung | [§ 32 Abs. 2](https://www.gesetze-im-internet.de/sgb_2/__32.html) verweist auf [§ 31b Abs. 1 SGB II](https://www.gesetze-im-internet.de/sgb_2/__31b.html). Das Wirksamwerden bestimmt den Beginn der verminderten Auszahlung. Bei 03 muss der Zielbegriff gemäß Definition die Rechtsfolge meinen. Die Bezeichnung nennt auch die Feststellung. |
| 04 | Eilrechtsschutz → `triggers` → aufschiebende Wirkung | Nur die gerichtliche Anordnung auf Antrag nach [§ 86b Abs. 1 Satz 1 Nr. 2 SGG](https://www.gesetze-im-internet.de/sgg/__86b.html) trägt diese Richtung. Der Antrag allein reicht nicht. |
| 05 | Aufenthaltserlaubnis nach § 24 AufenthG → `triggers` → Wohnsitzregelung | Die bisherigen Belege verweisen auf **§ 24 SGB II** zu Darlehen und Erstausstattung. [§ 12a Abs. 1 AufenthG](https://www.gesetze-im-internet.de/aufenthg_2004/__12a.html) nennt die erstmalige Erteilung, die Bindung an das Land und Ausnahmen. Beide alten Belege entfallen in der Vorschau. |
| 06 | Leistung zur Eingliederung Selbständiger → `requires` → Ermessen | [§ 16c Abs. 1 und 2 SGB II](https://www.gesetze-im-internet.de/sgb_2/__16c.html) eröffnet bei beiden Förderformen Ermessen. [§ 39 Abs. 1 SGB I](https://www.gesetze-im-internet.de/sgb_1/__39.html) verlangt dessen pflichtgemäße Ausübung. Das betrifft die Entscheidung des Trägers. |

**Priorität** hat Fall 05 wegen des falschen Gesetzes. Bei 01 und 03 würde ich vor einer Übernahme ausdrücklich die Begriffsgrenzen prüfen. Auch ein Treffer im Gesetz kann einen zu weit gefassten Zielbegriff verdecken.

## Was die neuen Verbindungen erklären

| Fälle | Thema | Aussage und Grenze |
| --- | --- | --- |
| 07–12 | Mitwirkung | Die [Grenzen der Mitwirkung](https://www.gesetze-im-internet.de/sgb_1/__65.html) greifen schon bei der Pflicht selbst. Untersuchungen und die Zustimmung zu Auskünften Dritter sind verschiedene Formen der Mitwirkung. Persönliches Erscheinen und Untersuchungen eröffnen je einen Weg zum [Aufwendungsersatz](https://www.gesetze-im-internet.de/sgb_1/__65a.html). Bei § 61 gilt die besondere Härtefallregel. |
| 13–15 | Wohnen | Ein Antrag kann zur Direktzahlung führen. Direktzahlung und Schuldenübernahme setzen im betrachteten [§ 22 Abs. 7 und 8 SGB II](https://www.gesetze-im-internet.de/sgb_2/__22.html) jeweils eine Leistung für Unterkunft und Heizung voraus. Sie setzen einander nicht voraus. |
| 16–19 | Pflichtverletzung und Termine | Fehlender Nachweis, Maßnahmeabbruch und die festgestellte Sperrzeit mit ihren jeweiligen Voraussetzungen ergänzen die Fallgruppen aus [§ 31 SGB II](https://www.gesetze-im-internet.de/sgb_2/__31.html). Bei Anhaltspunkten für eine relevante psychische Erkrankung kann nach einem ersten Versäumnis eine neue Aufforderung zum Untersuchungstermin folgen ([§ 32 Abs. 4](https://www.gesetze-im-internet.de/sgb_2/__32.html)). |
| 20–21 | Erstattung | Ein gemeinsamer Oberbegriff verbindet die Fälle nach Aufhebung und ohne Verwaltungsakt. Die schriftliche Festsetzung bleibt ein eigener Schritt nach [§ 50 Abs. 3 SGB X](https://www.gesetze-im-internet.de/sgb_10/__50.html). |
| 22–24 | Weiterbildung | Der neue Begriff bezeichnet die Teilnahme an einer nach § 81 geförderten abschlussorientierten Weiterbildung gemäß [§ 87a Abs. 1 SGB III](https://www.gesetze-im-internet.de/sgb_3/__87a.html). Die Prämie verlangt zusätzlich Prüfungserfolg. Für das monatliche Weiterbildungsgeld gibt es auch den Weg über § 82. Ein pauschales `requires Bildungsgutschein` scheitert an [§ 81 Abs. 4 Satz 4](https://www.gesetze-im-internet.de/sgb_3/__81.html). |

## Wo die bisherige Sprache an Grenzen stößt

Diese Entwürfe für die nächste Modellierungsdiskussion sind **außerhalb der 24 Vorschläge**. Sie ändern weder das Vokabular noch die Stimmenzählung.

- **`reduces` („kann mindern“), gerichtet.** Betriebsausgaben → Betriebseinnahmen bei der Berechnung nach [§ 3 Abs. 2 und 3 GrusiGV](https://www.gesetze-im-internet.de/algiiv_2008/__3.html), Unterkunftsguthaben → Unterkunftsaufwendungen nach [§ 22 Abs. 3 SGB II](https://www.gesetze-im-internet.de/sgb_2/__22.html). Der erste Fall braucht die Abzugsausschlüsse, der zweite den Folgemonat und die Ausnahmen für Haushaltsenergie und unberücksichtigte Aufwendungen. Ebenso die heutige `part_of`-Kante `c72d27b2…` zu Freibeträgen prüfen. [§ 11 Abs. 1 SGB II](https://www.gesetze-im-internet.de/sgb_2/__11.html) beschreibt einen Abzug. Vor Einführung Rechengröße und Ergebnis trennen, damit der Abzug nicht doppelt zählt.
- **`alternative_to` („ist eine Alternative zu“), symmetrisch und nur mit Bezug auf einen konkreten Tatbestand.** Schriftliche Belehrung und Kenntnis sind nach [§ 32 Abs. 1 Satz 1 SGB II](https://www.gesetze-im-internet.de/sgb_2/__32.html) Alternativen. Zwei einzelne `requires` würden beide verlangen. Ohne Bindung der Alternative an dieses Meldeversäumnis bleiben die bisherigen Nachbarschaften bestehen. Keine automatische Ableitung von Ansprüchen oder Sanktionen.

**Offene Befunde**

- Die Kante `Feststellungsbescheid → alter Minderungsbescheid` beginnt einen Tag nach Ende des Zielbegriffs. Auch der alte Bescheid und die Übergangsvorschrift haben keine gemeinsame Begriffsgeltung. [§ 65a Abs. 2 SGB II](https://www.gesetze-im-internet.de/sgb_2/__65a.html) stellt auf das Datum des Versäumnisses ab. Vor einer Umdatierung die alte Fassung prüfen. Dabei auch die zwei historischen `broader_than`-Kanten `1da8deab…` und `bb5f690a…` prüfen. Der Bescheid ist ein Verwaltungsakt, die Minderung seine Rechtsfolge.
- Die historischen und einzelfallabhängigen Verbindungen aus dem [Brennholz-Prüfstand](../brennholz/README.md) bleiben erhalten. Ebenso bleiben bei § 41a SGB II die Aufforderung zur Nachweisvorlage und der Anlass für die abschließende Entscheidung getrennt. [Absatz 3 Sätze 1 und 2](https://www.gesetze-im-internet.de/sgb_2/__41a.html) erfüllen unterschiedliche Funktionen.
- **Attestkosten** bleiben nur über eine Norm angebunden. Ein eigener Begriff für die Anforderung eines gesonderten Attests könnte über `triggers` zu `AUSSACHLICHES_ATTATT_KOSTEN` führen. Fundhinweis für die Rechteprüfung M8 ist die [BA-Weisung zu § 32, Rz. 32.16–17, PDF-Seite 10](https://www.arbeitsagentur.de/datei/fw-32-sgb-ii-ab-juli-2026_ba057692.pdf#page=10), Stand 01.07.2026, abgeglichen am 12.12.2026, SHA-256 `05ab226ded8ae9b543349bdea3420d791b7cc704c5e717a5743b825a6278fbca`. Kein Weisungstext im Prüfgraphen. Eine gewöhnliche AU-Bescheinigung wäre als Ausgangsbegriff zu weit.

## Nachvollziehen

GPT-6 (Codex) kannte frühere Prüfrunden. Das Votum ist offen abgegeben und hat einfaches Modellgewicht. Es betrifft ausschließlich die 141 `related_to` der Basisfassung. `approve` befürwortet die schwache Verbindung, `alternative` zählt als Gegenvorschlag und `abstain` erhöht nur `asked`. Die 29 Enthaltungen bleiben in der Vorschau unverändert. `evidenceIndexes` zählt ab null im Belegfeld der über die ID referenzierten Basisverbindung. Zusätzliche Fundstellen stehen direkt bei der Stimme oder ihrem über `base` zugeordneten Vorschlag.

Nach `npm run build:packages` im Repository mit dem [GII-Archiv vom 02.12.2026](../../releases/0.4.0/sources.json) ausführen.

```sh
gii=~/Jobcenter-research/gii/2026-12-02
review=data/reviews/round-6/review.mjs
node "$review" --gii "$gii"
node "$review" --gii "$gii" --assessments > /tmp/mtl-06-stimmen.json
node "$review" --gii "$gii" --graph > /tmp/mtl-06-vorschau.json
node "$review" --gii "$gii" --cases > /tmp/mtl-06-ab.json
```

Der erste Aufruf kontrolliert die Basis am Manifest, die Stimmabdeckung, die Endpunkte, die zeitliche Überschneidung und neue Zyklen in den fünf hierarchischen Typen. Der bekannte gemischte Zyklus bleibt erhalten. 53 Zitatprüfungen einschließlich wiederverwendeter Stellen vergleichen Gesetzesarchiv, Satzadresse und zusammenhängenden Wortlaut. Die Zeitangaben begrenzen den Prüfbereich. Der Textstand allein belegt keine lückenlose Fassungsgeschichte.

`--assessments` zählt die Stimmen auf den **ursprünglichen** IDs. `--graph` erzeugt die Datei für „Eigenen Graphen laden“ im Explorer. Alle 24 Entwürfe erhalten neue IDs ohne übertragene Stimmen. Hinweise nach dem schließenden Anführungszeichen sind Modellkommentare. Die Vorschau lässt sämtliche Fachstatus offen und den Belegstand ausstehend.

Für die blinde Gegenprobe nur den jeweiligen Ausschnitt aus `--cases` weitergeben. `null` bedeutet „keine Verbindung“. Jede Option enthält ihre eigene Richtung. Die [Prüfanleitung](../../../docs/agent-prompts.md#current-graph-review-prompt) verlangt A, B oder offen mit Fundstelle und Begründung. Erst anschließend anhand der Fallnummer in der Vorschlagsliste auflösen. Bei erstem Byte von SHA-256 des UTF-8-Schlüssels `key` unter 128 liegt der Vorschlag auf A. Keine automatische Übernahme.
