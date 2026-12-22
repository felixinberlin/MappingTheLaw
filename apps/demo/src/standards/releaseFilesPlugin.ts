// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { releaseToPackage } from "@mappingthelaw/core";
import { releaseToJsonLd } from "@mappingthelaw/open-data";
import { toNTriples, toTurtle } from "@mappingthelaw/rdf";
import { releaseToRdf, vocabularyGraph } from "@mappingthelaw/release-rdf";
import { skosToGraph } from "@mappingthelaw/skos";
import { pfannkuchen } from "../../../../fixtures/pfannkuchen/vocabulary.ts";
import { releaseToSchemaOrg } from "@mappingthelaw/schema-org";
import contract from "../../../../schemas/openapi/release.openapi.json" with { type: "json" };
import { readExportRelease } from "../../../../scripts/read-export-release.ts";
import { existsSync } from "node:fs";
import { exampleReleaseVersion, releaseDownloads, releaseFiles, releasePathFor, releaseVersion, releaseVersions } from "./releaseLinks.js";

const site = "https://felixinberlin.github.io/MappingTheLaw/";
const contentTypes: Record<string, string> = {
  html: "text/html", json: "application/json", ttl: "text/turtle", nt: "application/n-triples",
};
const shapes = (name: string) => readFileSync(new URL(`../../../../schemas/shacl/${name}.shapes.ttl`, import.meta.url), "utf8");
const json = (value: object) => JSON.stringify(value, null, 2) + "\n";

// Keep versioned package URLs available from their introduction in 0.3.0.
const hasViewerPackage = (version: string) => !["0.1.0", "0.2.0"].includes(version);

