// SPDX-License-Identifier: Apache-2.0
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App, routeFromHash } from "../src/App.js";
import { StandardsPage } from "../src/StandardsPage.js";
import { STANDARD_LAYERS } from "../src/standards/data.js";

const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("standards page", () => {
  const appHtml = renderToString(<App initialRoute="standards" />);
  const html = renderToString(<StandardsPage />);
  const text = textOf(html);

  it("has its own route and marks Standards in the navigation", () => {
    expect(routeFromHash("#standards")).toBe("standards");
    expect(appHtml).toMatch(/href="#standards"[^>]*aria-current="page"/);
    expect(appHtml).toContain("Standards und Anbindungen");
  });

  it("covers what we have, what is missing, evolution, proofs, and ecosystem connections", () => {
    for (const heading of [
      "Was wir heute schon haben",
      "Was noch fehlt und welche Grenzen gelten",
      "Ausbaupfad je Standard (4 Schichten)",
      "Konkrete Nachweise zum Nachprüfen",
      "Verbindungen zu anderen Systemen und Rechtsdatenbanken",
    ]) {
      expect(text).toContain(heading);
    }
  });

  it("lists all 14 standards with honest status labels and no promise or verified claims", () => {
    const ids = STANDARD_LAYERS.flatMap((layer) => layer.items.map((item) => item.id));
    expect(ids).toHaveLength(14);
    for (let i = 1; i <= 14; i += 1) {
      expect(ids).toContain(`S${i}`);
      expect(html).toContain(`<code>S${i}</code>`);
    }
    expect(text).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
  });

  it("includes concrete ELI, SGB II pilot, SSSOM, FIM, and reference links", () => {
    expect(html).toContain('href="./explorer/#norm=sgb2_59"');
    expect(html).toContain("art-z59.html");
    expect(text).toContain("71 SGB-II-Normen");
    expect(text).toContain("156 Artikel");
    expect(text).toContain("@mappingthelaw/term-links");
    expect(text).toContain("skos:closeMatch");
    expect(html).toContain('href="#fim"');
    expect(html).toContain('href="./reference/"');
  });

  it("names connected systems and legal databases without broken in-page anchors", () => {
    for (const target of [
      "Jobcenter-Hilfe",
      "Graph Studio",
      "NeuRIS",
      "Open Legal Data",
      "Law in Progress",
      "GovData",
      "FörderFunke",
      "OO-LD",
      "OpenFisca",
      "GETTSIM",
      "Zeitwerk",
    ]) {
      expect(text).toContain(target);
    }
    expect(html).not.toMatch(/href="#standards-/);
  });
});
