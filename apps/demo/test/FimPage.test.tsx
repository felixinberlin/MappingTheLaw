import { readFileSync } from "node:fs";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App, routeFromHash } from "../src/App.js";
import { FimPage } from "../src/fim/FimPage.js";
import { FIM_EXAMPLES, fimService } from "../src/fim/examples.js";

const read = (name: string) => JSON.parse(readFileSync(new URL(`../../../data/releases/0.1.0/${name}`, import.meta.url), "utf8"));
const concepts = new Map<string, string>(read("concepts.json").map((c: { id: string; label: string }) => [c.id, c.label]));
const norms = new Map<string, string>(read("norms.json").map((n: { key: string; fundstelle: string }) => [n.key, n.fundstelle]));
const status = new Map<string, string>(read("expert-status.json").map((s: { relationId: string; status: string }) => [s.relationId, s.status]));
const relations: { id: string; s: string; p: string; o: string }[] = read("relations.json");

describe("FIM examples", () => {
  it.each(FIM_EXAMPLES)("$title says only what release 0.1.0 says", (example) => {
    expect(example.citation).toBe(norms.get(example.normKey));
    const governed = relations.filter((r) => r.p === "governed_by" && r.o === `norm:${example.normKey}`);
    expect(governed).toHaveLength(example.conceptCount);
    for (const { id, label } of example.concepts) {
      expect(label).toBe(concepts.get(id));
      const relation = governed.find((r) => r.s === `concept:${id}`);
      expect(relation && status.get(relation.id), id).toBe("offen");
    }
  });
  it("uses every published service once, all with the status gold and named on its own", () => {
    const { links } = JSON.parse(readFileSync(new URL("../../../data/links/fim-beispiele.json", import.meta.url), "utf8"));
    expect(FIM_EXAMPLES.map((e) => e.id).sort()).toEqual(links.map((l: { key: string }) => l.key));
    for (const example of FIM_EXAMPLES) {
      const service = fimService(example);
      expect(service.releaseStatus).toBe(6);
      expect(service.norms.find((n) => n.normKey === example.normKey)?.inRange).toBe(false);
    }
  });
});

describe("FIM page", () => {
  const html = renderToString(<App initialRoute="fim" />) + renderToString(<FimPage />);
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  it("has its own address and is marked in the navigation", () => {
    expect(routeFromHash("#fim")).toBe("fim");
    expect(html).toMatch(/href="#fim"[^>]*aria-current="page"/);
  });
  it("starts with the paragraph that is also in the small example, with working links", () => {
    expect(text).toContain("Grundsicherungsgeld Änderung");
    expect(html).toContain('href="./explorer/#norm=sgb1_60"');
    expect(html).toContain('href="./explorer/#concept=CONCEPT_MITWIRKUNGSPFLICHT"');
    expect(html).toContain('href="https://fimportal.de/leistung-steckbriefe/99107108011000"');
    expect(html).toMatch(/href="#paket&(amp;)?norm=/);
  });
  it("opens the graph at the norm of the example, not just anywhere", () => {
    expect(html).toMatch(/class="button" href="\.\/explorer\/#norm=sgb1_60&(?:amp;)?fim=1"[^>]*>§ 60 Abs\. 1 SGB I im Graphen ansehen/);
    expect(html).not.toMatch(/class="button" href="\.\/explorer\/"/);
  });
  it("keeps the graph's relation and the statement of FIM apart", () => {
    expect(text).toContain("ist geregelt in Fachstatus: offen");
    expect(text).toContain("Rechtsgrundlage laut FIM");
    expect(text).toContain("nicht, dass jemand Anspruch");
  });
  it("shows how to work locally, and who may load data from the portal", () => {
    for (const command of ["norms", "show", "codelist", "check", "services", "link"]) expect(text).toContain(`npm run fim -- ${command}`);
    expect(text).toContain("Die 186 Normen des Graphen sind bei der Installation schon dabei");
    expect(text).toContain("nicht KI-Agenten");
    expect(text).not.toContain("unser Programm rufen nichts aus FIM ab");
  });
  it("explains why there are only examples, without calling reuse forbidden or allowed", () => {
    expect(text).toContain("Warum nur Beispiele");
    expect(text).toContain("keine Lizenz gefunden");
    expect(text).toContain("Das heißt nicht, dass die Weitergabe verboten ist");
    expect(text).toContain("CC BY 4.0 gilt für diese Angaben nicht");
  });
});
