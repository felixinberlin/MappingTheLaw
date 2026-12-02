import { readFileSync } from "node:fs";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App } from "../src/App.js";
import { FimServices } from "../src/FimServices.js";

const { links } = JSON.parse(readFileSync(new URL("../../../data/links/fim-beispiele.json", import.meta.url), "utf8")) as
  { links: { name: string; url: string; norms: { normKey: string }[] }[] };
const release = new Set(JSON.parse(readFileSync(new URL("../../../data/releases/0.2.0/norms.json", import.meta.url), "utf8")).map((n: { key: string }) => n.key));

describe("FIM services at a norm of the graph", () => {
  it("shows every example at each of its norms, all of them in the release", () => {
    for (const link of links) for (const { normKey } of link.norms) {
      expect(release.has(normKey), normKey).toBe(true);
      const html = renderToString(<FimServices normKey={normKey} pageUrl="../#fim" />);
      expect(html).toContain(link.name);
      expect(html).toContain(`href="${link.url}"`);
      expect(html).toContain('href="../#fim"');
    }
  });
  it("says that it is a statement by FIM and no relation, review or entitlement", () => {
    const text = renderToString(<FimServices normKey="sgb1_60" />).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toContain("Grundsicherungsgeld Änderung");
    expect(text).toMatch(/abgerufen am .*2026\. Keine Verbindung im Graphen, keine Fachprüfung und kein Hinweis auf einen Anspruch/);
    expect(text).not.toContain("zusammenpassen");
  });
  it("shows nothing for other norms, also no \"no service\"", () => {
    expect(renderToString(<FimServices normKey="sgb1_66" pageUrl="../#fim" />)).toBe("");
  });
  it("links the FIM page in the menu of the shared site", () => {
    expect(renderToString(<App demoUrl="../" />)).toContain('href="../#fim"');
    expect(renderToString(<App />)).not.toContain("#fim");
  });
});
