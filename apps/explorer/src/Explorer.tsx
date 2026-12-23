// The graph screen: the viewer with this project's details. It loads lazily,
// because the viewer brings Cytoscape along.
import type { GraphPackage } from "@mappingthelaw/core";
import type { ViewNode } from "@mappingthelaw/graph-model";
import {
  germanText, GraphAccessibleList, GraphFilters, GraphStatusBar, GraphStepper, GraphTextContext, GraphWorkspace,
  useGraphView, type GraphText,
} from "@mappingthelaw/graph-viewer";
import "@mappingthelaw/graph-viewer/viewer.css";
import { modelBreakdown, modelLater, modelSummary, validityText } from "@mappingthelaw/package-text";
import { appliesAt, packageView, unknownAt, type PackageEdge } from "@mappingthelaw/package-view";
import { NormWording, RelationEvidence, RelationFacts } from "@mappingthelaw/relation-details";
import "@mappingthelaw/relation-details/relation-details.css";
import { VotePanel } from "@mappingthelaw/vote-form";
import "@mappingthelaw/vote-form/vote-form.css";
import lookup from "../../../docs/notes/federal-norm-lookup.json" with { type: "json" };
import { pathsForProvision, type StatuteIndex } from "@mappingthelaw/ruml";
import passageUrl from "@mappingthelaw/ruml/sgb2-2026-07-01.html?url";
import sgb2Index from "@mappingthelaw/ruml/sgb2-ruml.json" with { type: "json" };
import { useMemo, useState } from "preact/hooks";
import { FimServices } from "./FimServices.js";
import { dataLang, englishGraphText, isEnglish, pick } from "./language.js";

/** What differs from the viewer's own words: lines show a recorded period, boxes show laws. */
const OWN_TEXT: Readonly<Record<string, string>> = isEnglish ? {
  agreed: "Period recorded",
  unsettled: "Period not recorded",
  arrangeGroups: "Arrange by laws",
  legalDate: "Reference date (optional)",
  "groups.OTHER": "No assigned provision",
} : {
  agreed: "Zeitraum erfasst",
  unsettled: "Zeitraum nicht erfasst",
  arrangeGroups: "Nach Gesetzen ordnen",
  legalDate: "Stichtag (optional)",
  "groups.OTHER": "Ohne zugeordnete Norm",
};
const baseText: GraphText = isEnglish ? englishGraphText : germanText;
export const explorerText: GraphText = (key, params) => (Object.hasOwn(OWN_TEXT, key) ? OWN_TEXT[key]! : baseText(key, params));

/** Addresses back into the list of the demo; null where it does not show the relation or norm. */
export interface AppHrefs {
  relation: (releaseId: string) => string | null;
  norm: (normKey: string) => string | null;
}

function SeeInApp({ href, children }: { href: string | null | undefined; children: string }) {
  return href ? <p><a class="see-in-app" href={href}>{children}</a></p> : null;
}

function NodeDetails({ graph, node, app, fim }: { graph: GraphPackage; node: ViewNode; app: AppHrefs | undefined; fim: ExplorerProps["fim"] }) {
  const norm = node.kind === "norm" ? graph.norms.find(({ paragraph }) => paragraph === node.id) : undefined;
  return (
    <>
      <p>{node.definition ?? (node.kind === "norm" ? "" : pick("Keine Beschreibung in den Daten.", "No description in the data."))}</p>
      {node.url && (
        <p>
          <a href={node.url} target="_blank" rel="noopener noreferrer">{pick("Amtlicher Text (gesetze-im-internet.de, neuer Tab)", "Official text (gesetze-im-internet.de, new tab, German)")}</a>
        </p>
      )}
      {norm && <NormWording norm={norm} />}
      {node.kind === "norm" && <SeeInApp href={app?.norm(node.id)}>{pick("Verbindungen zu dieser Norm in der Liste ansehen", "See the relations of this provision in the list")}</SeeInApp>}
      {node.kind === "norm" && node.id === "sgb2_59" && fim && (
        <p><a href={lookup.verified.sgb2_59.paragraphHtml}>{pick("§ 59 in der eingesehenen amtlichen Fassung", "§ 59 in the official version consulted (German)")}</a>. {pick("Die Geltung am Quellenstichtag ist offen.", "Whether it applied on the source date is open.")}</p>
      )}
      {node.kind === "norm" && fim && <FimServices normKey={node.id} pageUrl={fim.pageUrl} arrive={fim.norm === node.id} />}
    </>
  );
}

