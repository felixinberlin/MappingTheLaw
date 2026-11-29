import { existsSync } from "node:fs";
import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { PackageView } from "../src/package/PackageView.js";
import { sample } from "../src/sample/index.js";
import { GUIDE_URL, VotePanel } from "@mappingthelaw/vote-form";

const rel = sample.relations[0]!;
const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("vote panel", () => {
  it("is offered on every opened relation, closed at first", () => {
    const html = renderToString(<PackageView sample={sample} initiallyOpen={[rel.id]} />);
    expect(html).toContain("Diese Verbindung einschätzen");
    expect(html).not.toContain("<form");
  });

  it("shows every field, the statement and the way out", () => {
    const html = renderToString(<VotePanel rel={rel} idPrefix="t" initiallyOpen />);
    const text = textOf(html);
    for (const label of ["Pseudonym", "Stimmt so", "Stimmt nur eingeschränkt", "Stimmt nicht", "Andere Beziehung", "Fundstelle", "Quellenstand", "Anmerkung", "Sicherheit", "Stimme erzeugen", "Nicht mein Fachgebiet"]) {
      expect(text).toContain(label);
    }
    expect(text).toContain("keine Rechtsberatung im Einzelfall");
    expect(text).toContain("Es wird nichts gesendet");
  });

  it("links the reviewer guide without losing the form", () => {
    const html = renderToString(<VotePanel rel={rel} idPrefix="t" initiallyOpen />);
    expect(html).toContain(`href="${GUIDE_URL}" target="_blank" rel="noopener noreferrer"`);
    const path = GUIDE_URL.split("/blob/main/")[1]!;
    expect(existsSync(new URL(`../../../${path}`, import.meta.url))).toBe(true);
  });

  it("says that real votes are not accepted yet", () => {
    const text = textOf(renderToString(<VotePanel rel={rel} idPrefix="t" initiallyOpen />));
    expect(text).toContain("Echte Stimmen nimmt das Projekt noch nicht an");
  });

  it("labels every input", () => {
    const html = renderToString(<VotePanel rel={rel} idPrefix="t" initiallyOpen />);
    for (const field of ["t-expert", "t-fundstelle", "t-quellenstand", "t-comment", "t-confidence"]) {
      expect(html).toContain(`for="${field}"`);
      expect(html).toContain(`id="${field}"`);
    }
  });
});
