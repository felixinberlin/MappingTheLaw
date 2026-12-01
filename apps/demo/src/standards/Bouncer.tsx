// SPDX-License-Identifier: Apache-2.0
import { useState } from "preact/hooks";
import { bouncerCases } from "./bouncerCases.js";
import { downloadName, releaseFiles, releasePath, releaseVersion } from "./releaseLinks.js";

const shapeFiles = [
  { path: releaseFiles.releaseShapes, label: "Regeln für den Release" },
  { path: releaseFiles.voteShapes, label: "Regeln für Stimmen" },
];

export function Bouncer() {
  const [selected, setSelected] = useState(0);
  const item = bouncerCases[selected]!;
  return (
    <section aria-labelledby="bouncer-heading">
      <h2 id="bouncer-heading">SHACL ausprobieren: der Türsteher für Daten</h2>
      <p>Ein Türsteher prüft, ob jemand einen Ausweis dabeihat. Ob die Geschichte dazu stimmt, weiß er nicht. So
        arbeitet auch SHACL. Wer kommt rein? Die „Pfannkuchenverordnung“ ist erfunden, und die Ergebnisse stammen
        aus einer Prüfung mit pySHACL.</p>
      <div class="fim-choices" role="group" aria-label="Dateien an der Tür">
        {bouncerCases.map((entry, index) => (
          <button type="button" class="control" key={entry.label} aria-pressed={index === selected} onClick={() => setSelected(index)}>{entry.label}</button>
        ))}
      </div>
      <div aria-live="polite">
        <p>{item.file}</p>
        <p><strong>{item.rule ? "Kommt nicht rein." : "Kommt rein."}</strong>{item.message && <> {item.message}</>}</p>
        {item.rule && <p>Regel: <code>{item.rule}</code></p>}
        <p>{item.note}</p>
      </div>
      <p><strong>Eine Datei, die alle Regeln einhält, kann trotzdem falsch sein.</strong> SHACL prüft die Form. Es prüft
        nicht das Recht und auch nicht, ob ein eingetragener Fachstatus echt ist.</p>
      <ul>
        {shapeFiles.map(file => <li key={file.path}><a href={`./${file.path}`} download={downloadName(file.path)}>{file.label} herunterladen</a></li>)}
        <li><a href={`./${releasePath}/`}>Zur Datenseite für Release {releaseVersion}</a></li>
      </ul>
    </section>
  );
}