const NO_REVIEW = () => pick("(keine Fachprüfung)", "(no expert review)");

function EdgeDetails({ graph, edge, app }: { graph: GraphPackage; edge: PackageEdge; app: AppHrefs | undefined }) {
  if (edge.relation) {
    return (
      <>
        <SeeInApp href={app?.relation(edge.relation.id)}>{pick("In der Liste ansehen", "See in the list")}</SeeInApp>
        <RelationFacts graph={graph} relation={edge.relation} />
        <h3>{pick("Einschätzung", "Assessment")}</h3>
        {/* The key empties the form for another relation, so no answer moves to the wrong one. */}
        <VotePanel key={edge.taskKey} rel={edge.relation} idPrefix="explorer-vote" />
      </>
    );
  }
  const link = edge.normLink;
  return (
    <>
      <dl class="facts">
        {link.evidence && link.evidence.length > 0 && <div><dt>{pick("Belege", "Evidence")}</dt><dd><RelationEvidence rel={link} /></dd></div>}
        {link.normCitation && <div><dt>{pick("Genaue Norm", "Exact provision")}</dt><dd>{link.normCitation}</dd></div>}
        <div><dt>{pick("Erfasster Zeitraum", "Recorded period")}</dt><dd>{validityText(link.applicability)}</dd></div>
        <div>
          <dt>{pick("Modelle", "Models")}</dt>
          <dd>
            {modelSummary(link.modelAssessment)} <span class="muted">{NO_REVIEW()}</span>
            <br />
            <span class="muted">{modelBreakdown(link.modelAssessment)}</span>
            {modelLater(link.modelAssessment) && <><br /><strong>{modelLater(link.modelAssessment)}</strong></>}
          </dd>
        </div>
        <div>
          <dt>{pick("Sichtung", "Screening")}</dt>
          <dd>{link.curation === "maintainer" ? pick("vom Projekt gesichtet", "screened by the project") : pick("noch nicht gesichtet", "not yet screened")} <span class="muted">{NO_REVIEW()}</span></dd>
        </div>
        <div><dt>{pick("Fachstatus", "Expert status")}</dt><dd>{pick("offen · noch keine Stimmen von Fachleuten", "open · no votes from experts yet")}</dd></div>
      </dl>
      <p class="muted">{pick("Für Zuordnungen zu Normen gibt es noch kein Formular.", "There is no form yet for links to provisions.")}</p>
    </>
  );
}

export interface ExplorerProps {
  graph: GraphPackage;
  /** Only for the release: the ids of a loaded file could mean something else. */
  app?: AppHrefs | undefined;
  /** FIM examples at their norms, also only for the release. `pageUrl`: where they are explained; `norm`: the address asks for its services. */
  fim?: { pageUrl?: string | undefined; norm?: string | null } | undefined;
}

