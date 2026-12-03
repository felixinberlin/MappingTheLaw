// SPDX-License-Identifier: Apache-2.0
import { useEffect, useRef } from "preact/hooks";
import lookup from "../../../docs/notes/federal-norm-lookup.json";
import planUrl from "../../../docs/standards-plan.md?url&no-inline";
import { Bouncer } from "./standards/Bouncer.js";
import { JsonExplainer } from "./standards/JsonExplainer.js";
import { PancakeDispute } from "./standards/PancakeDispute.js";
import { RdfExample } from "./standards/RdfExample.js";
import { SparqlExamples } from "./standards/SparqlExamples.js";
import { SyntheticExample } from "./standards/SyntheticExample.js";
import { WalkthroughHighlight } from "./standards/WalkthroughHighlights.js";
import { WalkthroughPage } from "./standards/WalkthroughPage.js";
import { ECOSYSTEM_GROUPS, STANDARD_LAYERS, STATUS_LABELS, WHAT_IS_MISSING, WHAT_WE_HAVE, type StatusKey } from "./standards/data.js";
import { downloadName, releaseFiles, releasePath, releaseVersion } from "./standards/releaseLinks.js";
import { lessons } from "./standards/lessons.js";
import { tradeoffs } from "./standards/tradeoffs.js";

function StatusBadge({ status }: { status: StatusKey }) {
  return <span class={`standards-badge standards-badge-${status}`}>{STATUS_LABELS[status]}</span>;
}

const releaseExamples: Record<string, { path: string; label: string }> = {
  S3: { path: releaseFiles.dataset, label: "schema.org-Metadaten herunterladen" },
  S5: { path: releaseFiles.graph, label: "Graph als JSON-LD herunterladen" },
  S13: { path: releaseFiles.contract, label: "OpenAPI-Beschreibung herunterladen" },
};
/** The same graph as RDF, and the vocabulary that explains its terms. */
const rdfFiles = [
  { path: releaseFiles.turtle, label: "Graph als Turtle" },
  { path: releaseFiles.ntriples, label: "Graph als N-Triples" },
  { path: releaseFiles.vocabulary, label: "Vokabular" },
];
const standards = STANDARD_LAYERS.flatMap(layer => layer.items);
const capabilityById: Record<string, string> = { S1: "cap-fim", S2: "cap-sssom", S4: "cap-eli", S9: "cap-exports" };

