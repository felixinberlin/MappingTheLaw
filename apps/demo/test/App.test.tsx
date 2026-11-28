import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App } from "../src/App.js";

const html = renderToString(<App />);
const text = html.replace(/<[^>]+>/g, " ");

describe("demo start screen", () => {
  it("shows the title and the demo label", () => {
    expect(html).toContain("<h1>Mapping the Law</h1>");
    expect(text).toContain("Demo");
  });

  it("explains the four review steps in order", () => {
    const steps = ["Prüfpaket öffnen", "Eine Verbindung lesen", "Einschätzen", "Veröffentlichen"];
    const positions = steps.map((step) => text.indexOf(step));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("says that no expert has reviewed the graph yet", () => {
    expect(text).toContain("Fachleute haben ihn noch nicht geprüft");
  });

  it("carries the general-information notice", () => {
    expect(text).toContain("keine Rechtsberatung im Einzelfall");
  });

  it("uses no promise words", () => {
    expect(text).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
  });
});
