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
import "./styles.css";

type ExplorerView = ComponentType<ExplorerProps>;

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
    Promise.all([selectedRelease.load(), import("./Explorer.js"), loadApp?.()]).then(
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
          <nav class="site-nav" aria-label="Bereiche">
            <a href={`${demoUrl}#paket`}>Verbindungen</a>
            <a href={`${demoUrl}#diagramm`}>Diagramm</a>
            <a href="#" aria-current="page">Graph</a>
            <a href={`${demoUrl}#fim`}>FIM</a>
            {referenceUrl && <a href={referenceUrl}>Referenzanwendung</a>}
            <a href={`${demoUrl}#standards`}>Standards</a>
          </nav>
        ) : (
          <span class="badge">Explorer</span>
        )}
      </header>
      <main class="content explorer">
        <h1>Graph erkunden</h1>
        <p class="note">
          Den Graphen haben Sprachmodelle erarbeitet. Fachleute haben ihn noch nicht geprüft.
          {source ? <> {source.graph.package} · Datenstand {formatDate(source.graph.knownAt)}.</> : null}
        </p>
        <p>{selectedRelease === archivedRelease
          ? <a href="./">Release {release.version} öffnen</a>
          : <a href={`?release=${archivedRelease.version}`}>Archiv: Release {archivedRelease.version} öffnen</a>}</p>
        {source && View ? (
          <>
            <GraphLoader release={selectedRelease} source={source} onLoad={setSource} compact />
            <View key={sourceKey(source)} graph={source.graph} app={source.kind === "release" ? app : undefined} fim={source.kind === "release" ? { pageUrl: demoUrl && `${demoUrl}#fim`, norm: fimNorm } : undefined} />
          </>
        ) : (
          <p role="status">{failed ? "Der Graph konnte nicht geladen werden. Bitte laden Sie die Seite neu." : "Der Graph wird geladen …"}</p>
        )}
      </main>
      <footer class="footer">
        <p>Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall.</p>
        <p>Code: Apache-2.0 · Daten und Texte: CC BY 4.0, ausgenommen Angaben aus FIM · <a href={licensesUrl}>Lizenzen der Bibliotheken</a></p>
      </footer>
    </div>
  );
}
