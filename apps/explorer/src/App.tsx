import { fimNormOfHash } from "@mappingthelaw/graph-links";
import { GraphLoader, type GraphSource } from "@mappingthelaw/graph-loader";
import "@mappingthelaw/graph-loader/graph-loader.css";
import { formatDate } from "@mappingthelaw/package-text";
import { archivedRelease, release } from "@mappingthelaw/release-data";
import "@mappingthelaw/theme/theme.css";
import type { ComponentType } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { AppHrefs, ExplorerProps } from "./Explorer.js";
import licensesUrl from "./third-party-licenses.txt?url&no-inline";
import { isEnglish, otherLanguage, otherLanguageHref, pick, refreshLanguageHref } from "./language.js";
import "./styles.css";

type ExplorerView = ComponentType<ExplorerProps>;

const reviewSelected = () => import.meta.env.DEV && typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("pruefgraph") === "brennholz";

async function loadGraph(selectedRelease: typeof release): Promise<GraphSource> {
  if (import.meta.env.DEV && reviewSelected()) {
    const graph = (await import("../../../data/reviews/brennholz/graph.ts")).reviewPackage();
    return { graph, base: graph, kind: "file", fileName: pick("Prüfgraph Brennholz", "Review graph Brennholz") };
  }
  return selectedRelease.load();
}

/** A new graph starts a new view, so no state of the previous graph remains. */
const sourceKey = ({ kind, fileName, graph }: GraphSource) => `${kind}:${fileName ?? ""}:${graph.package}:${graph.relations.length}:${graph.normLinks.length}`;

export interface AppProps {
  /** Address of the demo, when both run as one site; without it there is no link to it. */
  demoUrl?: string;
  /** Address of the reference app when it is served alongside the explorer. */
  referenceUrl?: string;
  /** Loads the addresses back into the demo. */
  loadApp?: () => Promise<AppHrefs>;
}

export type { AppHrefs };

/** German law, German data: said once on every English page. */
export const EN_DATA_NOTE = "The interface is in English; terms, provisions and quotations come from German law and stay in German.";

export function App({ demoUrl, referenceUrl, loadApp }: AppProps) {
  const [source, setSource] = useState<GraphSource>();
  const [View, setView] = useState<ExplorerView>();
  const [app, setApp] = useState<AppHrefs>();
  const [failed, setFailed] = useState(false);
  const [selectedRelease] = useState(() => {
    const version = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("release");
    return version === archivedRelease.version ? archivedRelease : release;
  });
  // Read before the viewer loads: it keeps only its own parts of the address.
  const [fimNorm] = useState(() => (typeof window === "undefined" ? null : fimNormOfHash(window.location.hash)));

  // The viewer brings Cytoscape along, so it and the release load after the page frame.
  useEffect(() => {
    let current = true;
    Promise.all([loadGraph(selectedRelease), import("./Explorer.js"), loadApp?.()]).then(
      ([loaded, view, hrefs]) => {
        if (!current) return;
        setApp(hrefs);
        setSource(loaded);
        setView(() => view.Explorer);
      },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [selectedRelease, loadApp]);

  return (
    <div class="page">
      <header class="topbar">
        <a class="brand" href={demoUrl ?? "#"}>Mapping the Law</a>
        {demoUrl ? (
          <nav class="site-nav" aria-label={pick("Bereiche", "Sections")}>
            <a href={`${demoUrl}#paket`}>{pick("Verbindungen", "Relations")}</a>
            <a href={`${demoUrl}#beziehungsarten`}>{pick("Beziehungsarten", "Relation types")}</a>
            <a href={`${demoUrl}#diagramm`}>{pick("Diagramm", "Diagram")}</a>
            <a href="#" aria-current="page">Graph</a>
            <a href={`${demoUrl}#fim`}>FIM</a>
            {referenceUrl && <a href={referenceUrl} hreflang="de">{pick("Referenzanwendung", "Reference app (German)")}</a>}
            <a href={`${demoUrl}#standards`} hreflang={isEnglish ? "de" : undefined}>{pick("Standards", "Standards (German)")}</a>
          </nav>
        ) : (
          <span class="badge">Explorer</span>
        )}
        <a class="language-switch" href={otherLanguageHref()} lang={otherLanguage.lang} hreflang={otherLanguage.lang} onPointerDown={refreshLanguageHref} onFocus={refreshLanguageHref} onClick={refreshLanguageHref}>{otherLanguage.label}</a>
      </header>
      <main class="content explorer">
        <h1>{pick("Graph erkunden", "Explore the graph")}</h1>
        <p class="note">
          {pick("Den Graphen haben Sprachmodelle erarbeitet. Fachleute haben ihn noch nicht geprüft.",
            "Language models built this graph. Experts have not reviewed it yet.")}
          {source ? <> {source.graph.package} · {pick("Datenstand", "data as of")} {formatDate(source.graph.knownAt)}.</> : null}
        </p>
        <p>{selectedRelease === archivedRelease
          ? <a href="./">{pick(`Release ${release.version} öffnen`, `Open release ${release.version}`)}</a>
          : <a href={`?release=${archivedRelease.version}`}>{pick(`Archiv: Release ${archivedRelease.version} öffnen`, `Archive: open release ${archivedRelease.version}`)}</a>}</p>
        {import.meta.env.DEV && (
          <p><a href="?pruefgraph=brennholz#concept=CONCEPT_SGB2_KD_ONETIME_HEATING">{pick("Prüfgraph Brennholz öffnen", "Open review graph Brennholz")}</a></p>
        )}
        {source && View ? (
          <>
            <GraphLoader release={selectedRelease} source={source} onLoad={setSource} compact />
            <View key={sourceKey(source)} graph={source.graph} app={source.kind === "release" ? app : undefined} fim={source.kind === "release" ? { pageUrl: demoUrl && `${demoUrl}#fim`, norm: fimNorm } : undefined} />
          </>
        ) : (
          <p role="status">{failed
            ? pick("Der Graph konnte nicht geladen werden. Bitte laden Sie die Seite neu.", "The graph could not be loaded. Please reload the page.")
            : pick("Der Graph wird geladen …", "Loading the graph …")}</p>
        )}
      </main>
      <footer class="footer">
        <p>{pick("Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall.", "General legal information, not legal advice for an individual case.")}</p>
        {isEnglish && <p>{EN_DATA_NOTE}</p>}
        <p>{pick("Code: Apache-2.0 · Daten und Texte: CC BY 4.0, ausgenommen Angaben aus FIM", "Code: Apache-2.0 · Data and texts: CC BY 4.0, except information from FIM")} · <a href={licensesUrl}>{pick("Lizenzen der Bibliotheken", "Library licences")}</a></p>
      </footer>
    </div>
  );
}
