// SPDX-License-Identifier: Apache-2.0
// The explorer in English (?lang=en): German data is marked as German, and the
// language switch keeps the current selection.
import type { GraphPackage } from "@mappingthelaw/core";
import { release } from "@mappingthelaw/release-data";
import { renderToString } from "preact-render-to-string";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const href = { value: "https://example.org/explorer/?lang=en" };
let graph: GraphPackage;
let language: typeof import("../src/language.js");
let Explorer: typeof import("../src/Explorer.js")["Explorer"];

beforeAll(async () => {
  vi.stubGlobal("window", {
    location: { get href() { return href.value; }, get search() { return new URL(href.value).search; } },
    localStorage: { getItem: () => null, setItem: () => undefined },
  });
  vi.resetModules();
  language = await import("../src/language.js");
  ({ Explorer } = await import("../src/Explorer.js"));
  graph = (await release.load()).graph;
});
afterAll(() => vi.unstubAllGlobals());

describe("English explorer", () => {
  it("speaks English and marks the German labels", () => {
    expect(language.isEnglish).toBe(true);
    vi.stubGlobal("location", { hash: "" });
    const html = renderToString(<Explorer graph={graph} />);
    const term = graph.concepts[0]!.label;
    expect(html).toContain("Select nodes and relations as a list");
    expect(html).toMatch(new RegExp(`<button type="button" lang="de">${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</button>`));
  });

  it("points the language switch at the current selection when it is used", () => {
    const link = { setAttribute: vi.fn() };
    href.value = "https://example.org/explorer/?lang=en#relation=abc";
    language.refreshLanguageHref({ currentTarget: link } as unknown as Event);
    expect(link.setAttribute).toHaveBeenCalledWith("href", "?lang=de#relation=abc");
  });

  it("names relation types no more firmly than their sentences", () => {
    const text = language.englishGraphText;
    expect(text("predicateNames.evidence_for")).toBe("Can prove");
    expect(text("predicateNames.exception_to")).toBe("Exception to");
  });
});
