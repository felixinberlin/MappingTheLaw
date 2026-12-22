// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { fictionalJobcenter, practiceChecklist } from "../src/fictional.ts";
import { readRelease } from "../src/release.ts";
import { renderReference } from "../src/render.ts";

describe("Statische Referenzanwendung", () => {
  it("derives the confirmation of a fictional Jobcenter rule from simulated votes", () => {
    expect(fictionalJobcenter()).toMatchObject({
      approvals: 3,
      canAnswer: true,
      expertDecision: { abstain: false },
      citations: [{ fundstelle: "Fiktiver Übungsablauf, Schritt 1" }],
    });
  });

  it("asks for what is still missing in the invented rule, the most decisive first", () => {
    expect(practiceChecklist()).toEqual({
      given: ["Deckblatt „Nur Übung“"],
      result: "unknown",
      questions: [
        { label: "Abgabedatum", decides: "result" },
        { label: "Unterschrift", decides: "part", part: "Unterschrift oder Stempel" },
        { label: "Stempel", decides: "part", part: "Unterschrift oder Stempel" },
      ],
    });
  });

  it("shows the abstention, citations and clearly labelled test data in the offline document", () => {
    const page = renderReference(readRelease(), "body { color: black }");
    const [releaseSection, exampleSection] = page.split('<aside class="example"');

    expect(releaseSection).toContain("Antwort bleibt offen");
    expect(releaseSection).toContain("unabhängige Sozialberatungsstelle");
    expect(releaseSection?.match(/Fachprüfung offen/g)).toHaveLength(2);
    expect(releaseSection).toContain("§ 66 Abs. 1, 3 SGB I");
    expect(releaseSection).toContain("Neuerer Quellenstand im Release");
    expect(releaseSection).not.toContain("Fachlich bestätigt");
    expect(releaseSection).not.toContain("Übungsnachweis");
    expect(exampleSection).toContain("Testdaten");
    expect(exampleSection).toContain("Übungsfall im Jobcenter");
    expect(exampleSection).toContain("Fiktives Jobcenter");
    expect(exampleSection).toContain("Fachlich bestätigt");
    expect(exampleSection).toContain("Die Abgabe eines Übungsnachweises setzt ein Deckblatt mit der Aufschrift „Nur Übung“ voraus.");
    expect(releaseSection).not.toContain("Noch zu klären");
    expect(exampleSection).toContain("Was für den Übungsnachweis noch fehlt");
    expect(exampleSection).toContain("Ergebnis: <strong>offen</strong>");
    expect(exampleSection).toMatch(/<li>Abgabedatum<span>Diese Angabe kann allein das Ergebnis entscheiden\.<\/span><\/li><li>Unterschrift<span>Diese Angabe kann „Unterschrift oder Stempel“ entscheiden\.<\/span>/);
    expect(page).toContain("<style>body { color: black }</style>");
    expect(page).not.toMatch(/<(script|link|iframe)\b/i);
  });

  it("lists every section of the site menu, in the demo's order", () => {
    const page = renderReference(readRelease(), "", { siteNavigation: true });
    const menu = page.match(/<nav class="site-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    expect([...menu.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(([, href, label]) => [href, label])).toEqual([
      ["../#paket", "Verbindungen"],
      ["../#beziehungsarten", "Beziehungsarten"],
      ["../#diagramm", "Diagramm"],
      ["../explorer/", "Graph"],
      ["../#fim", "FIM"],
      ["./", "Referenzanwendung"],
      ["../#standards", "Standards"],
    ]);
  });
});
