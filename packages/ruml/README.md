# RUML-Gesetzespfade

Der Explorer zeigt den Aufbau des SGB II aus der RUML-Datei
`sgb-2_2026-07-01.ruml.json` (Fassung 01.07.2026). Zum Ausprobieren im
Explorer § 22 SGB II auswählen und „RUML-Pfade einblenden“ aktivieren.
Die gestrichelte Linie endet am ausgewählten Graphknoten. Die Pfadschritte
öffnen die passende Stelle im lokal mitgelieferten Gesetzestext dieser Fassung. Der Detailbereich enthält denselben Pfad
für die Tastatur.

`indexStatute` folgt den Kindverweisen ab Knoten 1 und löst die
`represents`-Verweise im eingebetteten Gesetz über GUIDs auf. Der Index
enthält die Gliederungsüberschriften, Elementadressen, amtliche XML-Quelle
und Fassung. Beim Import wird zusätzlich die SHA-256-Prüfsumme der
unveränderten Eingabedatei gespeichert.

Die XML-Quelle ist die Angabe aus der RUML-Datei. Für die Fassung
01.07.2026 liefert die RIS-API unter dieser Adresse seit spätestens
11.12.2026 `404` ([ELI-Abfrage](../../docs/integrations/eli-legaldocml.md#eli-marker)).
Die Pfade bleiben nutzbar; ELI-Marker stützen sich nicht auf sie.

```sh
npm run build -w @mappingthelaw/ruml
node scripts/import-ruml.mjs /pfad/sgb-2_2026-07-01.ruml.json > packages/ruml/data/sgb2-ruml.json
node scripts/import-ruml.mjs /pfad/sgb-2_2026-07-01.ruml.json --html > packages/ruml/data/sgb2-2026-07-01.html
```

`pathsForProvision` verbindet den amtlichen GiI-Link einer Graphnorm mit
dem Paragrafen im ausgewählten Buch. Auch bei einer engeren Fundstelle
zeigt die Linie den umschließenden Paragrafen. Fassungsdatum und Prüfdatum
des Graphen sind separat sichtbar. Der Pfad beschreibt die Gesetzesgliederung.

## In einer anderen Anwendung

Nach dem Paketbuild kann eine Anwendung `packages/ruml` als lokale
npm-Abhängigkeit einbinden. Der Einstiegspunkt exportiert die Funktionen
ohne Gesetzesdaten. Index und Lesefassung werden separat importiert.

```ts
import { pathsForProvision } from "@mappingthelaw/ruml";
import index from "@mappingthelaw/ruml/sgb2-ruml.json" with { type: "json" };

const paths = pathsForProvision(index, "sgb_2", "https://www.gesetze-im-internet.de/sgb_2/__22.html");
console.log(paths.map(path => path.map(id => index.steps[id as keyof typeof index.steps].label)));
```

Der Export `@mappingthelaw/ruml/sgb2-2026-07-01.html` enthält den
offline lesbaren Text dieser Fassung. In Vite liefert ein Import mit
`?url` die Adresse der mitgebauten Datei. Für einen Pfadschritt hängt der
Explorer dessen URL-kodierte Elementkennung als Fragment an.

## Entscheidungen auswerten

`evaluate` wertet einen RUML-Regelbaum (`rulemap`) dreiwertig aus: wahr,
falsch oder unbestimmt (`'true'`, `'false'`, `'unknown'`; starke Kleene-Logik). Blätter erhalten ihren Wert aus
den Angaben; fehlt eine Angabe, bleibt das Blatt unbestimmt. Ausgewertet werden
`AND`, `OR`, `NOT_AND` und `NOT_OR`. `XOR`, `DELEGATED` und andere Operatoren
ergeben unbestimmt.

`openLeaves` nennt die unbestimmten Blätter, deren Antwort das Ergebnis noch
ändern kann. Blätter unter einem schon entschiedenen Knoten fallen weg.
`nextQuestions` ordnet sie: Gewicht 2, wenn eine Antwort die Wurzel entscheidet,
1, wenn sie den Knoten direkt darüber entscheidet. So fragt eine Anwendung nur,
was noch zählt, und das Wichtigste zuerst.

```ts
import { nextQuestions } from "@mappingthelaw/ruml";

const map = { nodes: {
  "1": { operator: "AND", children: ["2", "3"] },
  "2": { label: "Zuständigkeit" },
  "3": { label: "Betrag" },
} };
console.log(nextQuestions(map, {}));               // Zuständigkeit und Betrag, je Gewicht 2
console.log(nextQuestions(map, { "2": "false" })); // []: das Ergebnis steht fest
```
