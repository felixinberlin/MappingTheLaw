import { graphLinks, listTarget, pageOfHash } from "@mappingthelaw/graph-links";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { ComponentType } from "preact";
import { archivedRelease, release } from "@mappingthelaw/release-data";
import { exampleSource, GraphLoader, type GraphSource } from "@mappingthelaw/graph-loader";
import { FimPage } from "./fim/FimPage.js";
import { DiagramView } from "./diagram/DiagramView.js";
import { PackageView } from "./package/PackageView.js";
import { sample } from "./sample/index.js";
import { standardsPageFromHash } from "./standards/routes.js";
import { StartPage } from "./StartPage.js";
import licensesUrl from "@mappingthelaw/explorer/third-party-licenses.txt?url&no-inline";
import { EN_DATA_NOTE } from "@mappingthelaw/explorer";
import { dataLang, isEnglish, otherLanguage, otherLanguageHref, pick, refreshLanguageHref } from "@mappingthelaw/explorer/language";
import "@mappingthelaw/theme/theme.css";
import "./styles.css";
import "@mappingthelaw/graph-loader/graph-loader.css";
import "@mappingthelaw/relation-details/relation-details.css";
import "@mappingthelaw/vote-form/vote-form.css";

/** The explorer page of the same site. */
export const EXPLORER_URL = "./explorer/";
function StandardsRoute({ page }: { page: string }) {
  const [Page, setPage] = useState<ComponentType<{ page: string }>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    import("./StandardsPage.js").then(
      ({ StandardsPage }) => { if (active) setPage(() => StandardsPage); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, []);
  return Page ? (
    <>
      {isEnglish && <p class="note">This page is available in German only.</p>}
      <div lang={dataLang}><Page page={page} /></div>
    </>
  ) : (
    <>
      <h1 tabIndex={-1}>{pick("Standards und Anbindungen", "Standards and connections")}</h1>
      <p role="status">{failed
        ? pick("Die Standardsseite konnte nicht geladen werden. Bitte laden Sie die Seite neu.", "The standards page could not be loaded. Please reload the page.")
        : pick("Die Standardsseite wird geladen …", "Loading the standards page …")}</p>
    </>
  );
}

export type Route = "start" | "paket" | "diagramm" | "fim" | "standards";

export function routeFromHash(hash: string): Route {
  if (standardsPageFromHash(hash) !== undefined) return "standards";
  const page = pageOfHash(hash);
  return page === "paket" || page === "diagramm" || page === "fim" ? page : "start";
}

function useHash(): string {
  const [hash, setHash] = useState(() => (typeof window === "undefined" ? "" : window.location.hash));
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

export function App({ initialRoute, initialSource }: { initialRoute?: Route; initialSource?: GraphSource }) {
  const hash = useHash();
  const [source, setSource] = useState<GraphSource>(() => initialSource ?? exampleSource(sample));
  const reset = () => setSource(exampleSource(sample));
  const route = initialRoute ?? routeFromHash(hash);
  const target = useMemo(() => listTarget(hash), [hash]);
  // Only the example and the release are in the graph; a loaded file or edition gets no links.
  const links = useMemo(
    () => (source.kind === "example" || source.kind === "release" ? graphLinks(source.graph, source.kind) : undefined),
    [source],
  );
  const packageExplorerUrl = source.kind === "example"
    ? `${EXPLORER_URL}?release=${archivedRelease.version}`
    : EXPLORER_URL;
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // After a route change (not on first load), move focus to the new page's
  // heading and scroll to the top, so keyboard and screen-reader users land
  // where the content starts.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (target || route === "standards") return; // The list moves the focus to what the address names.
    window.scrollTo(0, 0);
    main.current?.querySelector<HTMLElement>("h1")?.focus();
  }, [route]);

  return (
    <div class="page">
      <header class="topbar">
        <a class="brand" href="#">
          Mapping the Law
        </a>
        <nav class="site-nav" aria-label={pick("Bereiche", "Sections")}>
          <a href="#paket" aria-current={route === "paket" ? "page" : undefined}>{pick("Verbindungen", "Relations")}</a>
          <a href="#diagramm" aria-current={route === "diagramm" ? "page" : undefined}>{pick("Diagramm", "Diagram")}</a>
          <a href={EXPLORER_URL}>Graph</a>
          <a href="#fim" aria-current={route === "fim" ? "page" : undefined}>FIM</a>
          <a href="./reference/" hreflang="de">{pick("Referenzanwendung", "Reference app (German)")}</a>
          <a href="#standards" aria-current={route === "standards" ? "page" : undefined} hreflang={isEnglish ? "de" : undefined}>{pick("Standards", "Standards (German)")}</a>
        </nav>
        <span class="badge">Demo</span>
        <a class="language-switch" href={otherLanguageHref()} lang={otherLanguage.lang} hreflang={otherLanguage.lang} onPointerDown={refreshLanguageHref} onFocus={refreshLanguageHref} onClick={refreshLanguageHref}>{otherLanguage.label}</a>
      </header>

      <main class={route === "diagramm" ? "content wide" : "content"} ref={main}>
        {(route === "paket" || route === "diagramm") && <GraphLoader release={release} source={source} onLoad={setSource} onReset={reset} compact />}
        {route === "paket" && <PackageView key={`${describeKey(source)}${hash}`} sample={source.graph} target={target} links={links} explorerUrl={packageExplorerUrl} />}
        {route === "diagramm" && <DiagramView key={describeKey(source)} sample={source.graph} />}
        {route === "fim" && <FimPage explorerUrl={EXPLORER_URL} />}
        {route === "standards" && <StandardsRoute page={standardsPageFromHash(hash) ?? ""} />}
        {route === "start" && (
          <>
            <StartPage explorerUrl={EXPLORER_URL} />
            <GraphLoader release={release} source={source} onLoad={setSource} onReset={reset} />
          </>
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

/** A new graph remounts list and diagram, so open panels and growth steps start fresh. */
function describeKey(source: GraphSource): string {
  return `${source.kind}:${source.fileName ?? ""}:${source.graph.package}:${source.graph.relations.length}`;
}
