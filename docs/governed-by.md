# „Ist geregelt in“: wie ein Begriff zu seinem Gesetz kommt

> Stand 25.12.2026 · Zahlen und Beispiele aus [Release 0.8.0](../data/releases/0.8.0/), an dieser Art seit 0.6.0 unverändert · Gesetzestexte vom 02.12.2026, BEEG vom 22.12.2026 · **Noch hat keine Fachperson eine dieser Verbindungen geprüft.**

In einem Bescheid steht „vorläufige Entscheidung“, „Zusicherung“ oder „Erstattung“. Wer das Wort verstehen will, fragt bald: Wo steht das eigentlich? Die Beziehungsart `governed_by` gibt darauf eine Antwort. Sie führt von einem Begriff zu der Stelle im Gesetz, die ihn regelt.

```mermaid
flowchart LR
  B["Begriff<br/>Sonderregelung für Personen<br/>unter 25 Jahren"] -- "ist geregelt in" --> N["Norm<br/>§ 22 Abs. 5 SGB II"]
```

Von den 838 Verbindungen in Release 0.8.0 sind 366 von dieser Art. Sie sind die einzigen, die zu einer Norm führen. Alle anderen verbinden zwei Begriffe.

## Was die Verbindung sagt

„Ist geregelt in“ bedeutet: **Der Wortlaut dieser Norm regelt oder bestimmt den Begriff so, wie er im Graphen definiert ist.** Dass ein ähnliches Wort im Paragrafen vorkommt, genügt nicht.

Drei Beispiele zeigen, wie das aussehen kann:

| Begriff | Norm | Warum sie trägt |
| --- | --- | --- |
| Vorrangprüfung | § 39 Abs. 3 AufenthG | Das Gesetz nennt den Begriff selbst in einer Klammer. |
| Sonderregelung für Personen unter 25 Jahren | § 22 Abs. 5 SGB II | Der Absatz regelt genau diesen Fall, benutzt aber ein anderes Wort. |
| Aufhebungs- und Erstattungsverfahren | §§ 45, 48 und 50 SGB X | Drei Normen regeln je einen Teil. Deshalb gibt es drei Verbindungen. |

## Was sie nicht sagt

- **Keine Auslegung.** Die Verbindung zeigt, wo die Regel steht. Was sie im Einzelfall bedeutet, bleibt eine eigene Frage.
- **Keine Vollständigkeit.** Weitere Vorschriften, Rechtsprechung oder Weisungen können ebenfalls wichtig sein.
- **Keine Kettenschlüsse.** Setzt Begriff A den Begriff B voraus und ist B in einer Norm geregelt, dann folgt daraus nichts für A. Der Graph leitet keine Verbindungen ab.
- **Keine Fachprüfung.** Ein passendes Zitat und die Zustimmung mehrerer Modelle ersetzen kein Urteil einer Fachperson.

Auch mit einem **Beleg** ist die Verbindung nicht zu verwechseln. Ein Beleg nennt die Fundstelle, auf die sich eine einzelne Aussage stützt, auch eine Aussage zwischen zwei Begriffen. `governed_by` ist selbst eine Aussage und hat ihrerseits einen Beleg.

## Wie viele Verbindungen sind richtig?

So viele, wie der Gesetzestext trägt. Es gibt weder eine Mindest- noch eine Höchstzahl, auf keiner Seite.

**Jeder Vorschlag wird für sich geprüft.** Dass ein Begriff schon mehrere Normen hat oder eine Norm schon viele Begriffe regelt, spricht weder für noch gegen eine weitere Verbindung. Entscheidend sind drei Fragen:

1. Regelt die Norm den Begriff unmittelbar?
2. Passt der Zeitraum?
3. Sagt die Verbindung rechtlich etwas Eigenes, das die vorhandenen noch nicht sagen?

Nur wenn alle drei Antworten Ja lauten, gehört die Verbindung in den Graphen. Für die dritte Frage muss man die vorhandenen Normen des Begriffs kennen.

