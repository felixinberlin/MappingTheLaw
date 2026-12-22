import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { releaseFilesPlugin } from "./src/standards/releaseFilesPlugin.js";
import { buildReferencePage } from "../reference/src/page.ts";

import { relationStatsPlugin } from "./src/relations/statsPlugin.js";
import { syntheticStandards } from "../../fixtures/synthetic-standards/vite-plugin.ts";
import { syntheticWalkthrough } from "../../fixtures/synthetic-walkthrough/vite-plugin.ts";

function referencePage(): Plugin {
  const document = () => buildReferencePage({ siteNavigation: true });
  return {
    name: "mappingthelaw-reference",
    apply: (_, { isSsrBuild }) => !isSsrBuild,
    configureServer(server) {
      const route = `${server.config.base}reference`;
      server.middlewares.use((request, response, next) => {
        if (request.method !== "GET" && request.method !== "HEAD") return next();
        const url = request.url ?? "";
        const [path] = url.split("?", 1);
        if (path === route) {
          response.writeHead(302, { Location: `${route}/${url.slice(route.length)}` }).end();
          return;
        }
        if (path !== `${route}/` && path !== `${route}/index.html`) return next();
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(request.method === "HEAD" ? undefined : document());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "reference/index.html", source: document() });
    },
  };
}

// JSX like Jobcenter-Hilfe: Preact's automatic runtime, no extra plugin.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  plugins: [referencePage(), syntheticStandards(), syntheticWalkthrough(), relationStatsPlugin(), releaseFilesPlugin()],
  // Relative asset paths, so the build works under any path, e.g. GitHub Pages /MappingTheLaw/.
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Vite builds the interactive pages. Cytoscape stays in chunks loaded by the explorer.
    rolldownOptions: {
      input: {
        demo: fileURLToPath(new URL("index.html", import.meta.url)),
        explorer: fileURLToPath(new URL("explorer/index.html", import.meta.url)),
      },
    },
  },
});
