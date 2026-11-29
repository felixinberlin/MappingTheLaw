import { exampleSource } from "@mappingthelaw/graph-loader";
import { graphLinks, relationsOfNorm } from "@mappingthelaw/graph-links";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App } from "../src/App.js";
import { PackageView } from "../src/package/PackageView.js";
import { sample } from "../src/sample/index.js";

const rel = sample.relations.find((r) => relationsOfNorm(sample, "SGB I § 66").includes(r))!;
const links = graphLinks(sample, "example");

describe("links into the graph", () => {
  it("stand at the relation, both concepts and its norms, each with its own name", () => {
    const html = renderToString(<PackageView sample={sample} initiallyOpen={[rel.id]} links={links} />);
    for (const hash of [links.relation(rel), links.concept(rel.s), links.concept(rel.o)]) expect(html).toContain(`href="./explorer/${hash}"`);
    expect(html).toContain("#norm=sgb1_66");
    const names = [...html.matchAll(/Im Graph ansehen<span class="visually-hidden">: (.*?)<\/span>/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(3);
    expect(names.every(Boolean)).toBe(true);
  });
  it("are left out where the graph does not show the data", () => {
    expect(renderToString(<PackageView sample={sample} initiallyOpen={[rel.id]} />)).not.toContain("Im Graph ansehen");
    for (const kind of ["file", "edition"] as const) {
      const html = renderToString(<App initialRoute="paket" initialSource={{ ...exampleSource(sample), kind, fileName: "x.json" }} />);
      expect(html).not.toContain("./explorer/#");
    }
  });
});

describe("opening the list from the graph", () => {
  it("opens the relation", () => {
    const html = renderToString(<PackageView sample={sample} target={{ relation: rel.id }} />);
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html).toContain("data-target");
  });
  it("shows the relations of a norm, and the way to all", () => {
    const html = renderToString(<PackageView sample={sample} target={{ norm: "SGB I § 66" }} />);
    expect(html.match(/class="relation"/g)).toHaveLength(relationsOfNorm(sample, "SGB I § 66").length);
    expect(html).toContain("Alle Verbindungen zeigen");
  });
  it("opens the form to try out", () => {
    expect(renderToString(<PackageView sample={sample} target={{ form: true }} />)).toContain('<form class="vote-form"');
  });
  it("says when there is nothing to show", () => {
    expect(renderToString(<PackageView sample={sample} target={{ relation: "x" }} />)).toContain("nicht enthalten");
    expect(renderToString(<PackageView sample={sample} target={{ norm: "x" }} />)).toContain("keine Verbindungen");
  });
});
