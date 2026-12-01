// SPDX-License-Identifier: Apache-2.0
// Vite plugin providing `virtual:synthetic-walkthrough` and serving/emitting static
// files under `examples/walkthrough/*` from the extended synthetic standards walkthrough.

import type { Plugin } from "vite";
import { buildWalkthroughSiteBundle, type WalkthroughSiteBundle } from "./ui-data.ts";

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  json: "application/json",
  jsonld: "application/ld+json",
  ttl: "text/turtle",
  nt: "application/n-triples",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  cypher: "text/plain",
  xml: "application/xml",
};

function mimeTypeFor(path: string): string {
  const ext = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  return CONTENT_TYPES[ext] ?? "text/plain";
}

export function syntheticWalkthrough(): Plugin[] {
  const virtualId = "virtual:synthetic-walkthrough";
  const resolvedVirtualId = `\0${virtualId}`;
  let cached: WalkthroughSiteBundle | null = null;
  const getBundle = () => (cached ??= buildWalkthroughSiteBundle());

  return [
    {
      name: "mappingthelaw-synthetic-walkthrough-data",
      resolveId(id) {
        if (id === virtualId) return resolvedVirtualId;
      },
      load(id) {
        if (id === resolvedVirtualId) {
          return `export default ${JSON.stringify(getBundle().ui)};`;
        }
      },
    },
    {
      name: "mappingthelaw-synthetic-walkthrough-files",
      apply: (_, { isSsrBuild }) => !isSsrBuild,
      configureServer(server) {
        const base = server.config.base;
        server.middlewares.use((request, response, next) => {
          if (request.method !== "GET" && request.method !== "HEAD") return next();
          const [url = ""] = (request.url ?? "").split(/\?(.*)/s, 2);
          if (!url.startsWith(base)) return next();
          const relPath = url.slice(base.length);
          const { files } = getBundle();
          if (!Object.hasOwn(files, relPath)) return next();
          response.setHeader("Content-Type", `${mimeTypeFor(relPath)}; charset=utf-8`);
          response.end(request.method === "HEAD" ? undefined : files[relPath]);
        });
      },
      generateBundle() {
        const { files } = getBundle();
        for (const [fileName, source] of Object.entries(files)) {
          this.emitFile({ type: "asset", fileName, source });
        }
      },
    },
  ];
}
