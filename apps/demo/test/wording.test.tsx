import { assertKeinVersprechen } from "@mappingthelaw/core";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App } from "../src/App.js";
import { DiagramView } from "../src/diagram/DiagramView.js";
import { PackageView } from "../src/package/PackageView.js";
import { StandardsPage } from "../src/StandardsPage.js";
import { sample } from "../src/sample/index.js";

const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

// Every text the demo shows passes the core's promise-word check.
describe("demo wording", () => {
  const pages = {
    start: renderToString(<App initialRoute="start" />),
    "package, every relation opened": renderToString(
      <PackageView sample={sample} initiallyOpen={sample.relations.map((r) => r.id)} />,
    ),
    diagram: renderToString(<DiagramView sample={sample} />),
    standards: renderToString(<StandardsPage />),
    "standards walkthrough": renderToString(<StandardsPage page="durchlauf" />),
    "standards s4": renderToString(<StandardsPage page="s4" />),
    "standards s9": renderToString(<StandardsPage page="s9" />),
    "standards s10": renderToString(<StandardsPage page="s10" />),
    "standards s11": renderToString(<StandardsPage page="s11" />),
    "standards s12": renderToString(<StandardsPage page="s12" />),
    "standards s14": renderToString(<StandardsPage page="s14" />),
  };

  for (const [name, html] of Object.entries(pages)) {
    it(`makes no promises: ${name}`, () => {
      expect(() => assertKeinVersprechen(textOf(html))).not.toThrow();
    });
  }
});
