// SPDX-License-Identifier: Apache-2.0
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App, routeFromHash } from "../src/App.js";
import { releaseToJsonLd } from "@mappingthelaw/open-data";
import { readExportRelease } from "../../../scripts/read-export-release.ts";
import { StandardsPage } from "../src/StandardsPage.js";
import sparqlManifest from "../../../queries/expected-0.1.0.json";
import { standardsExports } from "../../../fixtures/synthetic-standards/exports.ts";
import walkthrough from "virtual:synthetic-walkthrough";
import { STANDARD_LAYERS } from "../src/standards/data.js";
import { toTurtle } from "@mappingthelaw/rdf";
import { releaseToRdf } from "@mappingthelaw/release-rdf";
import { findPancakes } from "../src/standards/pancakes.js";
import { rdfExample } from "../src/standards/rdfExcerpt.js";
import { jsonExample } from "../src/standards/jsonExample.js";
import { exampleReleasePath } from "../src/standards/releaseLinks.js";
import { standardsPageFromHash } from "../src/standards/routes.js";

const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("standards pages", () => {
  const overview = renderToString(<StandardsPage />);

  it("links from the overview to all 15 educational pages", () => {
    const app = renderToString(<App initialRoute="standards" />);
    expect(app).toMatch(/href="#standards"[^>]*aria-current="page"/);
    expect(routeFromHash("#standards")).toBe("standards");
    const items = STANDARD_LAYERS.flatMap(layer => layer.items);
    expect(items).toHaveLength(15);
    for (const { id, name } of items) {
      const page = id.toLowerCase();
      const hash = `#standards/${page}`;
      expect(overview).toContain(`href="${hash}"`);
      expect(routeFromHash(hash)).toBe("standards");
      expect(standardsPageFromHash(hash)).toBe(page);
      const html = renderToString(<StandardsPage page={page} />);
      const text = textOf(html);
      for (const heading of [name, "Ein Beispiel", "Ohne Standard", "Mit Standard", "Andere Projekte", "Stand im Projekt", "Weiterlesen"]) {
        expect(text.replaceAll("&amp;", "&")).toContain(heading);
      }
      expect(html).toContain('href="#standards"');
      expect(text).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
    }
    expect(overview).not.toContain("Geänderte Relation");
    expect(routeFromHash("#standards/s16")).toBe("start");
  });

  it("leads from RUML to the norm used in the offline edition example", () => {
    const page = renderToString(<StandardsPage page="s15" />);
    expect(page).toContain('href="./explorer/#norm=sgb2_7"');
    expect(textOf(page)).toContain("RUML-Pfade einblenden");
    expect(page).not.toContain('href="#standards/durchlauf"');
  });

  it("labels published examples and completed example or pilot checks", () => {
    for (const [page, label] of [
      ["s1", "Beispiele veröffentlicht"],
      ["s2", "Beispiel unabhängig geprüft"],
      ["s4", "Offline-Pilot geprüft"],
      ["s9", "Beispiel unabhängig geprüft"],
      ["s7", "Unabhängig geprüft"],
      ["s8", "Unabhängig geprüft"],
      ["s10", "Beispiel unabhängig geprüft"],
      ["s11", "Unabhängig geprüft"],
      ["s12", "Lokal getestet"],
    ]) {
      expect(textOf(renderToString(<StandardsPage page={page} />))).toContain(label);
    }
  });

  it("links the three related standards to the same release and their own downloads", () => {
    for (const [page, file] of [
      ["s3", "data/releases/0.3.0/dataset.json"],
      ["s5", "data/releases/0.3.0/graph.json"],
      ["s13", "openapi.json"],
    ]) {
      const html = renderToString(<StandardsPage page={page} />);
      expect(html).toContain('href="./data/releases/0.3.0/"');
      expect(html).toContain('href="#standards/json"');
      expect(html).toContain(`href="./${file}"`);
      expect(textOf(html)).toContain("Unabhängig geprüft");
    }
  });

  it("explains the JSON standards with an unchanged excerpt of one exported relation", () => {
    const directory = new URL(`../../../${exampleReleasePath}/`, import.meta.url).pathname;
    const graph = releaseToJsonLd(readExportRelease(directory)) as { "@graph": Record<string, unknown>[] };
    const exported = graph["@graph"].find(node => node["@id"] === jsonExample["@id"]);
    for (const [key, value] of Object.entries(jsonExample)) expect(exported?.[key], key).toEqual(value);
    expect(routeFromHash("#standards/json")).toBe("standards");
    expect(standardsPageFromHash("#standards/json")).toBe("json");
    const html = renderToString(<StandardsPage page="json" />);
    for (const id of ["s3", "s5", "s13"]) expect(html).toContain(`href="#standards/${id}"`);
    expect(textOf(html)).toContain("Der Fachstatus ist offen.");
    expect(textOf(html)).toContain("eine Prüfung steht aus");
    expect(textOf(html)).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
  });

  it("shows an unchanged excerpt of graph.ttl and offers all RDF files", () => {
    const directory = new URL(`../../../${exampleReleasePath}/`, import.meta.url).pathname;
    expect(toTurtle(releaseToRdf(readExportRelease(directory)))).toContain(`\n${rdfExample}\n`);
    expect(rdfExample).toContain(jsonExample["@id"]);
    const html = renderToString(<StandardsPage page="s6" />);
    for (const file of ["data/releases/0.3.0/graph.ttl", "data/releases/0.3.0/graph.nt", "vocabulary.ttl"]) expect(html).toContain(`href="./${file}"`);
    expect(textOf(html)).toContain("offenen Fachstatus");
    expect(textOf(html)).toContain("RDF zeigt nicht, ob eine Verbindung fachlich stimmt");
    expect(textOf(html)).toContain("Unabhängig geprüft");
  });

  it("finds two separate pancakes for one word and never shows hidden labels", () => {
    expect(findPancakes("Pfannkuchen").map(m => m.notation)).toEqual(["P1", "P2"]);
    expect(findPancakes(" krapfen ").map(m => [m.notation, m.how])).toEqual([["P2", "bevorzugte Bezeichnung"]]);
    expect(findPancakes("Eierkuchen").map(m => [m.notation, m.how])).toEqual([["P1", "andere Bezeichnung"]]);
    expect(findPancakes("Pfankuchen").map(m => m.how)).toEqual(["verborgene Bezeichnung", "verborgene Bezeichnung"]);
    expect(JSON.stringify(findPancakes("Balliner"))).not.toContain("Balliner");
    for (const query of ["", "  ", "Torte"]) expect(findPancakes(query)).toEqual([]);
    const text = textOf(renderToString(<StandardsPage page="s6" />));
    for (const part of ["2 Treffer", "Das Beispiel ist erfunden", "Dasselbe Wort kann Verschiedenes bezeichnen", "nicht geheim"]) expect(text).toContain(part);
    expect(text).not.toContain("Balliner");
  });

  it("explains with the bouncer what SHACL can and cannot check", () => {
    const text = textOf(renderToString(<StandardsPage page="s7" />));
    for (const part of ["der Türsteher für Daten", "Pfannkuchenverordnung“ ist erfunden", "Kommt rein.", "Falsch, aber ordentlich",
      "kann trotzdem falsch sein", "ob ein eingetragener Fachstatus echt ist"]) expect(text).toContain(part);
  });

  it("shows the five verified SPARQL queries on S8 in sync with queries/expected-0.1.0.json", () => {
    const html = renderToString(<StandardsPage page="s8" />);
    const text = textOf(html);
    for (const part of [
      "Geprüfte SPARQL-Abfragen zu Release 0.1.0",
      "RDFLib 7.6.0",
      "Einen öffentlichen Abfragedienst gibt es nicht",
      "status-summary.rq",
      ...sparqlManifest.queries.map((q) => q.title),
    ]) {
      expect(text).toContain(part);
    }
    expect(html).toContain('href="./data/releases/0.1.0/"');
  });

  it("gives every download its own file name", () => {
    const found: string[] = [];
    for (const page of ["s3", "s5", "s6", "s7", "s13", "json"]) {
      const html = renderToString(<StandardsPage page={page} />);
      // Preact turns a bare `download` into the file name "true" in the browser.
      expect(html).not.toMatch(/\sdownload(?=[\s>])|download="(?:true)?"/);
      for (const [, href, name] of html.matchAll(/href="([^"]+)" download="([^"]+)"/g)) {
        expect(href!.endsWith(`/${name}`), href).toBe(true);
        found.push(name!);
      }
    }
    expect(found.sort()).toEqual(["dataset.json", "graph.json", "graph.nt", "graph.ttl", "openapi.json", "openapi.json", "pfannkuchen.ttl", "release.shapes.ttl", "vocabulary.ttl", "votes.shapes.ttl"]);
  });

  it("puts the real XML case and the three FIM examples on their own pages", () => {
    const eli = renderToString(<StandardsPage page="s4" />);
    expect(eli).toContain('href="./explorer/#norm=sgb2_59"');
    expect(eli).toContain("art-z59.html");
    expect(eli).toContain("71 SGB-II-Normen");
    expect(eli).toContain("156 Artikel");
    expect(renderToString(<StandardsPage page="s1" />)).toContain('href="#fim"');
  });

  it("puts each synthetic example and download on its corresponding page", () => {
    const { provenance, mappingsTsv } = standardsExports();
    const prov = renderToString(<StandardsPage page="s9" />);
    const sssom = renderToString(<StandardsPage page="s2" />);
    expect(prov).toContain("Alle Prüfungen und Abstimmungen sind simuliert.");
    expect(prov).toContain("Geänderte Relation");
    expect(textOf(prov)).toMatch(/Simulierter Fachstatus:\s+Offen/);
    expect(prov).toContain(encodeURIComponent(provenance));
    expect(prov).not.toContain(encodeURIComponent(mappingsTsv));
    expect(sssom).toContain("skos:closeMatch");
    expect(sssom).toContain("simuliert geprüft");
    expect(sssom).toContain(encodeURIComponent(mappingsTsv));
    expect(sssom).not.toContain(encodeURIComponent(provenance));
  });

  it("keeps open questions and linked projects one click from the overview", () => {
    expect(overview).toContain('href="#standards/projekte"');
    expect(routeFromHash("#standards/projekte")).toBe("standards");
    const projects = renderToString(<StandardsPage page="projekte" />);
    for (const text of ["Offene Fragen", "NeuRIS", "Open Legal Data",
      "Law in Progress", "GovData", "FörderFunke", "OO-LD", "OpenFisca", "GETTSIM", "Zeitwerk"]) {
      expect(projects).toContain(text);
    }
  });

  it("connects the synthetic walkthrough page with persona reasons and named downloads", () => {
    expect(overview).toContain('href="#standards/durchlauf"');
    expect(overview).not.toContain("Geänderte Relation");
    expect(routeFromHash("#standards/durchlauf")).toBe("standards");
    expect(standardsPageFromHash("#standards/durchlauf")).toBe("durchlauf");

    const html = renderToString(<StandardsPage page="durchlauf" />);
    const text = textOf(html);
    expect(text).toContain("34 Teststimmen");
    expect(text).toContain("Enthaltungsregel");
    expect(text).toContain("Persona Beratung");
    expect(text).toContain("Warum:");
    expect(text).toContain("unreviewed_requirement");
    expect(text).not.toMatch(/rechtssicher|garantiert|verifiziert/i);

    expect(html).not.toMatch(/\sdownload(?=[\s>])|download="(?:true)?"/);
    const downloads = [...html.matchAll(/href="([^"]+)" download="([^"]+)"/g)];
    expect(downloads.length).toBeGreaterThanOrEqual(15);
    for (const [, href, name] of downloads) {
      expect(href!.endsWith(`/${name}`), href).toBe(true);
    }

    // Check status filter button counts and verify all persona comments/reasons across all relations are wording-safe.
    expect(text).toContain(`Alle (${walkthrough.relations.length})`);
    expect(text).toContain(`Bestätigt (${walkthrough.statusCounts.fachlich_bestaetigt})`);
    expect(text).toContain(`Strittig (${walkthrough.statusCounts.strittig})`);
    expect(text).toContain(`Korrektur (${walkthrough.statusCounts.korrektur_vorgeschlagen})`);
    expect(text).toContain(`Abgelehnt (${walkthrough.statusCounts.fachlich_abgelehnt})`);
    expect(text).toContain(`Offen / Veraltet (${walkthrough.statusCounts.offen})`);

    for (const rel of walkthrough.relations) {
      expect(rel.abstainMessage).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
      for (const vote of rel.votes) {
        expect(vote.comment.trim().length).toBeGreaterThan(0);
        expect(vote.comment).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
      }
    }
  });

  it("shows walkthrough highlights and valid download filenames on s4, s9, s10, s11, s12, and s14", () => {
    for (const page of ["s4", "s9", "s10", "s11", "s12", "s14"]) {
      const html = renderToString(<StandardsPage page={page} />);
      expect(html).toContain('href="#standards/durchlauf"');
      expect(html).not.toMatch(/\sdownload(?=[\s>])|download="(?:true)?"/);
      for (const [, href, name] of html.matchAll(/href="([^"]+)" download="([^"]+)"/g)) {
        expect(href!.endsWith(`/${name}`), `${page}: ${href}`).toBe(true);
      }
      expect(textOf(html)).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
    }
  });
});
