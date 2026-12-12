# Release 0.4.0: schärfere Verbindungen, eine Modellstimme mehr, geprüfte Ergänzungen

[Release 0.4.0](../../releases/0.4.0/) baut auf 0.3.0 auf. 0.3.0 bleibt byte-gleich erhalten. Drei Dinge sind neu:

1. **Eine weitere Modellstimme.** Das experimentelle graph-studio (Commit `b1f360f`, 12.12.2026) hat alle 666 Verbindungen von 0.3.0 bewertet. Die Stimme zählt wie jede andere Modellstimme, ohne Sondergewicht.
2. **Weniger „hängt zusammen mit“.** Alle 221 Verbindungen dieser Art wurden einzeln durchgesehen: schärfen, streichen oder behalten.
3. **Neue Verbindungen.** Das graph-studio hat 68 Verbindungen vorgeschlagen. Sie wurden vorgeprüft und blind gegengeprüft.

Fachleute haben keine Verbindung geprüft. Alle Verbindungen haben den Fachstatus „offen“ und den Belegstand „ausstehend“.

| Merkmal | 0.3.0 | 0.4.0 |
| --- | ---: | ---: |
| Begriffe | 268 | 268 |
| Normen | 244 | 279 |
| Verbindungen | 666 | 713 |
| davon „hängt zusammen mit“ (`related_to`) | 221 | 141 |
| „ist Ausnahme zu“ / „ist Oberbegriff zu“ / „ist Teil von“ | 12 / 47 / 20 | 33 / 65 / 29 |
| „setzt voraus“ / „kann auslösen“ / „kann belegen“ | 61 / 31 / 3 | 85 / 55 / 18 |
| „entspricht weitgehend“ / „ist gleichbedeutend mit“ | 8 / 1 | 7 / 2 |
| „ist geregelt in“ (Norm) | 258 | 274 |
| Normen mit ELI-Marker | 137 | 150 |

## Die Stimme des graph-studio

[`studio-vote.json`](studio-vote.json) übernimmt je Verbindung nur Kennung, Aktion, vorgeschlagene Verbindung, Norm und Zeitraum. Begründungstexte des Studios sind nicht übernommen, denn seine Daten stehen unter CC BY-SA, die von Mapping the Law unter CC BY.

| Aktion des Studios | Anzahl | gezählt als |
| --- | ---: | --- |
| approve | 516 | gefragt, beantwortet, Zustimmung |
| alternative, change_norm, restrict_scope | 29 + 35 + 4 | gefragt, beantwortet, Gegenvorschlag |
| remove_redundant | 4 | gefragt, beantwortet, Ablehnung |
| abstain | 78 | nur gefragt |