export function StandardsPage({ page = "" }: { page?: string }) {
  const item = standards.find(entry => entry.id.toLowerCase() === page);
  const lesson = item && lessons[item.id];
  const releaseExample = item && releaseExamples[item.id];
  const comparison = item && tradeoffs[item.id];
  const capability = item && WHAT_WE_HAVE.find(entry => entry.id === capabilityById[item.id]);
  const title = item?.name ?? (page === "projekte" ? "Projekte und offene Fragen"
    : page === "json" ? "Wie die JSON-Standards zusammenspielen"
    : page === "durchlauf" ? "Synthetischer Gesamtdurchlauf: Stimmen & Standards"
    : "Standards und Anbindungen");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [page]);

  return (
    <>
      {page && <p><a href="#standards">← Alle Standards</a></p>}
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {item && lesson ? (
        <>
          <p class="lead">{lesson.purpose}</p>
          <StatusBadge status={item.status} />
          <section>
            <h2>Ein Beispiel</h2>
            <p>{lesson.example}</p>
            {releaseExample && <p>
              <a href={`./${releaseExample.path}`} download={downloadName(releaseExample.path)}>{releaseExample.label}</a>{" · "}
              <a href={`./${releasePath}/`}>Zur Datenseite für Release {releaseVersion}</a>{" · "}
              <a href="#standards/json">So spielen die JSON-Standards zusammen</a>
            </p>}
            {item.id === "S6" && <>
              <RdfExample />
              <ul>
                {rdfFiles.map(file => <li key={file.path}><a href={`./${file.path}`} download={downloadName(file.path)}>{file.label} herunterladen</a></li>)}
                <li><a href={`./${releasePath}/`}>Zur Datenseite für Release {releaseVersion}</a></li>
              </ul>
            </>}
            {item.id === "S2" && <SyntheticExample kind="mappings" />}
            {item.id === "S9" && <SyntheticExample kind="provenance" />}
            {item.id === "S4" && <p>
              Im amtlichen XML trägt der Paragraph die Kennung <code>{lookup.verified.sgb2_59.elementId}</code>.
            </p>}
            <WalkthroughHighlight id={item.id} />
          </section>
          {item.id === "S6" && <PancakeDispute />}
          {item.id === "S7" && <Bouncer />}
          {item.id === "S8" && <SparqlExamples />}
          {comparison && (
            <section>
              <h2>Was ändert sich mit dem Standard?</h2>
              <dl class="standards-meta">
                <div><dt>Ohne Standard</dt><dd>{comparison.without}</dd></div>
                <div><dt>Mit Standard</dt><dd>{comparison.with}</dd></div>
                <div><dt>Andere Projekte</dt><dd>{comparison.consumers}</dd></div>
              </dl>
            </section>
          )}
          <section>
            <h2>Stand im Projekt</h2>
            <p>{capability?.summary ?? item.today}</p>
            <dl class="standards-meta">
              <div><dt>Nächster Schritt</dt><dd>{item.nextStep}</dd></div>
              <div><dt>Ausbaupfad</dt><dd>{item.evolution}</dd></div>
            </dl>
          </section>
          <section>
            <h2>Weiterlesen</h2>
            <ul>
              {item.id !== "S15" && <li><a href="#standards/durchlauf">Im synthetischen Gesamtdurchlauf mit 34 Teststimmen ansehen</a></li>}
              {item.id === "S4" && <li><a href={lookup.verified.sgb2_59.paragraphHtml}>Amtliche Fassung öffnen</a></li>}
              {lesson.links.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}
              {capability?.link && !lesson.links.some(link => link.href === capability.link?.href) && (
                <li><a href={capability.link.href}>{capability.link.label}</a></li>
              )}
            </ul>
          </section>
        </>
      ) : page === "projekte" ? (
        <Projects />
      ) : page === "json" ? (
        <JsonExplainer />
      ) : page === "durchlauf" ? (
        <WalkthroughPage />
      ) : (
        <>
          <p class="lead">Welche Vorschrift meint eine Verbindung im Graphen, wo steht sie im Gesetz und wer hat die Aussage geprüft? Hier zeigen wir die Formate hinter diesen Fragen. Mit RUML kannst du im Explorer den Weg von einem Paragrafen zu seinem Kapitel verfolgen. Weitere Standards machen die Quellen, den Prüfstand und die Graphdaten für andere Anwendungen lesbar.</p>
          {STANDARD_LAYERS.map(layer => (
            <section class="standards-layer" key={layer.id} aria-labelledby={layer.id}>
              <h2 id={layer.id}>{layer.title}</h2>
              <p class="summary">{layer.question}</p>
              <ul class="standards-list">
                {layer.items.map(entry => (
                  <li class="standards-card" key={entry.id}>
                    <div class="standards-card-head">
                      <a href={`#standards/${entry.id.toLowerCase()}`}><strong>{entry.name}</strong></a>
                      <StatusBadge status={entry.status} />
                    </div>
                    <p>{lessons[entry.id]?.purpose}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p class="start-actions">
            <a class="button" href="#standards/durchlauf">Gesamtdurchlauf mit Teststimmen ansehen</a>
            <a class="button secondary" href="#standards/projekte">Projekte und offene Fragen</a>
            <a href={planUrl} download="standards-plan.md">Technischen Plan herunterladen</a>
          </p>
        </>
      )}
    </>
  );
}

function Projects() {
  return (
    <>
      <h2>Offene Fragen</h2>
      <dl class="legend">
        {WHAT_IS_MISSING.map(gate => (
          <div key={gate.title}><dt>{gate.title}</dt><dd>{gate.detail}</dd></div>
        ))}
      </dl>
      <h2>Verbindungen zu anderen Projekten</h2>
      {ECOSYSTEM_GROUPS.map(group => (
        <section key={group.id} class="standards-layer">
          <h3>{group.title}</h3>
          <dl class="legend">
            {group.entries.map(entry => (
              <div key={entry.name}>
                <dt>{entry.url ? <a href={entry.url}>{entry.name}</a> : entry.name}{" "}
                  <span class="standards-inline-tag">{entry.standard}</span>
                </dt>
                <dd>{entry.role}</dd>
                <dd>{entry.note}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <p class="note">
        Unser Code steht unter Apache-2.0, Texte und Release-Daten unter CC BY 4.0 (ausgenommen Angaben aus FIM).
        Mit GPL- oder AGPL-Projekten tauschen wir Daten über offene Formate aus. Die Nennung eines Projekts bedeutet
        keine formelle Partnerschaft.
      </p>
    </>
  );
}
