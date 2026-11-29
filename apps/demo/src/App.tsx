import { useEffect, useRef, useState } from "preact/hooks";
import { release } from "@mappingthelaw/release-data";
import { exampleSource, GraphLoader, type GraphSource } from "@mappingthelaw/graph-loader";
import { DiagramView } from "./diagram/DiagramView.js";
import { PackageView } from "./package/PackageView.js";
import { sample } from "./sample/index.js";
import { StartPage } from "./StartPage.js";
import licensesUrl from "@mappingthelaw/explorer/third-party-licenses.txt?url&no-inline";
import "@mappingthelaw/theme/theme.css";
import "./styles.css";
import "@mappingthelaw/graph-loader/graph-loader.css";
import "@mappingthelaw/relation-details/relation-details.css";
import "@mappingthelaw/vote-form/vote-form.css";

/** The explorer page of the same site. */
export const EXPLORER_URL = "./explorer/";

export type Route = "start" | "paket" | "diagramm";

export function routeFromHash(hash: string): Route {
  if (hash === "#paket") return "paket";
  if (hash === "#diagramm") return "diagramm";
  return "start";
}

function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === "undefined" ? "start" : routeFromHash(window.location.hash),
  );
  useEffect(() => {
    const onChange = () => setRoute(routeFromHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function App({ initialRoute, initialSource }: { initialRoute?: Route; initialSource?: GraphSource }) {
  const hashRoute = useRoute();
  const [source, setSource] = useState<GraphSource>(() => initialSource ?? exampleSource(sample));
  const reset = () => setSource(exampleSource(sample));
  const route = initialRoute ?? hashRoute;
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
    window.scrollTo(0, 0);
    main.current?.querySelector<HTMLElement>("h1")?.focus();
  }, [route]);

  return (
    <div class="page">
      <header class="topbar">
        <a class="brand" href="#">
          Mapping the Law
        </a>
        <nav class="site-nav" aria-label="Bereiche">
          <a href="#paket" aria-current={route === "paket" ? "page" : undefined}>Verbindungen</a>
          <a href="#diagramm" aria-current={route === "diagramm" ? "page" : undefined}>Diagramm</a>
          <a href={EXPLORER_URL}>Graph</a>
        </nav>
        <span class="badge">Demo</span>
      </header>

      <main class={route === "diagramm" ? "content wide" : "content"} ref={main}>
        {route !== "start" && <GraphLoader release={release} source={source} onLoad={setSource} onReset={reset} compact />}
        {route === "paket" && <PackageView key={describeKey(source)} sample={source.graph} />}
        {route === "diagramm" && <DiagramView key={describeKey(source)} sample={source.graph} />}
        {route === "start" && (
          <>
            <StartPage />
            <GraphLoader release={release} source={source} onLoad={setSource} onReset={reset} />
          </>
        )}
      </main>

      <footer class="footer">
        <p>Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall.</p>
        <p>Code: Apache-2.0 · Daten und Texte: CC BY 4.0 · <a href={licensesUrl}>Lizenzen der Bibliotheken</a></p>
      </footer>
    </div>
  );
}

/** A new graph remounts list and diagram, so open panels and growth steps start fresh. */
function describeKey(source: GraphSource): string {
  return `${source.kind}:${source.fileName ?? ""}:${source.graph.package}:${source.graph.relations.length}`;
}
