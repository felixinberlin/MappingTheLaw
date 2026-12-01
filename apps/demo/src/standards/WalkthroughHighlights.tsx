// SPDX-License-Identifier: Apache-2.0
// Concise per-standard walkthrough boxes shown on selected #standards/s* pages (S4, S9, S10, S11, S12, S14).
// Intentionally omits s3, s5, s6, s7, s13, and json so their release download lists stay focused.

import walkthrough from "virtual:synthetic-walkthrough";

export function WalkthroughHighlight({ id }: { id: string }) {
  const dl = walkthrough.downloads;

  if (id === "S4") {
    return (
      <div class="walkthrough-box">
        <h4>Im synthetischen Gesamtdurchlauf ({walkthrough.totalVotes} Teststimmen)</h4>
        <p>
          Mehr-Gesetze-Auflösung ordnet {walkthrough.eli.resolved} von {walkthrough.eli.total} Normen zu (inklusive GrusiGV über{" "}
          <code>amtliche-abkuerzung</code>), während die {walkthrough.eli.unresolved} SGB-I-Normen offen bleiben. Der
          Fassungsvergleich meldet unter anderem <code>{walkthrough.sgb2Diff.addedArticles.join(", ")}</code> und{" "}
          <code>{walkthrough.sgb2Diff.headingChanges.map((h) => h.number).join(", ")}</code> ({walkthrough.sgb2Diff.affectedCount}{" "}
          betroffene Verbindungen) und verknüpft {walkthrough.bsgLinks.length} BSG-Entscheidungen über ihre <code>normenkette</code>.
        </p>
        <p>
          <a href={`./${dl.eliDiff.path}`} download={dl.eliDiff.fileName}>ELI- und Diff-Bericht herunterladen</a>{" · "}
          <a href="#standards/durchlauf">Alle Normen &amp; Stimmen im Durchlauf ansehen</a>
        </p>
      </div>
    );
  }

  if (id === "S9") {
    return (
      <div class="walkthrough-box">
        <h4>Erweiterter Durchlauf mit {walkthrough.totalVotes} Teststimmen</h4>
        <p>
          Im <a href="#standards/durchlauf">Gesamtdurchlauf</a> stimmen die 5 Testpersonen über 14 Verbindungen ab — meist einig,
          bei {walkthrough.statusCounts.strittig} Verbindungen strittig und bei {walkthrough.staleVotesCount} Stimmen auf einem
          veralteten Relations-Digest. Alle Begründungen stehen dort direkt am Stimmzettel.
        </p>
        <p>
          <a href={`./${dl.votes.path}`} download={dl.votes.fileName}>Alle {walkthrough.totalVotes} Teststimmen (JSON) herunterladen</a>
          {" · "}
          <a href={`./${dl.prov.path}`} download={dl.prov.fileName}>PROV-O-Verlauf des Durchlaufs herunterladen</a>
        </p>
      </div>
    );
  }

  if (id === "S10") {
    return (
      <div class="walkthrough-box">
        <h4>Prüfschranke im synthetischen Gesamtdurchlauf</h4>
        <p>
          Aus den Teststimmen gibt CPSV-AP {walkthrough.gates.cpsvEmitted} Leistung aus; CCCEV exportiert{" "}
          {walkthrough.gates.cccevEmitted} fachlich bestätigte Anforderung und blockiert {walkthrough.gates.cccevSkipped} strittige
          Anforderung mit dem Befund <code>{walkthrough.gates.cccevBlockedCode}</code>.
        </p>
        <details>
          <summary>Auszug aus der CCCEV-2.1.0-Ausgabe ansehen</summary>
          <pre class="walkthrough-pre">{walkthrough.excerpts.cccev}</pre>
        </details>
        <p>
          <a href={`./${dl.cpsv.path}`} download={dl.cpsv.fileName}>CPSV-AP-Datei herunterladen</a>{" · "}
          <a href={`./${dl.cccev.path}`} download={dl.cccev.fileName}>CCCEV-Datei herunterladen</a>{" · "}
          <a href="#standards/durchlauf">Zum Gesamtdurchlauf</a>
        </p>
      </div>
    );
  }

  if (id === "S11") {
    return (
      <div class="walkthrough-box">
        <h4>Cypher-Export mit Teststimmen im Gesamtdurchlauf</h4>
        <p>
          Im <a href="#standards/durchlauf">Gesamtdurchlauf</a> trägt jede Kante in Neo4j alle fünf möglichen Fachstatus-Werte statt
          nur <code>offen</code>:
        </p>
        <pre class="walkthrough-pre">{walkthrough.excerpts.cypher}</pre>
        <p>
          <a href={`./${dl.cypher.path}`} download={dl.cypher.fileName}>Cypher-Skript herunterladen</a>{" · "}
          <a href={`./${dl.csv.path}`} download={dl.csv.fileName}>Verbindungen als CSV herunterladen</a>
        </p>
      </div>
    );
  }

  if (id === "S12") {
    return (
      <div class="walkthrough-box">
        <h4>DCAT-AP.de-Katalogeintrag des Gesamtdurchlaufs</h4>
        <p>
          Für die {walkthrough.gates.rdfTriples} Tripel des Durchlaufs berechnet <code>dcatCatalog</code> echte Dateigrößen und
          SHA-256-Prüfsummen ohne <code>dcatde:contributorID</code>:
        </p>
        <details>
          <summary>Auszug aus dem Katalogeintrag (JSON-LD) ansehen</summary>
          <pre class="walkthrough-pre">{walkthrough.excerpts.dcat}</pre>
        </details>
        <p>
          <a href={`./${dl.dcat.path}`} download={dl.dcat.fileName}>DCAT-AP.de-Datei herunterladen</a>{" · "}
          <a href="#standards/durchlauf">Zum Gesamtdurchlauf</a>
        </p>
      </div>
    );
  }

  if (id === "S14") {
    return (
      <div class="walkthrough-box">
        <h4>5-Punkte-Regelschranke im Gesamtdurchlauf</h4>
        <p>
          Selbst die {walkthrough.statusCounts.fachlich_bestaetigt} fachlich bestätigten Verbindungen des Durchlaufs erhalten noch
          keine ausführbare SGB-Regel (<code>{walkthrough.gates.legalRuleMlEligible} von {walkthrough.gates.legalRuleMlTotal}</code>{" "}
          freigegeben), weil eine ausdrückliche juristische Freigabe der Regelform und ein geklärter Fassungsstand erforderlich bleiben.
        </p>
        <p>
          <a href={`./${dl.legalRuleMl.path}`} download={dl.legalRuleMl.fileName}>Erfundene LegalRuleML-Datei herunterladen</a>{" · "}
          <a href="#standards/durchlauf">Regelschranke im Gesamtdurchlauf ansehen</a>
        </p>
      </div>
    );
  }

  return null;
}
