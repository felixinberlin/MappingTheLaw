// SPDX-License-Identifier: Apache-2.0
import { rdfExample } from "./rdfExcerpt.js";

export function RdfExample() {
  return (
    <>
      <p>So beginnt der Eintrag für „Mitwirkungspflichten“ und „Angabe von Tatsachen“ in Turtle:</p>
      <pre class="fim-commands" tabIndex={0} aria-label="Auszug aus graph.ttl"><code>{rdfExample}</code></pre>
      <p>Der Eintrag aus Release 0.1.0 beschreibt die Verbindung und nennt ihren offenen Fachstatus. Die Verbindung steht nicht
        zusätzlich als direkte Aussage in der Datei, denn Programme würden sie sonst als Tatsache lesen. Dieselbe
        Verbindung steht auch im <a href="#standards/json">JSON-Beispiel</a>.</p>
      <p>RDF zeigt nicht, ob eine Verbindung fachlich stimmt. Die Adressen unter <code>mappingthelaw.org</code> sind
        vorläufige Kennungen und lassen sich noch nicht aufrufen.</p>
    </>
  );
}
