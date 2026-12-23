import { readFileSync } from "node:fs";
import { assertKeinVersprechen } from "@mappingthelaw/core";
import { modelsDisagree, PREDICATES, type KnownPredicate } from "@mappingthelaw/package-text";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it, vi } from "vitest";
import { App, routeFromHash } from "../src/App.js";
import { EXAMPLES, STORY } from "../src/relations/examples.js";
import { RelationsPage } from "../src/relations/RelationsPage.js";
import { relationTypeFromHash, relationTypeHash } from "../src/relations/routes.js";
import { relationStats } from "../src/relations/stats.js";
import { currentStats, readRelease } from "../src/relations/statsPlugin.js";
import { GROUPS, STORY_TEXTS } from "../src/relations/texts.js";
import { releaseVersion } from "../src/standards/releaseLinks.js";

const read = (version: string, name: string) => JSON.parse(readFileSync(new URL(`../../../data/releases/${version}/${name}.json`, import.meta.url), "utf8"));
const types = Object.keys(PREDICATES) as KnownPredicate[];
const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("numbers of the relations article", () => {
  const stats = currentStats();
  it("add up to the counts the release states about itself", () => {
    const { counts } = read(releaseVersion, "manifest");
    expect(stats.release).toBe(releaseVersion);
    expect([stats.relations, stats.concepts, stats.norms]).toEqual([counts.relations, counts.concepts, counts.norms]);
    expect(stats.types.reduce((sum, entry) => sum + entry.count, 0)).toBe(stats.relations);
    expect(stats.types.reduce((sum, entry) => sum + entry.first, 0)).toBe(stats.firstTotal);
    expect(stats.types.reduce((sum, entry) => sum + entry.disputed, 0)).toBe(stats.disputed);
    expect(stats.types.reduce((sum, entry) => sum + entry.quoted, 0)).toBe(stats.quoted);
    for (const entry of stats.types) expect(Object.values(entry.periods).reduce((a, b) => a + b), entry.type).toBe(entry.count);
  });
  it("account for every loose link of the first release", () => {
    const { total, kept, sharpened, dropped } = stats.loose;
    expect(total).toBe(stats.types.find((entry) => entry.type === "related_to")!.first);
    expect(kept + sharpened + dropped).toBe(total);
  });
  it("count a relation as disputed when a later round doubted it", () => {
    expect(stats.types.find((entry) => entry.type === "requires")!.disputed).toBe(11);
  });
  it("uses no example the models disagree on", () => {
    const assessments = new Map(readRelease(releaseVersion).modelAssessments.map((entry) => [entry.relationId, entry]));
    for (const [key, { id }] of Object.entries(stats.examples)) expect(modelsDisagree(assessments.get(id)!), key).toBe(false);
  });
  it("stop the build when an example or a description is missing", () => {
    const release = readRelease(releaseVersion);
    expect(() => relationStats(release, release, [["NICHT_DA", "requires", "BEWG_001"]])).toThrow(/does not have/);
    const strange = { ...release, relations: [{ ...release.relations[0]!, p: "neu" }] };
    expect(() => relationStats(strange, release, [])).toThrow(/without a description: neu/);
  });
});

describe("relations article", () => {
  const html = renderToString(<RelationsPage />);

  it("explains every type once, with an example wherever the release uses it", () => {
    expect(GROUPS.flatMap((group) => group.types).sort()).toEqual([...types].sort());
    for (const { type, count } of currentStats().types) {
      expect(html.split(`id="art-${type}"`), type).toHaveLength(2);
      expect(html, type).toContain(`href="${relationTypeHash(type).replace("&", "&amp;")}"`);
      expect(EXAMPLES.some(([, example]) => example === type), type).toBe(count > 0);
    }
  });
  it("says that a requirement is needed but not always enough, and where its exceptions stand", () => {
    const section = textOf(html.slice(html.indexOf('id="art-requires"'), html.indexOf('id="art-triggers"')));
    for (const part of ["Es reicht aber nicht immer allein", "braucht es alle", "„Ausnahmen und Sonderregeln“"]) expect(section).toContain(part);
  });
  it("tells the story with one sentence per relation", () => {
    expect(STORY_TEXTS).toHaveLength(STORY.length);
    expect(textOf(html)).toContain("in sieben Linien");
    expect(STORY).toHaveLength(7);
  });
  it("says that experts have not reviewed the relations", () => {
    const open = read(releaseVersion, "expert-status").filter((entry: { status: string }) => entry.status === "offen").length;
    expect(textOf(html)).toContain(`Bei ${open} von ${currentStats().relations} steht das Urteil von Fachleuten noch aus.`);
  });
  it("makes no promises", () => expect(() => assertKeinVersprechen(textOf(html))).not.toThrow());
  it("has an address for the page and for each type", () => {
    expect(routeFromHash("#beziehungsarten")).toBe("beziehungsarten");
    expect(renderToString(<App initialRoute="beziehungsarten" />)).toMatch(/href="#beziehungsarten"[^>]*aria-current="page"/);
    for (const type of types) {
      expect(routeFromHash(relationTypeHash(type))).toBe("beziehungsarten");
      expect(relationTypeFromHash(relationTypeHash(type))).toBe(type);
    }
    expect(relationTypeFromHash("#beziehungsarten&art=toString")).toBeUndefined();
    expect(relationTypeFromHash("#paket&art=requires")).toBeUndefined();
  });
  it("speaks English and marks the German terms", async () => {
    vi.resetModules();
    vi.stubGlobal("window", { location: { href: "https://example.invalid/?lang=en", search: "?lang=en", hash: "" }, localStorage: { getItem: () => null, setItem: () => undefined } });
    const { applyLanguage } = await import("@mappingthelaw/explorer/language");
    applyLanguage({ title: "", description: "" }); // as the site does before rendering
    const { RelationsPage: EnglishPage } = await import("../src/relations/RelationsPage.js");
    const english = renderToString(<EnglishPage />);
    vi.unstubAllGlobals();
    expect(textOf(english)).toContain("What the relations mean");
    expect(english).toContain('<span lang="de">Meldeversäumnis</span> <span class="predicate">requires</span>');
    expect(textOf(english.replace(/<(\w+) [^>]*lang="de"[^>]*>.*?<\/\1>/g, ""))).not.toMatch(/ (und|der|die|nicht|Verbindungen) /);
    expect(() => assertKeinVersprechen(textOf(english))).not.toThrow();
  });
});
