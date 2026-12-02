// SPDX-License-Identifier: Apache-2.0
import { useState } from "preact/hooks";
import manifest from "../../../../queries/expected-0.1.0.json";
import statusSummaryRq from "../../../../queries/status-summary.rq?raw";
import unreviewedByNormRq from "../../../../queries/unreviewed-by-norm.rq?raw";
import conceptChainsToNormRq from "../../../../queries/concept-chains-to-norm.rq?raw";
import modelDisagreementOpenRq from "../../../../queries/model-disagreement-open.rq?raw";
import mitwirkungWorklistRq from "../../../../queries/mitwirkung-worklist.rq?raw";
import { exampleReleasePath as releasePath, exampleReleaseVersion as releaseVersion } from "./releaseLinks.js";

const queryTexts: Readonly<Record<string, string>> = {
  "status-summary.rq": statusSummaryRq,
  "unreviewed-by-norm.rq": unreviewedByNormRq,
  "concept-chains-to-norm.rq": conceptChainsToNormRq,
  "model-disagreement-open.rq": modelDisagreementOpenRq,
  "mitwirkung-worklist.rq": mitwirkungWorklistRq,
};

export function SparqlExamples() {
  const [selected, setSelected] = useState(0);
  const item = manifest.queries[selected]!;
  const text = queryTexts[item.file] ?? "";
  return (
    <section aria-labelledby="sparql-examples-heading">
      <h2 id="sparql-examples-heading">Geprüfte SPARQL-Abfragen zu Release {releaseVersion}</h2>
      <p>
        Fünf gespeicherte Abfragen laufen lokal mit RDFLib 7.6.0 identisch über Turtle und JSON-LD. Jede Abfrage
        liest beschriebene Aussagen (<code>rdf:Statement</code>) statt einfacher Tripel und gibt den{" "}
        <code>Fachstatus</code> mit aus. Einen öffentlichen Abfragedienst gibt es nicht.
      </p>
      <div class="fim-choices" role="group" aria-label="SPARQL-Abfragen auswählen">
        {manifest.queries.map((entry, index) => (
          <button
            type="button"
            class="control"
            key={entry.id}
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
          >
            {entry.title}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p><strong>{item.title}</strong> (<code>queries/{item.file}</code>)</p>
        <p>{item.description}</p>
        <p>{item.summary}</p>
        <p>Erwartete Treffer auf Release {releaseVersion}: <strong>{item.expectedCount}</strong></p>
        <pre class="fim-commands" tabIndex={0} aria-label={`SPARQL-Abfrage ${item.file}`}><code>{text.trim()}</code></pre>
      </div>
      <p>
        <a href={`./${releasePath}/`}>Zur Datenseite für Release {releaseVersion}</a> (Turtle und JSON-LD zum lokalen Ausführen)
      </p>
    </section>
  );
}