function landingPage(version: string, metadata: string, eliMarkers: boolean): string {
  const path = releasePathFor(version);
  const current = version === releaseVersion;
  const explorer = current ? "" : version === exampleReleaseVersion ? `?release=${version}` : null;
  const embedded = metadata.replaceAll("<", "\\u003c");
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Release ${version} · Mapping the Law</title>
  <link rel="canonical" href="${site}${path}/">
  <script type="application/ld+json">${embedded}</script>
  <style>
    :root { color-scheme: light dark; font: 1.0625rem/1.65 system-ui, sans-serif; }
    body { margin: 0 auto; max-width: 42rem; padding: 2rem 1.25rem; }
    h1 { line-height: 1.2; }
    h2 { margin-top: 2rem; }
    li + li { margin-top: .65rem; }
    .site-nav { display: flex; flex-wrap: wrap; gap: .25rem 1rem; padding-bottom: .75rem; border-bottom: 1px solid color-mix(in srgb, currentColor 20%, transparent); }
  </style>
</head>
<body>
  <nav class="site-nav" aria-label="Bereiche">
    <a href="../../../#paket">Verbindungen</a>
    <a href="../../../#beziehungsarten">Beziehungsarten</a>
    <a href="../../../#diagramm">Diagramm</a>
    <a href="../../../explorer/">Graph</a>
    <a href="../../../#fim">FIM</a>
    <a href="../../../reference/">Referenzanwendung</a>
    <a href="../../../#standards">Standards</a>
  </nav>
  <main>
    <p><a href="../../../#standards">← Standards und Anbindungen</a></p>
    <h1>Mapping the Law · Release ${version}</h1>
    <p>Der Graph verbindet Begriffe und Normen des Sozialrechts. Jede Verbindung behält ihre Richtung, ihre
    Belege und ihren Fachstatus. Die Ergebnisse der Sprachmodelle stehen separat.</p>
    ${current ? `<p>Fachstatus aller Verbindungen: offen. Der Datensatz enthält Modellbewertungen und
    maschinell abgeglichene Gesetzeszitate.</p>
    ` : ""}
    <p>${explorer === null ? "" : `<a href="../../../explorer/${explorer}">Im Explorer öffnen</a> ·
    `}    <a href="https://github.com/felixinberlin/MappingTheLaw/tree/main/${path}">Quelldateien und Änderungsprotokoll</a></p>
    <h2>Downloads</h2>
    <ul>
      ${hasViewerPackage(version) ? `<li><a href="./graph-package.json" download>Graphpaket für den Explorer</a> mit Gesetzeswortlaut</li>` : ""}
      <li><a href="./graph.json" download>Graph als JSON-LD</a> mit Begriffen, Normen und Verbindungen</li>
      ${eliMarkers ? `<li><a href="./eli-markers.json" download>ELI-Marker</a>: je Norm Fassung und Element in der amtlichen RIS-Datei mit Zitatprüfung</li>` : ""}
      <li><a href="./dataset.json" download>Datensatzbeschreibung mit schema.org</a> im JSON-LD-Format</li>
      <li><a href="../../../openapi.json" download>OpenAPI-Beschreibung</a> der beiden JSON-Downloads</li>
      <li>Derselbe Graph als RDF: <a href="./graph.ttl" download>Turtle</a> (gut lesbar) oder
        <a href="./graph.nt" download>N-Triples</a> (ein Tripel je Zeile)</li>
      <li><a href="../../../vocabulary.ttl" download>Vokabular</a> mit Erklärungen der eigenen Begriffe</li>
      <li><a href="../../../shapes/release.shapes.ttl" download>SHACL-Regeln</a>, um den Aufbau der RDF-Dateien selbst zu prüfen</li>
    </ul>
    <p><a href="../../../#standards/json">So spielen die JSON-Standards zusammen</a></p>
    <p>Die Daten sind unter <a rel="license" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> verfügbar.</p>
  </main>
</body>
</html>
`;
}

export function releaseFilesPlugin(): Plugin {
  function releaseDocuments(version: string): Record<string, string> {
    const releasePath = releasePathFor(version);
    const files = releaseDownloads(releasePath);
    const directory = fileURLToPath(new URL(`../../../../${releasePath}/`, import.meta.url));
    const release = readExportRelease(directory);
    if (release.manifest.release !== version) throw new Error("Release download version differs from the manifest.");
    const dataset = json(releaseToSchemaOrg(release, {
      releaseUrl: site + releasePath + "/",
      downloadUrl: site + files.graph,
    }));
    const rdf = releaseToRdf(release);
    const markers = existsSync(directory + "eli-markers.json") ? readFileSync(directory + "eli-markers.json", "utf8") : null;
    return {
      [files.landing]: landingPage(version, dataset, markers !== null),
      ...(markers === null ? {} : { [`${releasePath}/eli-markers.json`]: markers }),
      [files.graph]: json(releaseToJsonLd(release)),
      [files.dataset]: dataset,
      [files.turtle]: toTurtle(rdf),
      [files.ntriples]: toNTriples(rdf),
      ...(hasViewerPackage(version) ? { [files.viewer]: json(releaseToPackage(release)) } : {}),
    };
  }

  function documents(): Record<string, string> {
    return {
      ...Object.assign({}, ...releaseVersions.map(releaseDocuments)),
      [releaseFiles.vocabulary]: toTurtle(vocabularyGraph()),
      [releaseFiles.pancakes]: toTurtle(skosToGraph(pfannkuchen)),
      [releaseFiles.releaseShapes]: shapes("release"),
      [releaseFiles.voteShapes]: shapes("votes"),
      [releaseFiles.contract]: json(contract),
    };
  }

  return {
    name: "mappingthelaw-release-downloads",
    apply: (_, { isSsrBuild }) => !isSsrBuild,
    configureServer(server) {
      const paths = new Set(releaseVersions.map(releasePathFor));
      const files = documents();
      const base = server.config.base;
      server.middlewares.use((request, response, next) => {
        if (request.method !== "GET" && request.method !== "HEAD") return next();
        const [url = "", query = ""] = (request.url ?? "").split(/\?(.*)/s, 2);
        if (!url.startsWith(base)) return next();
        const path = url.slice(base.length);
        if (paths.has(path)) {
          response.writeHead(302, { Location: url + "/" + (query ? "?" + query : "") }).end();
          return;
        }
        const file = path.endsWith("/") && paths.has(path.slice(0, -1)) ? path + "index.html" : path;
        if (!Object.hasOwn(files, file)) return next();
        const type = contentTypes[file.slice(file.lastIndexOf(".") + 1)];
        response.setHeader("Content-Type", type + "; charset=utf-8");
        response.end(request.method === "HEAD" ? undefined : files[file]);
      });
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(documents())) {
        this.emitFile({ type: "asset", fileName, source });
      }
    },
  };
}
