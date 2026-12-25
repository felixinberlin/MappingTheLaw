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
    expect(at("")).toContain(`${graph.concepts.length + graph.norms.length} Knoten · 838 Beziehungen`);
  });
  it("opens every kind of statement from its link, with separate rows for models and experts", () => {
    const relation = at(`#relation=${encodeURIComponent(graph.relations[0]!.id)}`);
    for (const part of ["(keine Fachprüfung)", "noch keine Stimmen von Fachleuten", "Diese Verbindung einschätzen"]) expect(relation).toContain(part);
    const link = at(`#relation=${encodeURIComponent(graph.normLinks[0]!.id)}`);
    for (const part of ["(keine Fachprüfung)", "noch keine Stimmen von Fachleuten", "noch kein Formular"]) expect(link).toContain(part);
    expect(link).not.toContain("Diese Verbindung einschätzen");
  });
  it("shows where a later round did not fully support a relation", () => {
    const doubted = graph.relations.filter((r) => r.modelAssessment.later);
    expect(doubted).toHaveLength(16);
    for (const { id, modelAssessment: { later } } of doubted) {
      const round = later!.round.replace("pruefrunde-", "");
      expect(at(`#relation=${encodeURIComponent(id)}`)).toContain(`Runde ${round}: ${later!.agree} von ${later!.asked} Prüfern für diese Verbindung`);
    }
    expect(at(`#relation=${encodeURIComponent(graph.relations.find((r) => !r.modelAssessment.later)!.id)}`)).not.toContain("Prüfern für diese Verbindung");
  });
  it("separates exceptions from support on every relation that has them", { timeout: 15_000 }, () => {
    const limited = graph.relations.filter((r) => r.evidence?.some((e) => e.kind === "authored" && /^[^„]+: „/.test(e.note ?? "")));
    expect(limited).toHaveLength(51);
    for (const { id, evidence } of limited) {
      const text = at(`#relation=${encodeURIComponent(id)}`);
      const [support, limits] = [text.slice(0, text.indexOf("Ausnahmen und Sonderregeln")), text.slice(text.indexOf("Ausnahmen und Sonderregeln"))];
      expect(text, id).toContain("Ausnahmen und Sonderregeln");
      for (const e of evidence!.filter((x) => /^[^„]+: „/.test(x.note ?? ""))) {
        const note = e.note!.replace(/\s+/g, " ");
        expect(limits, id).toContain(note);
        expect(support, id).not.toContain(note);
      }
    }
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
