import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App, routeFromHash } from "../src/App.js";

const textOf = (html: string) => html.replace(/<[^>]+>/g, " ");

describe("routing", () => {
  it("maps the hash to a page and falls back to the start page", () => {
    expect(routeFromHash("#paket")).toBe("paket");
    expect(routeFromHash("")).toBe("start");
    expect(routeFromHash("#unbekannt")).toBe("start");
    expect(routeFromHash("#paket&norm=x")).toBe("paket");
    expect(routeFromHash("#paketx")).toBe("start");
  });
});

describe("start page", () => {
  const html = renderToString(<App initialRoute="start" />);
  const text = textOf(html);

  it("shows the title and the demo label", () => {
    expect(html).toMatch(/<h1[^>]*>Mapping the Law<\/h1>/);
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

  it("offers the graph and the form first", () => {
    expect(html).toMatch(/href="\.\/explorer\/"[^>]*>\s*Graph ansehen/);
    expect(html).toMatch(/href="#paket&(amp;)?formular"[^>]*>\s*Formular ausprobieren/);
  });

  it("links to the review package", () => {
    expect(html).toContain('href="#paket"');
  });

  it("does not claim that every relation already names its source", () => {
    expect(text).not.toContain("Jede Verbindung nennt ihre Fundstelle");
  });
});

describe("every page", () => {
  for (const route of ["start", "paket", "fim"] as const) {
    it(`carries the notice and no promise words (${route})`, () => {
      const text = textOf(renderToString(<App initialRoute={route} />));
      expect(text).toContain("keine Rechtsberatung im Einzelfall");
      expect(text).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
    });
  }
});