- **20 Verbindungen** hatten bisher keine Modellbewertung; sie haben jetzt einen Eintrag mit dieser einen Stimme.
- **Übereinstimmung** (`agreement`) ist für alle bewerteten Verbindungen neu berechnet: „disputed“, sobald eine Ablehnung oder ein Gegenvorschlag vorliegt, sonst „agreed“.
- **`score` und `band`** bleiben unverändert. Sie stammen aus dem Gewichtungsprofil von 0.1.0 und lassen sich aus den Zählern allein nicht neu berechnen.
- **Nicht blind, nicht unabhängig.** 642 der 666 Stimmen folgen der Prüfrunde von 0.2.0 (`review.json`). Das Studio kannte also das Ergebnis, ähnlich wie neon-agent ([Modellmethode](../../../docs/model-method.md#bekannte-schwächen)).
- **Gegenvorschläge sind Vorschläge.** Die 68 Gegenvorschläge des Studios gingen wie jeder andere Vorschlag in die Prüfrunde. Drei wurden vorab nicht weitergegeben (`round-4.json`, Feld `declined`): Für das Ermessen ist § 35 SGB X (Begründung) die passende Norm. Beim Vermögen nennt die Definition den Freibetrag nach § 12 Abs. 2 SGB II. Beim Minderungsbescheid wegen Meldeversäumnis behebt der vorgeschlagene Zeitraum den Bruch zum 1. Juli 2026 nicht.

## Die vierte Prüfrunde

**Vorschläge** ([`round-4.json`](round-4.json), Feld `proposals`): 154 Stück.

- 60 schärfere Typen und 3 Streichungen für `related_to` aus der Durchsicht aller 221 Verbindungen durch Claude Opus 5.5.
- Die Gegenvorschläge des graph-studio.
- 49 der 68 neuen Verbindungen. Die übrigen 19 wurden vorab abgelehnt ([`new-relations.json`](new-relations.json), mit Grund). Beispiele für Ablehnungen: Vermögen „ist Ausnahme zu“ Hilfebedürftigkeit (Vermögen schließt sie aus), Werbungskosten „ist Ausnahme zu“ Einkommen (sie mindern es), Eilverfahren „setzt voraus“ Unterkunftskosten. Ebenso abgelehnt wurde die Ablösung des Schlichtungsverfahrens nach § 15a SGB II: Der gespeicherte Gesetzestext enthält die Änderungsvorschrift nicht.

**Blinde Gegenprobe.** Vier Subagenten (Claude Opus 5.5) bekamen je etwa 39 Fälle. Jeder Fall enthält:

- die Begriffe mit Geltung und Definition;
- den Gesetzeswortlaut aus den Belegen und den Normen der Begriffe;
- zwei Fassungen, A und B.

Welche Fassung der Vorschlag ist, entscheidet der SHA-256 des Schlüssels. Die Prüfer sahen keine Begründung und wussten nicht, wer was vorgeschlagen hatte. Sie antworteten jeweils mit A, B oder offen, dazu Fundstelle, wörtliches Fragment und einem Satz Begründung. Ergebnis: 116-mal der Vorschlag, 24-mal die bisherige Fassung, 14-mal offen.

**Übernahme.** Der [Builder](build.mjs) übernimmt eine Änderung nur, wenn alle Bedingungen erfüllt sind:

- Die Gegenprobe hat den Vorschlag gewählt.
- Bei allem, was etwas Neues aussagt (anderer Typ, andere Norm, neue Verbindung): Das Fragment der Gegenprobe steht an der genannten Stelle im Gesetzestext vom 2. Dezember 2026 (`checkQuote`). Ist der Vorschlag ein geschärftes `related_to`, gilt das auch für sein eigenes Fragment. Beide Zitate werden Belege der Art `authored`.
- Der Zeitraum überschneidet sich mit der Geltung beider Begriffe.
- Die Änderung schließt keinen Zyklus aus „ist Oberbegriff zu“, „ist Teil von“, „setzt voraus“, „ersetzt“ und „ist Ausnahme zu“.
- Gibt es dieselbe Verbindung schon, nimmt sie die Belege auf, und die alte Fassung entfällt.

Danach entfällt jedes `related_to`, wenn zwischen denselben Begriffen eine schärfere Verbindung besteht.

| Ergebnis | übernommen | nicht übernommen |
| --- | ---: | ---: |
| anderer Typ oder andere Richtung | 41 | 26 |
| genauere Norm | 31 | 2 |
| neue Verbindung | 42 | 7 (+ 19 vorab abgelehnt) |
| Streichung | 0 | 4 |
| Zeitraum | 0 | 1 |
| `related_to` neben schärferer Verbindung | 2 | – |

Fünf übernommene Änderungen fielen auf eine bestehende Verbindung und haben nur deren Belege ergänzt. 35 Normen sind neu, jede mit Wortlaut, Link und Überschrift aus gesetze-im-internet.de. Für 13 davon nennt `eli-markers.json` die Stelle in der amtlichen RIS-Datei.

**Drei Beispiele:**

- Grenzen der Mitwirkung und Zumutbarkeit „ist Ausnahme zu“ Versagung wegen fehlender Mitwirkung (§ 65 Abs. 1 Satz 1 SGB I), statt „hängt zusammen mit“.
- Karenzzeit für Unterkunftskosten „ist Ausnahme zu“ Kostensenkungsverfahren (§ 22 Abs. 1 Satz 9 und 10 SGB II).
- Antrag auf abschließende Entscheidung „kann auslösen“ Abschließende Entscheidung (§ 41a Abs. 3 Satz 1 SGB II).

## Die fünfte Prüfrunde

Auf Grundlage von Stand 0.4.0 nach Runde 4 dokumentiert [`round-5.json`](round-5.json) eine gezielte Nachschärfung mit 69 Vorschlägen und eigener blinder Gegenprobe (zwei Subagenten mit A/B-Reihenfolge aus `SHA-256`, Ergebnis: 56-mal Vorschlag, 7-mal bisherige Fassung, 6-mal offen):

- **Strukturkonsistenz:** Das widersprüchliche `close_match` neben `exact_match` zwischen den beiden Begriffen zur BA-Zustimmung ist gestrichen. Die Formular-Beziehungen an den Anlagen EK und EKS nutzen nun einheitlich `evidence_for` (inklusive der Betriebsausgaben in Anlage EKS); bei der Erstattungsfestsetzung (§ 50 Abs. 3 Satz 2 SGB X) und der 30-%-Obergrenze (§ 31a Abs. 4 SGB II) sind die in Runde 4 mangels Normtext abgelehnten `part_of`-Kanten mit Gesetzesfragment übernommen.
- **Weitere geschärfte `related_to`:** 37 zusätzliche `related_to`-Verbindungen wurden in `triggers`, `requires`, `exception_to`, `part_of`, `broader_than` oder `evidence_for` geschärft (u. a. bei § 41a SGB II, § 5 Abs. 3 SGB II, §§ 45/48/50 SGB X, § 7b SGB II, § 22 SGB II und dem Verwaltungsverfahren). Die bewusst offenen `related_to`-Verbindungen des Brennholz-Prüfstands blieben unverändert.
- **Zuvor isolierte Begriffe:** Zehn der zwölf bisher nur über `governed_by` angebundenen Begriffe tragen nun eine begrifflich-rechtliche Verbindung (etwa `AGH_001`, `BUT_001`, `CONCEPT_SGB1_VORSCHUSS`, `KDU_SCHLUESSSIGES_KONZEPT`, `VERMITTLUNGSBUDGET`); außerdem verbindet `close_match` nun die beiden Begriffe zur Versagung wegen fehlender Mitwirkung.

| Ergebnis (Runde 5) | übernommen | nicht übernommen |
| --- | ---: | ---: |
| anderer Typ oder andere Richtung | 42 | 11 |
| neue Verbindung | 13 | 2 |
| Streichung (`close_match` neben `exact_match`) | 1 | 0 |

## Was offen bleibt

- **141 `related_to`.** Der Großteil der verbliebenen Verbindungen bildet thematische Nachbarschaften ab, bei denen eine schärfere Kante nach den Gegenproben zu eng wäre (z. B. bewusste Offenheit im Brennholz-Prüfstand, Erstattungspflicht vs. Festsetzungsbescheid, Karenzzeit bei Unterkunftskosten). `review.json` nennt für jede geprüfte Verbindung den Grund.
- **Zwei noch isolierte Begriffe.** Für `CONCEPT_WEITERBILDUNGSPRAEMIE` (Ausnahme nach § 81 Abs. 4 Satz 4 SGB III ohne Bildungsgutschein) und `AUSSACHLICHES_ATTATT_KOSTEN` (Attestkostennorm nicht im vorgelegten Ausschnitt) blieben die Ergänzungsvorschläge in Runde 5 offen.
- **Streichungen in Runde 4.** Drei in Runde 4 vorgeschlagene Streichungen kamen nicht durch die Gegenprobe.
- **Zeitraum Sozialgeld – Arbeitslosengeld II** (bis 31.12.2022): Die Gegenprobe blieb offen, weil beide Begriffe offen gelten. Erst muss die Geltung des Begriffs Arbeitslosengeld II geklärt werden.
- **Bekannter Zyklus aus 0.3.0:** Verwaltungsakt „ist Oberbegriff zu“ Widerspruchsbescheid, der „setzt voraus“ Widerspruch, der wiederum „setzt voraus“ Verwaltungsakt. Der Builder lässt ihn bestehen, lässt aber keinen neuen zu.
- **Fast gleiche Begriffe.** Zur Versagung wegen fehlender Mitwirkung gibt es drei sehr ähnliche Begriffe. Sie sind über `broader_than` und `close_match` verknüpft und sollen in einem späteren Release zusammengeführt werden.
- **Übergang zum 1. Juli 2026** bei Minderungsbescheiden wegen Meldeversäumnis (§ 65a SGB II): Zeitraum der Verbindung und Geltung des Begriffs passen nicht zusammen. Das bleibt für die Fachprüfung offen.

## Lokal nachbauen und prüfen

```sh
npm run build:packages
node data/reviews/release-0.4.0/build.mjs --gii ~/Jobcenter-research/gii/2026-12-02 \
  --xml-dir <Ordner mit RIS-Dateien> [--xml-dir <weiterer Ordner>]
node scripts/statute-check.mjs --gii ~/Jobcenter-research/gii/2026-12-02 --release data/releases/0.4.0
npm run validate
```

`--gii` ist der Ordner mit den Gesetzen von gesetze-im-internet.de vom 2. Dezember 2026 ([Prüfrunde 0.2.0](../release-0.2.0/README.md)). Die RIS-Dateien sind dieselben vier wie für 0.3.0 ([Quellen](../release-0.3.0/README.md#quellen)); sie dürfen auf mehrere Ordner verteilt sein.

Der Builder prüft zuerst 0.3.0 gegen das Manifest. Bei gleichen Eingaben ergibt er dieselben Bytes. Die Prüfung des Gesetzestexts findet alle 730 Fundstellen.

## Grenzen

- Vorschläge und Gegenprobe stammen von Sprachmodellen. Auch die Gegenprüfer sind Claude-Modelle, also nicht unabhängig von der Durchsicht. Unabhängig ist nur, dass sie nicht wussten, welche Fassung vorgeschlagen war.
- Ein gefundenes Fragment zeigt, dass der Wortlaut an der Stelle steht. Es zeigt nicht, dass die Verbindung fachlich stimmt.
- Hinweise in `round-4.json` und `review.json` sind eigene Formulierungen des Projekts. Sie sind keine Rechtsberatung und keine Fachprüfung.
