// SPDX-License-Identifier: Apache-2.0
import { useState } from "preact/hooks";
import { findPancakes } from "./pancakes.js";
import { downloadName, releaseFiles } from "./releaseLinks.js";

const suggestions = ["Pfannkuchen", "Krapfen", "Eierkuchen", "Pfankuchen"];

export function PancakeDispute() {
  const [query, setQuery] = useState("Pfannkuchen");
  const matches = findPancakes(query);
  return (
    <section aria-labelledby="pancake-heading">
      <h2 id="pancake-heading">SKOS ausprobieren: der große Pfannkuchen-Streit</h2>
      <p>In Berlin ist ein Pfannkuchen rund und gefüllt. In vielen anderen Gegenden ist er flach. Was findet die Suche?
        Das Beispiel ist erfunden.</p>
      <p>
        <label for="pancake-query">Wort suchen</label>{" "}
        <input id="pancake-query" class="control" type="search" value={query} autocomplete="off" onInput={event => setQuery(event.currentTarget.value)} />
      </p>
      <div class="fim-choices" role="group" aria-label="Vorschläge">
        {suggestions.map(word => (
          <button type="button" class="control" key={word} aria-pressed={word === query} onClick={() => setQuery(word)}>{word}</button>
        ))}
      </div>
      <div aria-live="polite">
        <p><strong>{matches.length === 0 ? "Kein Treffer" : matches.length === 1 ? "1 Treffer" : `${matches.length} Treffer`}</strong></p>
        <ul>
          {matches.map(match => <li key={match.notation}>{match.notation}: {match.definition} Gefunden über: {match.how}.</li>)}
        </ul>
      </div>
      <p><strong>Dasselbe Wort kann Verschiedenes bezeichnen.</strong> Der Export warnt deshalb vor der gemeinsamen
        Bezeichnung und lässt beide Einträge getrennt. Ob zwei Einträge dasselbe bedeuten, entscheiden Menschen.</p>
      <p>SKOS unterscheidet bevorzugte, andere und verborgene Bezeichnungen. Verborgene helfen bei der Suche, zum Beispiel
        bei Tippfehlern. Sie stehen trotzdem in der Datei und sind deshalb nicht geheim.</p>
      <p><a href={`./${releaseFiles.pancakes}`} download={downloadName(releaseFiles.pancakes)}>Pfannkuchen-Beispiel als Turtle herunterladen</a></p>
    </section>
  );
}
