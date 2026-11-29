// SPDX-License-Identifier: Apache-2.0
import type { ViewEdge, ViewNode } from "@mappingthelaw/graph-model";
import { renderToString } from "preact-render-to-string";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  germanText, GRAPH_TEXT_KEYS, GraphAccessibleList, GraphFilters, GraphStatusBar, GraphStepper, GraphTextContext,
  GraphWorkspace, nextIndex, useGraphView, type GraphText, type GraphViewOptions,
} from "../src/index.js";

const node = (kind: string, id: string, label = id): ViewNode => ({ kind, id, label, definition: null });
const edge = (subject: ViewNode, predicate: string, object: ViewNode): ViewEdge => ({
  taskKey: `${subject.id}|${predicate}|${object.id}`, subject, object, predicate, validity: "agreed",
  applicability: { mode: "atemporal", from: null, until: null }, humanReviewed: false, truth: null,
});
const a = node("concept", "A", "Antrag"), b = node("concept", "B", "Bescheid"), law = node("norm", "sgb1_16", "§ 16 SGB I");
const edges = [edge(a, "triggers", b), edge(a, "governed_by", law)];

function Screen(options: Partial<GraphViewOptions<ViewEdge>>) {
  const state = useGraphView({ edges, predicates: ["governed_by", "triggers"], ...options });
  return (
    <>
      <GraphFilters state={state}><p>Eigener Filter</p></GraphFilters>
      <GraphStatusBar state={state} />
      <GraphStepper state={state} />
      <GraphWorkspace state={state} nodeDetails={(n) => `Details ${n.id}`} edgeDetails={(e) => `Details ${e.taskKey}`} hint="Hinweis" />
      <GraphAccessibleList state={state} />
    </>
  );
}
const at = (hash: string, options: Partial<GraphViewOptions<ViewEdge>> = {}) => {
  vi.stubGlobal("location", { hash });
  return renderToString(<Screen {...options} />);
};
afterEach(() => vi.unstubAllGlobals());

describe("graph screen", () => {
  it("shows counts, the application's filter and hint, and every node and relation as a button", () => {
    const html = at("");
    for (const part of ["3 Knoten · 2 Beziehungen", "Eigener Filter", "Hinweis", "Geregelt durch"]) expect(html).toContain(part);
    const list = html.slice(html.indexOf("mtl-graph-accessible"));
    expect(list.match(/<button/g)).toHaveLength(5);
  });
  it("opens a concept from its link, with the application's details and its connections", () => {
    const html = at("#concept=A");
    expect(html).toContain("Details A");
    expect(html).toContain("2 direkte Verbindungen");
  });
  it("opens a relation from its link and keeps its type as the filter", () => {
    const html = at("#relation=A%7Ctriggers%7CB&type=triggers");
    expect(html).toContain("Details A|triggers|B");
    expect(html).toContain("1 von 1");
    expect(html).toContain("2 Knoten · 1 Beziehungen");
  });
  it("says that a linked concept is missing instead of inventing it", () => {
    expect(at("#concept=UNKNOWN")).toContain("nicht im aktuellen Graph enthalten");
  });
  it("opens a node without statements, and follows a redirect", () => {
    const lone = node("concept", "LONE");
    expect(at("#concept=LONE", { findNode: (key) => (key === "concept:LONE" ? lone : undefined) })).toContain("Details LONE");
    expect(at("#concept=OLD", { resolveSelection: (s) => (s ? { kind: "node", id: "concept:B" } : s) })).toContain("Details B");
  });
  it("leaves out the date where there is nothing to filter by", () => {
    expect(at("")).toContain('type="date"');
    expect(at("", { dateFilter: false })).not.toContain('type="date"');
  });
  it("shows an application's own texts", () => {
    vi.stubGlobal("location", { hash: "" });
    const own: GraphText = (key) => `[${key}]`;
    const html = renderToString(<GraphTextContext.Provider value={own}><Screen /></GraphTextContext.Provider>);
    expect(html).toContain("[predicateNames.triggers]");
    expect(html).not.toContain("Beziehungsart");
  });
});

describe("German text", () => {
  it("has every key and fills in values", () => {
    for (const key of GRAPH_TEXT_KEYS) expect(germanText(key as never), key).not.toBe(key);
    expect(germanText("position", { index: 2, total: 5 })).toBe("2 von 5");
  });
  it("shows names the list does not have as they are, also names like built-in properties", () => {
    expect(germanText("groups.SGB II")).toBe("SGB II");
    expect(germanText("predicateNames.constructor")).toBe("constructor");
  });
});

it("steps around both ends of the list", () => {
  expect([nextIndex(-1, 1, 3), nextIndex(-1, -1, 3), nextIndex(2, 1, 3), nextIndex(0, -1, 3)]).toEqual([0, 2, 0, 2]);
});
