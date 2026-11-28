import { useEffect, useRef, useState } from "preact/hooks";
import { DiagramView } from "./diagram/DiagramView.js";
import { PackageView } from "./package/PackageView.js";
import { sample } from "./sample/index.js";
import { StartPage } from "./StartPage.js";
import "./styles.css";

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

export function App({ initialRoute }: { initialRoute?: Route }) {
  const hashRoute = useRoute();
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
        <span class="badge">Demo</span>
      </header>

      <main class={route === "diagramm" ? "content wide" : "content"} ref={main}>
        {route === "paket" && <PackageView sample={sample} />}
        {route === "diagramm" && <DiagramView sample={sample} />}
        {route === "start" && <StartPage />}
      </main>

      <footer class="footer">
        <p>Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall.</p>
        <p>Code: Apache-2.0 · Daten und Texte: CC BY 4.0</p>
      </footer>
    </div>
  );
}
