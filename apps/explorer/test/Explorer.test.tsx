import { release } from "@mappingthelaw/release-data";
import { assertKeinVersprechen } from "@mappingthelaw/core";
import { renderToString } from "preact-render-to-string";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { GraphPackage } from "@mappingthelaw/core";
import { App } from "../src/App.js";
import { Explorer, explorerText } from "../src/Explorer.js";

let graph: GraphPackage;
beforeAll(async () => { graph = (await release.load()).graph; });
afterEach(() => vi.unstubAllGlobals());

const at = (hash: string) => {
  vi.stubGlobal("location", { hash });
  return renderToString(<Explorer graph={graph} />).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
};

describe("explorer", () => {
  it("shows the whole release", () => {
    expect(at("")).toContain(`${graph.concepts.length + graph.norms.length} Knoten · 666 Beziehungen`);
  });
  it("opens every kind of statement from its link, with separate rows for models and experts", () => {
    const relation = at(`#relation=${encodeURIComponent(graph.relations[0]!.id)}`);
    for (const part of ["(keine Fachprüfung)", "noch keine Stimmen von Fachleuten", "Diese Verbindung einschätzen"]) expect(relation).toContain(part);
    const link = at(`#relation=${encodeURIComponent(graph.normLinks[0]!.id)}`);
    for (const part of ["(keine Fachprüfung)", "noch keine Stimmen von Fachleuten", "noch kein Formular"]) expect(link).toContain(part);
    expect(link).not.toContain("Diese Verbindung einschätzen");
  });
  it("opens a concept and a norm from their links", () => {
    expect(at(`#concept=${encodeURIComponent(graph.concepts[0]!.id)}`)).toContain("direkte Verbindungen");
    expect(at(`#norm=${encodeURIComponent(graph.norms.find((n) => n.url)!.paragraph)}`)).toContain("Amtlicher Text");
  });
  it("explains lines by the recorded period, not as agreement", () => {
    expect(at("")).toContain("Zeitraum nicht erfasst");
    expect(at("")).not.toContain("Geltung vereinbart");
    expect(explorerText("groups.OTHER")).toBe("Ohne zugeordnete Norm");
  });
  it("promises nothing in its own texts", () => {
    const frame = renderToString(<App />).replace(/<[^>]+>/g, " ");
    expect(frame).toContain("Fachleute haben ihn noch");
    expect(() => assertKeinVersprechen(frame)).not.toThrow();
  });
});