| Release 0.8.0 | keine | eine | mehrere | höchstens |
| --- | ---: | ---: | ---: | ---: |
| Normen je Begriff | 17 | 174 | 78 | 7 |
| Begriffe je Norm | 105 | 159 | 71 | 12 |

Die zwölf Begriffe an einer Norm gehören zu § 32 SGB II, der Meldeversäumnisse regelt. Dort hängen unter anderem das erste und das wiederholte Versäumnis, der wichtige Grund und die Belehrung über die Rechtsfolgen.

**Ein Begriff ohne Norm kann richtig sein.** „Aktenzeichen“ beschreibt, wie eine Behörde ihre Vorgänge ordnet. „Confirmatory Bias“ kommt aus der Psychologie. Für beide fand die Prüfung keine Vorschrift, die sie regelt. Eine erzwungene Verbindung würde hier mehr schaden als eine sichtbare Lücke. Für andere Begriffe fehlt nur der frühere Gesetzestext. [Die Gründe stehen in Runde 8](../data/reviews/round-8/README.md#17-nicht-vorgeschlagene-begriffe).

Auch eine Norm ohne Begriff ist kein Fehler. Sie kann als Beleg dienen oder neben einer genaueren Stelle stehen.

## Wie genau soll die Stelle sein?

Die Verbindung soll zu der Stelle führen, die den Begriff trägt: zum Satz, wenn ein Satz genügt, zum Absatz, wenn erst mehrere Sätze die Regel ergeben, und zum ganzen Paragrafen, wenn er insgesamt den Begriff regelt.

Hier hilft die dritte Frage: Trägt bereits eine genauere Stelle den Begriff, kommt die gröbere nur hinzu, wenn sie rechtlich etwas Eigenes beiträgt. Das prüft bisher kein Programm.

In zwei Prüfrunden haben Modelle solche Paare einzeln verglichen. „Begrenzung der Leistungsminderung auf 30 Prozent“ führte zum Beispiel zu § 31a Abs. 4 SGB II und zugleich zu dessen Satz 1. Satz 1 enthält genau diese Grenze. Die übrigen Sätze regeln anderes, etwa den Schutz der Zahlungen für die Unterkunft. Die gröbere Verbindung ist deshalb entfallen, ihr Zitat blieb erhalten. Zwölf Paare bei sieben Begriffen stehen noch nebeneinander. Bei zwei dieser Begriffe waren sich die Prüfer einig, dass gekürzt werden soll, aber nicht, auf welcher Seite: Führt ein Begriff besser zum ganzen Absatz oder zu den einzelnen Sätzen? Das ist noch nicht entschieden.

## Wann gilt die Verbindung?

Gesetze ändern sich, und Begriffe auch. Jede Verbindung trägt deshalb eine Angabe zur Geltung (`applicability`):

| Form | Bedeutung | Anzahl |
| --- | --- | ---: |
| `atemporal` | ohne zeitliche Angabe | 191 |
| `open_ended` | seit einem Tag | 118 |
| `bounded` | von einem Tag bis zu einem anderen | 10 |
| `unspecified` | nicht festgelegt | 47 |

Der Zeitraum muss zum Begriff **und** zum Wortlaut passen. Der „Rechtskreiswechsel“ etwa ist mit § 74 Abs. 5 SGB II nur vom 01.06. bis 31.08.2022 verbunden, weil der Absatz nur diesen Übergang regelt.

Vorsicht bei geänderten Gesetzen: Dieselbe Paragrafennummer kann zu verschiedenen Zeiten etwas anderes sagen. Seit dem 1. Juli 2026 haben Pflichtverletzungen andere Folgen. Für ältere Verstöße gilt das frühere Recht weiter (§ 65a Abs. 2 SGB II). Eine Verbindung zum heutigen § 31a Abs. 1 Satz 1 SGB II beginnt deshalb an diesem Tag, wenn der Begriff die neuen 30 Prozent beschreibt. Endet eine Verbindung zu früherem Recht, zeigt die Norm trotzdem den heutigen Wortlaut. Der Beleg zitiert dann nur Wörter, die in beiden Fassungen stehen. Nennen die Prüfer verschiedene Anfangstage, bleibt der Zeitraum „nicht festgelegt“, statt ein Datum zu behaupten.

## Wie eine neue Verbindung in den Graphen kommt

1. **Vorschlagen.** Ein Mensch oder ein Modell nennt Begriff, Norm, Zeitraum und Fundstelle.
2. **Zitat abgleichen.** Ein Programm prüft, ob das Zitat wörtlich an der genannten Stelle steht. Mindestens vier aufeinanderfolgende Wörter, ohne Auslassung.
3. **Gegenprüfen.** Andere Modelle beurteilen den Fall und belegen ihre Wahl aus dem Gesetzestext. Dafür gibt es zwei Wege, siehe unten.
4. **Nach fester Regel zählen.** Was nicht genug Zustimmung findet, bleibt draußen und wird trotzdem dokumentiert.
5. **Offen halten.** Jede übernommene Verbindung bleibt fachlich offen, bis Fachleute sie prüfen.

### Blind oder informiert?

| | Blind (Runden 7 und 8) | Informiert (Runden 9 und 10) |
| --- | --- | --- |
| Was die Prüfer sehen | A oder B, ohne zu wissen, was der Vorschlag ist | Vorschlag, Begründung, Graph, alle Gesetzestexte und frühere Entscheidungen |
| Stärke | wenig Einfluss durch den Vorschlag | mehr Sachkenntnis, bessere Gegenvorschläge |
| Schwäche | Zusammenhänge fehlen | Anlehnung an frühere Urteile möglich |
| Immer gleich | wörtliches Zitat, mindestens zwei Anbieter | wörtliches Zitat, mindestens zwei Anbieter |

Seit Runde 8 steht die Zählregel nachweislich vor der ersten Stimme fest. In [Runde 8](../data/reviews/round-8/README.md) bekamen die Modelle 53 Vorschläge und dazu vier absichtlich unpassende Kontrollfälle. 48 Vorschläge wurden übernommen, kein Modell nahm einen Kontrollfall an. In [Runde 10](../data/reviews/round-10/README.md) kamen von 77 vorgeschlagenen Verbindungen 51 durch.

Wer einen Vorschlag verbessern will, stimmt ihm damit nicht zu. Bei 19 Definitionen wollten beide Prüfer den Text ändern, jeder anders. Keine davon wurde übernommen.

### Ein knappes Beispiel

Die Sonderregelung für Personen unter 25 Jahren stand zweimal zur Wahl:

- **§ 22 Abs. 4 SGB II** regelt die Zusicherung vor einem Umzug allgemein. Das war der Kontrollfall. Alle drei Modelle lehnten ihn ab.
- **§ 22 Abs. 5 SGB II** regelt den Umzug vor dem 25. Geburtstag. Alle drei stimmten zu.

Beide Absätze stehen direkt untereinander und sprechen von einer Zusicherung. Nur einer trägt den Begriff.

Abgelehnt wurde auch „selbstständige Tätigkeit“ → § 3 Abs. 1 Satz 2 GrusiGV. Der Satz bestimmt, was Betriebseinnahmen sind. Was eine selbstständige Tätigkeit ist, sagt er nicht.

## In den Daten

Eine Verbindung in [`relations.json`](../data/releases/0.8.0/relations.json), hier gekürzt:

```json
{
  "s": "concept:CONCEPT_U25_SONDERREGELUNG",
  "p": "governed_by",
  "o": "norm:sgb2_22_5",
  "applicability": { "mode": "open_ended", "from": "2021-01-01" },
  "evidence": [{ "kind": "authored", "fundstelle": "§ 22 Abs. 5 SGB II", "quellenstand": "2026-12-02" }],
  "evidenceStatus": "ausstehend"
}
```

Dieser Befehl zeigt im Hauptordner des Repositorys alle Normen eines Begriffs:

```sh
node --input-type=module - <<'NODE'
import { readFileSync } from 'node:fs';
const read = (name) => JSON.parse(readFileSync(`data/releases/0.8.0/${name}.json`, 'utf8'));
const norms = new Map(read('norms').map((n) => [`norm:${n.key}`, n.fundstelle]));
for (const r of read('relations')) {
  if (r.p === 'governed_by' && r.s === 'concept:AUFHEBUNG_UND_ERSTATTUNG') console.log(norms.get(r.o));
}
NODE
```

### Was Programme prüfen und was nicht

| Regel | Geprüft durch |
| --- | --- |
| Begriff und Norm sind im Release vorhanden | `npm run validate` |
| Dieselbe Verbindung kommt nur einmal vor | `npm run validate` |
| `governed_by` führt zu einer Norm, jede andere Art zu einem Begriff | [SHACL-Regeln](integrations/shacl.md) für die RDF-Dateien; das JSON-Schema allein prüft das nicht |
| Die Fundstelle gibt es im Gesetz | `scripts/statute-check.mjs` |
| Das Zitat steht wörtlich an der Stelle | Bau des Releases, bei den Vorschlägen der Prüfrunden |
| Gröbere Stelle neben einer genaueren | noch kein Programm |
| **Die Norm regelt den Begriff wirklich** | **kein Programm**; Gegenprüfung durch Modelle, danach Fachleute |

Die Kennung einer Verbindung wird aus Begriff, Beziehungsart und Norm berechnet. Dasselbe Paar kann also nur einmal vorkommen und hat genau einen Zeitraum. Zwei getrennte Zeiträume für dasselbe Paar lassen sich heute nicht abbilden.

## Wozu das nützt

- **Nachlesen.** Vom Wort im Bescheid führt ein Schritt zur Stelle im Gesetz.
- **Änderungen verfolgen.** Ändert sich eine Norm, lässt sich ermitteln, welche Begriffe neu gelesen werden sollten. Der Kern gibt diesen Prüfbedarf von der Norm an den Begriff weiter. Er ändert dabei keine Aussage.
- **Lücken sehen.** 252 von 269 Begriffen haben eine Norm. In 0.1.0 waren es 165 von 262. Für die übrigen 17 ist festgehalten, warum bisher keine passt.

## Offene Punkte

- **Fachprüfung:** Alle 366 Verbindungen sind fachlich offen. Bei 18 waren sich schon die Modelle nicht einig.
- **Belege:** 360 Verbindungen tragen ein wörtliches Zitat. Fünf haben noch keinen Beleg, eine nur einen vorläufigen Hinweis.
- **Zeiträume:** Bei 47 Verbindungen ist die Geltung nicht festgelegt.
- **Definitionen:** Bei 59 Begriffen haben die Prüfer einen genaueren Wortlaut vorgeschlagen. 18 davon waren so irreführend, dass sie vor der Veröffentlichung [berichtigt](../data/reviews/release-0.6.0/README.md#korrekturen-vor-der-veröffentlichung) wurden. Abgestimmt ist noch über keinen. Ändert sich eine Definition, müssen ihre Normen neu gelesen werden.
- **Früheres Recht:** Begriffe wie die Eingliederungsvereinbarung brauchen Gesetzestexte, die noch nicht im Archiv liegen.

Du findest eine unpassende oder fehlende Zuordnung? [So wird daraus ein prüfbarer Vorschlag](graph-weiterentwickeln.md).

**Weiterlesen:** [Datenmodell](data-model.md) · [Wie Modelle bewerten](model-method.md) · [Leitfaden für Fachleute](reviewer-guide.md) · [Entscheidungen zu 0.6.0](../data/reviews/release-0.6.0/README.md)
