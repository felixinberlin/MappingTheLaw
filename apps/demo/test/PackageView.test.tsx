import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { modelsDisagree, reviewOrder } from "@mappingthelaw/package-text";
import { PackageView } from "../src/package/PackageView.js";
import { sample } from "../src/sample/index.js";

const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const ordered = reviewOrder(sample);
const first = ordered[0]!;

describe("package list", () => {
  const html = renderToString(<PackageView sample={sample} />);
  const text = textOf(html);

  it("lists every relation as a collapsed disclosure button", () => {
    expect(html.match(/<li class="relation">/g)).toHaveLength(sample.relations.length);
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(sample.relations.length);
    expect(html).not.toContain('aria-expanded="true"');
  });

  it("names the package, its scope and the data date", () => {
    expect(text).toContain(`Prüfpaket „${sample.package}“`);
    expect(text).toContain("§§ 60–67 SGB I");
    expect(text).toContain("Datenstand 23.11.2026");
  });

  it("counts and flags the relations the models disagree on, and lists them first", () => {
    const disagreeing = sample.relations.filter((r) => modelsDisagree(r.modelAssessment)).length;
    expect(disagreeing).toBeGreaterThan(0);
    expect(text).toContain(`Bei ${disagreeing} von ${sample.relations.length} Verbindungen`);
    expect(html.match(/class="flag"/g)).toHaveLength(disagreeing);
    expect(modelsDisagree(first.modelAssessment)).toBe(true);
  });

  it("shows every expert status as open, with a text label next to the mark", () => {
    expect(html.match(/<span class="status-chip">/g)).toHaveLength(sample.relations.length);
    expect(text).not.toMatch(/fachlich bestätigt|strittig/);
  });

  it("labels the date field and leaves all dates unclassified until a date is selected", () => {
    expect(html).toContain('for="review-date"');
    expect(html).toContain('aria-describedby="date-review-note"');
    expect(html).not.toContain('class="date-status"');
  });

  it("keeps applicable, outside and unknown relations visible with distinct date labels", () => {
    const [openEnded, ...rest] = sample.relations.filter((r) => r.applicability.mode === "open_ended");
    const fixture = {
      ...sample,
      relations: [
        { ...openEnded!, applicability: { mode: "unspecified" } },
        ...rest,
        ...sample.relations.filter((r) => r.applicability.mode === "atemporal"),
      ],
    };
    const dated = renderToString(<PackageView sample={fixture} initialDate="2022-12-31" />);
    expect(dated.match(/class="date-status"/g)).toHaveLength(sample.relations.length);
    expect(textOf(dated)).toContain("17 im Zeitraum · 7 außerhalb · 1 unbekannt");
    expect(dated).toContain('class="date-status">Zeitraum unbekannt</span>');
    expect(dated).toContain('class="date-status">Außerhalb des Zeitraums</span>');
    expect(dated).toContain('class="date-status">Im Zeitraum</span>');
  });
});

describe("opened relation", () => {
  const html = renderToString(<PackageView sample={sample} initiallyOpen={[first.id]} />);
  const text = textOf(html);

  it("expands exactly the requested relation and links button and panel", () => {
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-controls="relation-1"');
    expect(html).toContain('id="relation-1"');
  });

  it("shows the facts in order: norms, recorded period, models, curation and expert status", () => {
    const panel = textOf(html.slice(html.indexOf('id="relation-1"')));
    const labels = ["Normen", "Erfasster Zeitraum", "Modelle", "Sichtung", "Fachstatus"];
    const positions = labels.map((label) => panel.indexOf(label));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("keeps model assessment and curation apart from expert review", () => {
    expect(text).toContain("(keine Fachprüfung)");
    expect(text).toContain("noch keine Stimmen von Fachleuten");
  });

  it("links norms to the official source and says that no own citation exists yet", () => {
    expect(html).toMatch(/href="https:\/\/www\.gesetze-im-internet\.de\/sgb_1\/__6[0-7]a?\.html"/);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(text).toContain("Kein geprüfter Beleg; die Prüfung steht aus.");
  });
});

describe("citations of a relation", () => {
  const cited = sample.relations.find((r) => r.evidence?.some((e) => e.kind === "model_cited"))!;
  const uncited = sample.relations.find((r) => !r.evidence?.some((e) => e.kind === "model_cited"))!;

  it("lists statutes models named for the relation, marked as not reviewed", () => {
    const text = textOf(renderToString(<PackageView sample={sample} initiallyOpen={[cited.id]} />));
    expect(text).toContain("Von Modellen für diese Verbindung genannt (keine Fachprüfung)");
    expect(text).toContain(cited.evidence!.find((e) => e.kind === "model_cited")!.fundstelle);
  });

  it("says plainly when no statute was named for the relation", () => {
    const text = textOf(renderToString(<PackageView sample={sample} initiallyOpen={[uncited.id]} />));
    expect(text).toContain("Für diese Verbindung ist keine Fundstelle genannt");
  });
});
