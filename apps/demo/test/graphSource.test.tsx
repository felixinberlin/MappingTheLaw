import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App } from "../src/App.js";
import { DIAGRAM_LIMIT, DiagramView } from "../src/diagram/DiagramView.js";
import { describeSource, exampleSource, loadGraphText, type GraphSource } from "@mappingthelaw/graph-loader";
import { sample } from "../src/sample/index.js";
import type { Sample } from "../src/sample/types.js";

const example = exampleSource(sample);
const snapshot = (id: string, statements: string[]) =>
  JSON.stringify({
    format: "semantic-graph-snapshot-v1",
    id,
    source: { file: "relations.json", sha256: "0".repeat(64), madeAt: "2026-11-23" },
    statements,
    notHeld: { unknownStatement: 0, unknownNode: 0, otherPredicate: 0 },
  });
const own: Sample = { ...structuredClone(sample), package: "Mein Graph", relations: sample.relations.slice(0, 5) };

describe("loading a graph file", () => {
  it("replaces the example with a valid graph package", () => {
    const result = loadGraphText(JSON.stringify(own), "mein-graph.json", example);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.source.kind).toBe("file");
    expect(result.source.graph.relations).toHaveLength(5);
    expect(describeSource(result.source)).toContain("Eigener Graph „Mein Graph“ aus mein-graph.json");
    expect(describeSource(result.source)).toContain("Datenstand 23.11.2026");
  });

  it("applies an edition to the loaded graph and counts statements it lacks", () => {
    const keep = sample.relations.slice(0, 3).map((r) => r.id);
    const result = loadGraphText(snapshot("fassung-a", [...keep, "not-in-graph"]), "fassung-a.snapshot.json", example);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.source.kind).toBe("edition");
    expect(result.source.graph.relations.map((r) => r.id)).toEqual(sample.relations.filter((r) => keep.includes(r.id)).map((r) => r.id));
    expect(result.source.notInGraph).toBe(1);
    expect(describeSource(result.source)).toContain("1 Aussagen der Fassung fehlen im Graphen");
  });

  it("applies a second edition to the full graph, never to the previous edition", () => {
    const first = loadGraphText(snapshot("fassung-a", [sample.relations[0]!.id]), "a.json", example);
    if (!first.ok) throw new Error("first edition failed");
    const second = loadGraphText(snapshot("fassung-b", sample.relations.slice(0, 4).map((r) => r.id)), "b.json", first.source);
    expect(second.ok && second.source.graph.relations).toHaveLength(4);
  });

  it.each([
    ["no JSON", "{ kaputt", /kein gültiges JSON/],
    ["a claimed expert status", JSON.stringify({ ...own, relations: [{ ...own.relations[0], expertStatus: "fachlich_bestaetigt" }] }), /expert status must be "offen"/],
    ["something else entirely", JSON.stringify({ hello: "world" }), /format: unexpected value/],
    ["a malformed edition", snapshot("Not A Slug", []), /snapshot id/],
  ])("refuses %s and explains why", (_, text, message) => {
    const result = loadGraphText(text, "datei.json", example);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join("\n")).toMatch(message);
  });

  it("caps a long list of problems", () => {
    const broken = { ...own, relations: own.relations.map((r) => ({ ...r, s: "UNKNOWN" })) };
    const many = { ...broken, relations: [...broken.relations, ...broken.relations.map((r, i) => ({ ...r, id: `x${i}` }))] };
    const result = loadGraphText(JSON.stringify(many), "datei.json", example);
    expect(!result.ok && result.problems.at(-1)).toMatch(/weitere Probleme/);
  });
});

describe("the demo with a loaded graph", () => {
  const loaded: GraphSource = { graph: own, base: own, kind: "file", fileName: "mein-graph.json" };

  it("shows the loader with the privacy notice on the start page", () => {
    const html = renderToString(<App initialRoute="start" />);
    expect(html).toContain("Eigenen Graphen laden");
    expect(html).toContain("Die Datei bleibt in Ihrem Browser. Nichts wird hochgeladen.");
    expect(html).toContain('type="file"');
  });

  it("shows the loaded graph in the list and offers to restore the example", () => {
    const html = renderToString(<App initialRoute="paket" initialSource={loaded} />);
    expect(html).toContain("Mein Graph");
    expect(html.match(/<li class="relation">/g)).toHaveLength(5);
    expect(html).toContain("Beispiel wiederherstellen");
  });

  it("asks before drawing a very large graph", () => {
    const relations = Array.from({ length: DIAGRAM_LIMIT + 1 }, (_, i) => ({ ...sample.relations[0]!, id: `big-${i}` }));
    const big: Sample = { ...sample, relations, normLinks: [] };
    const html = renderToString(<DiagramView sample={big} />);
    expect(html).toContain("Trotzdem anzeigen");
    expect(html).not.toContain('role="img"');
  });
});

describe("the whole graph from the release", () => {
  it("loads release 0.3.0 through the core and shows all its relations", async () => {
    const { release } = await import("@mappingthelaw/release-data");
    const source = await release.load();
    expect(source.kind).toBe("release");
    expect(source.graph.relations.length + source.graph.normLinks.length).toBe(666);
    expect(describeSource(source)).toContain("Gesamter Graph, Release 0.3.0");
  });

  it("offers the release on the start page", () => {
    expect(renderToString(<App initialRoute="start" />)).toContain("Gesamten Graphen laden (Release 0.3.0)");
  });
});
