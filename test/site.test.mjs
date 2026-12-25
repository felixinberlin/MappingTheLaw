// SPDX-License-Identifier: Apache-2.0
// Demo, explorer and reference are one site. Builds it and checks the
// files: working addresses below any path, map code only where it is needed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import Ajv2020 from "ajv/dist/2020.js";
import { readGraphPackage } from "@mappingthelaw/core";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const demo = new URL("../apps/demo", import.meta.url).pathname;
let out;
beforeAll(() => {
  out = mkdtempSync(join(tmpdir(), "mtl-site-"));
  execFileSync("npx", ["vite", "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"], { cwd: demo, stdio: "pipe" });
}, 60_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

const page = (name) => readFileSync(join(out, name), "utf8");
/** A page's own files and everything they import before the page shows. */
function startFiles(name) {
  const files = new Set();
  const add = (file) => {
    if (files.has(file)) return;
    files.add(file);
    if (!file.endsWith(".js")) return;
    for (const m of readFileSync(file, "utf8").matchAll(/(?:import|from)\s*["'](\.{1,2}\/[^"']+)["']/g)) add(join(dirname(file), m[1]));
  };
  for (const m of page(name).matchAll(/(?:src|href)="(\.[^"]+\.(?:js|css))"/g)) add(join(out, dirname(name), m[1]));
  return [...files];
}
const size = (files) => files.filter((f) => f.endsWith(".js")).reduce((sum, f) => sum + gzipSync(readFileSync(f)).length, 0);

describe("built site", () => {
  it.each(["index.html", "explorer/index.html"])("%s uses relative addresses of existing files", (name) => {
    expect(page(name)).not.toMatch(/(?:src|href)="\/(?!\/)/);
    const files = startFiles(name);
    expect(files.length).toBeGreaterThan(1);
    for (const file of files) expect(existsSync(file), file).toBe(true);
  });
  it("starts both pages without the map code, within their size budget", () => {
    const cytoscape = (file) => file.endsWith(".js") && /cytoscape|boxSelectionEnabled/.test(readFileSync(file, "utf8"));
    for (const name of ["index.html", "explorer/index.html"]) {
      expect(startFiles(name).filter(cytoscape), name).toEqual([]);
      expect(size(startFiles(name)), name).toBeLessThan(60_000);
    }
    // The check would find it: the map code is in the build, in another file.
    expect(readdirSync(join(out, "assets")).map((f) => join(out, "assets", f)).some(cytoscape)).toBe(true);
  });
  it("includes the static reference page and links back under any site path", () => {
    const reference = page("reference/index.html");
    const location = "https://example.invalid/MappingTheLaw/reference/";
    const navigation = reference.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? "";
    const links = Array.from(navigation.matchAll(/href="([^"]+)"/g), ([, href]) => {
      const target = new URL(href, location);
      return target.pathname + target.hash;
    });
    expect(links).toEqual([
      "/MappingTheLaw/#paket",
      "/MappingTheLaw/#beziehungsarten",
      "/MappingTheLaw/#diagramm",
      "/MappingTheLaw/explorer/",
      "/MappingTheLaw/#fim",
      "/MappingTheLaw/reference/",
      "/MappingTheLaw/#standards",
    ]);
    expect(reference).toContain("Antwort bleibt offen");
    expect(reference).not.toMatch(/<(script|link|iframe)\b/i);
  });
  it.each([["0.1.0", 668], ["0.2.0", 666], ["0.3.0", 666], ["0.4.0", 713], ["0.5.0", 730], ["0.6.0", 821], ["0.7.0", 837], ["0.8.0", 838]])("serves OpenAPI downloads for %s under a site subpath", async (version, count) => {
    const subpath = "/MappingTheLaw/";
    const release = `data/releases/${version}/`;
    const files = new Map(["openapi.json", release + "graph.json", release + "dataset.json", release + "index.html"]
      .map(path => [subpath + path, page(path)]));
    const server = createServer((request, response) => {
      if (!files.has(request.url)) return response.writeHead(404).end();
      const type = request.url.endsWith(".html") ? "text/html" : "application/json";
      response.writeHead(200, { "Content-Type": type }).end(files.get(request.url));
    });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    try {
      const origin = `http://127.0.0.1:${server.address().port}`;
      const contractUrl = new URL(subpath + "openapi.json", origin);
      const contract = await (await fetch(contractUrl)).json();
      const base = new URL(contract.servers[0].url, contractUrl);
      expect(Object.keys(contract.paths)).toEqual(["0.1.0", "0.2.0", "0.3.0", "0.4.0", "0.5.0", "0.6.0", "0.7.0", "0.8.0"].flatMap((releaseVersion) =>
        ["graph.json", "dataset.json"].map(file => `/data/releases/${releaseVersion}/${file}`)));
      const ids = Object.values(contract.paths).map(path => path.get.operationId);
      expect(new Set(ids).size).toBe(ids.length);
      const documents = new Map();
      const ajv = new Ajv2020();
      for (const [path, operation] of Object.entries(contract.paths).filter(([path]) => path.startsWith("/" + release))) {
        const response = await fetch(new URL(path.slice(1), base));
        expect(response.status, path).toBe(200);
        const contentType = response.headers.get("content-type");
        expect(Object.keys(operation.get.responses["200"].content)).toContain(contentType);
        const schema = operation.get.responses["200"].content[contentType].schema;
        const data = await response.json();
        const validate = ajv.compile(contract.components.schemas[schema.$ref.split("/").at(-1)]);
        expect(validate(data), JSON.stringify(validate.errors)).toBe(true);
        documents.set(path, data);
      }
      const graph = documents.get("/" + release + "graph.json");
      expect(graph["@graph"].filter(node => node["@type"] === "rdf:Statement")).toHaveLength(count);
      const cliGraph = execFileSync(process.execPath, ["scripts/export-jsonld.mjs", release], {
        cwd: new URL("..", import.meta.url), encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
      });
      expect(files.get(subpath + release + "graph.json")).toBe(cliGraph);
      const dataset = documents.get("/" + release + "dataset.json");
      expect(dataset["@graph"].find(node => node["@type"] === "Dataset").distribution.contentUrl)
        .toBe("https://felixinberlin.github.io" + subpath + release + "graph.json");
      const html = page(release + "index.html");
      const explainer = html.match(/href="([^"]*#standards\/json)"/)[1];
      expect(new URL(explainer, new URL(release, base)).pathname).toBe(subpath);
      const embedded = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
      expect(JSON.parse(embedded)).toEqual(dataset);
      expect((await fetch(new URL(release + "unknown.json", base))).status).toBe(404);
    } finally {
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  });
  it.each([["0.3.0", 666, 244], ["0.4.0", 713, 279], ["0.5.0", 730, 279], ["0.6.0", 821, 335], ["0.7.0", 837, 335], ["0.8.0", 838, 335]])("keeps the offline viewer package for %s", (version, count, norms) => {
    const path = `data/releases/${version}`;
    expect(page(path + "/index.html")).toContain('href="./graph-package.json"');
    const graph = readGraphPackage(JSON.parse(page(path + "/graph-package.json")));
    expect(graph.relations.length + graph.normLinks.length).toBe(count);
    expect(graph.norms.filter(norm => norm.quote)).toHaveLength(norms);
    expect(graph.normLinks.some(link => link.evidence?.some(citation => citation.note))).toBe(true);
    expect([...graph.relations, ...graph.normLinks].every(relation => relation.expertStatus === "offen")).toBe(true);
  });
  // One command per test: several in one test can exceed its time limit on a busy computer.
  it.each([
    ["data/releases/0.8.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.8.0"]],
    ["data/releases/0.7.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.7.0"]],
    ["data/releases/0.6.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.6.0"]],
    ["data/releases/0.5.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.5.0"]],
    ["data/releases/0.4.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.4.0"]],
    ["data/releases/0.3.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.3.0"]],
    ["data/releases/0.2.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.2.0"]],
    ["data/releases/0.1.0/graph.ttl", ["scripts/export-rdf.mjs", "data/releases/0.1.0"]],
    ["data/releases/0.1.0/graph.nt", ["scripts/export-rdf.mjs", "data/releases/0.1.0", "--format", "ntriples"]],
    ["vocabulary.ttl", ["scripts/export-rdf.mjs", "--vocabulary"]],
    ["examples/pfannkuchen.ttl", ["fixtures/pfannkuchen/run.ts"]],
  ])("includes %s exactly as its command writes it", (file, command) => {
    expect(page(file)).toBe(execFileSync(process.execPath, command, {
      cwd: new URL("..", import.meta.url), encoding: "utf8", maxBuffer: 8 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
    }));
  });
  it("ships the ELI markers from 0.3.0 onward byte for byte and links them only there", () => {
    for (const version of ["0.3.0", "0.4.0", "0.5.0", "0.6.0", "0.7.0", "0.8.0"]) {
      expect(page(`data/releases/${version}/eli-markers.json`)).toBe(readFileSync(new URL(`../data/releases/${version}/eli-markers.json`, import.meta.url), "utf8"));
      expect(page(`data/releases/${version}/index.html`)).toContain('href="./eli-markers.json"');
    }
    expect(page("data/releases/0.3.0/index.html")).not.toContain("Im Explorer öffnen");
    expect(page("data/releases/0.2.0/index.html")).not.toContain("eli-markers");
    expect(page("data/releases/0.2.0/index.html")).not.toContain("Im Explorer öffnen");
    expect(page("data/releases/0.1.0/index.html")).toContain('href="../../../explorer/?release=0.1.0"');
  });
  it("includes the SHACL rules and links all RDF files from the release page", () => {
    const release = "data/releases/0.1.0";
    for (const name of ["release", "votes"]) {
      expect(page(`shapes/${name}.shapes.ttl`)).toBe(readFileSync(new URL(`../schemas/shacl/${name}.shapes.ttl`, import.meta.url), "utf8"));
    }
    const landing = page(`${release}/index.html`);
    for (const href of ["./graph.ttl", "./graph.nt", "../../../vocabulary.ttl", "../../../shapes/release.shapes.ttl"]) expect(landing).toContain(`href="${href}"`);
  });
  it("ships the licences of the bundled libraries", () => {
    const file = readdirSync(join(out, "assets")).find((f) => f.startsWith("third-party-licenses"));
    const text = readFileSync(join(out, "assets", file), "utf8");
    for (const library of ["cytoscape", "cytoscape-fcose", "cose-base", "layout-base", "preact"]) expect(text).toContain(`== ${library}`);
  });
  it("emits the static walkthrough vote file and standard exports", () => {
    for (const file of [
      "synthetische-stimmen.json",
      "durchlauf-herkunft.ttl",
      "durchlauf-graph.json",
      "durchlauf-graph.ttl",
      "durchlauf-graph.nt",
      "durchlauf-skos.ttl",
      "durchlauf-graph.cypher",
      "durchlauf-verbindungen.csv",
      "durchlauf-zuordnungen.tsv",
      "durchlauf-cpsv.ttl",
      "durchlauf-cccev.ttl",
      "durchlauf-dcat.jsonld",
      "durchlauf-schema-org.jsonld",
      "durchlauf-eli-diff.json",
      "synthetisches-beispiel.lrml.xml",
    ]) {
      expect(existsSync(join(out, "examples", "walkthrough", file)), file).toBe(true);
    }
    const votes = JSON.parse(page("examples/walkthrough/synthetische-stimmen.json"));
    expect(votes).toHaveLength(34);
  });
});