export function Explorer({ graph, app, fim }: ExplorerProps) {
  const view = useMemo(() => packageView(graph), [graph]);
  const state = useGraphView<PackageEdge>({ edges: view.edges, allNodes: view.nodes, predicates: view.predicates, holdsAt: appliesAt });
  const [showPaths, setShowPaths] = useState(false);
  const [choice, setChoice] = useState({ anchor: "", index: 0 });
  const norm = state.node?.kind === "norm" ? graph.norms.find(n => n.paragraph === state.node?.id) : undefined;
  const index: StatuteIndex = sgb2Index;
  const paths = pathsForProvision(index, "sgb_2", norm?.url);
  const anchor = state.selection?.kind === "node" ? state.selection.id : "";
  const selected = choice.anchor === anchor ? choice.index : 0;
  const steps = (paths[selected] ?? []).map(id => {
    const step = index.steps[id]!;
    return { label: step.label, href: passageUrl + (step.element ? "#" + encodeURIComponent(step.element) : "") };
  });
  const path = showPaths && steps.length ? { anchor, steps, label: pick("RUML-Gesetzespfad", "RUML statute path") } : undefined;
  const unknown = state.validAt ? unknownAt(view.edges, state.validAt) : 0;
  return (
    <GraphTextContext.Provider value={explorerText}>
      <section class="mtl-graph" aria-label="Graph">
        <GraphFilters state={state}>
          {state.validAt && (
            <p class="mtl-graph-note" role="status">
              {pick(`Gezeigt wird nur, was laut den Daten am Stichtag gilt. Bei ${unknown} Verbindungen des Graphen ist der Zeitraum unbekannt; sie fehlen in dieser Ansicht.`,
                `Only what applies on the reference date according to the data is shown. For ${unknown} relations of the graph the period is unknown; they are missing from this view.`)}
            </p>
          )}
        </GraphFilters>
        <GraphStatusBar state={state} />
        <GraphStepper state={state} />
        <GraphWorkspace
          state={state}
          labelLang={dataLang}
          grouping={view.grouping}
          path={path}
          hint={pick("Wählen Sie einen Begriff, eine Norm oder eine Verbindung. Ein Doppelklick stellt einen Begriff in die Mitte. Unter der Karte gibt es alles auch als Liste, für Tastatur und Screenreader.",
            "Choose a term, a provision or a relation. A double click puts a term in the centre. Below the map everything is also available as a list, for keyboard and screen reader.")}
          nodeDetails={(node) => <>
            <label><input type="checkbox" checked={showPaths} onChange={event => setShowPaths(event.currentTarget.checked)} /> {pick("RUML-Pfade einblenden", "Show RUML paths")}</label>
            {showPaths && (steps.length ? <section>
              <h3>{pick("RUML-Gesetzespfad", "RUML statute path")}</h3>
              <p>{pick("Zuordnung zum Paragrafen", "Assigned to the section")} · {pick("RUML-Fassung", "RUML edition")} {index.edition} · {pick("Quellenprüfung im Graphen", "source check in the graph")} {norm?.checkedAt ?? pick("unbekannt", "unknown")}</p>
              {paths.length > 1 && <label>{pick("Pfad", "Path")} <select value={selected} onChange={event => setChoice({ anchor, index: Number(event.currentTarget.value) })}>
                {paths.map((_, i) => <option value={i} key={i}>{i + 1}</option>)}
              </select></label>}
              <ol>{steps.map(step => <li key={step.href}><a href={step.href} target="_blank" rel="noopener noreferrer" lang={dataLang}>{step.label}</a></li>)}</ol>
            </section> : <p>{pick("Für diesen Knoten gibt es keinen zugeordneten RUML-Gesetzespfad.", "There is no RUML statute path assigned to this node.")}</p>)}
            <NodeDetails graph={graph} node={node} app={app} fim={fim} />
          </>}
          edgeDetails={(edge) => <EdgeDetails graph={graph} edge={edge} app={app} />}
        />
        <p class="mtl-graph-note">{pick("Stärkere Linien haben mehr Modellunterstützung. Das ist keine Wahrscheinlichkeit und keine Fachprüfung.", "Thicker lines have more model support. That is neither a probability nor an expert review.")}</p>
        <GraphAccessibleList state={state} labelLang={dataLang} />
      </section>
    </GraphTextContext.Provider>
  );
}
