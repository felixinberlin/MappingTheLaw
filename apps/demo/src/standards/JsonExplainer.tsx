// SPDX-License-Identifier: Apache-2.0
import { jsonExample } from "./jsonExample.js";
import { downloadName, exampleReleaseVersion, releaseFiles, releasePath, releaseVersion } from "./releaseLinks.js";

export function JsonExplainer() {
  return (
    <>
      <p class="lead">Vier Standards bringen eine Verbindung aus dem Graphen in ein anderes Programm. Jeder hat eine eigene Aufgabe.</p>
      <h2>Der Weg einer Verbindung</h2>
      <p>Das Beispiel aus Release {exampleReleaseVersion}: „Mitwirkungspflichten“ ist der weitere Begriff zu „Angabe von Tatsachen“.</p>
      <ol>
        <li><strong><a href="#standards/s3">schema.org</a> beschreibt den Datensatz.</strong> <code>dataset.json</code> nennt
          Fassung, Lizenz und Download-Adresse des Graphen. Die Datei ist selbst JSON-LD.</li>
        <li><strong><a href="#standards/s13">OpenAPI</a> beschreibt den Abruf.</strong> <code>openapi.json</code> nennt
          die Adressen von <code>graph.json</code> und <code>dataset.json</code>.</li>
        <li><strong>JSON Schema prüft die Form.</strong> Die Schemas stehen in der OpenAPI-Datei. Damit erkennt ein
          Programm zum Beispiel einen unbekannten Fachstatus.</li>
        <li><strong><a href="#standards/s5">JSON-LD</a> überträgt den Graphen.</strong> Der Kontext in der Datei ordnet
          den Feldern eindeutige Kennungen zu. Richtung, Fundstelle und Fachstatus bleiben an der Verbindung.</li>
      </ol>
      <h2>Die Verbindung in graph.json</h2>
      <p>Auszug. <code>@context</code> steht einmal am Anfang der Datei.</p>
      <pre class="fim-commands" tabIndex={0} aria-label="Auszug aus graph.json"><code>{JSON.stringify(jsonExample, null, 2)}</code></pre>
      <p>Der Fachstatus ist offen. <code>model_cited</code> heißt: Ein Sprachmodell hat die Fundstelle genannt, eine
        Prüfung steht aus. Das Datum ist der Quellenstand und kein Datum einer Fachprüfung.</p>
      <h2>Grenzen</h2>
      <p>Eine gültige Datei hat die erwartete Form. Ob die Aussage fachlich stimmt, prüft keiner dieser Standards.</p>
      <ul>
        <li><a href={`./${releasePath}/`}>Datenseite für Release {releaseVersion}</a></li>
        <li><a href={`./${releaseFiles.contract}`} download={downloadName(releaseFiles.contract)}>OpenAPI-Beschreibung herunterladen</a></li>
      </ul>
    </>
  );
}
