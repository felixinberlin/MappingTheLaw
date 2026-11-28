import { renderToString } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { App, routeFromHash } from "../src/App.js";
import { DiagramView } from "../src/diagram/DiagramView.js";
import { growthOrder, layoutDiagram } from "../src/diagram/layout.js";
import { sample } from "../src/sample/index.js";

const total = sample.relations.length + sample.normLinks.length;
const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

describe("diagram view", () => {
  it("is reachable by hash and from the package list", () => {
    expect(routeFromHash("#diagramm")).toBe("diagramm");
    expect(renderToString(<App initialRoute="paket" />)).toContain('href="#diagramm"');
  });

  it("shows the whole graph by default: one path per relation and norm link", () => {
    const html = renderToString(<DiagramView sample={sample} />);
    expect(count(html, /data-edge="/g)).toBe(total);
    expect(count(html, /data-node="/g)).toBe(sample.norms.length + sample.concepts.length);
    expect(html).toContain(`Schritt ${total} von ${total}`);
  });

  it("is an accessible image with title and description", () => {
    const html = renderToString(<DiagramView sample={sample} />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-labelledby="diagram-title diagram-desc"');
    expect(html).toMatch(/<title id="diagram-title">Mapping the Law · Prüfpaket/);
    expect(html).toMatch(/<desc id="diagram-desc">\d+ Begriffe, \d+ Verbindungen/);
  });

  it("starts from a single concept in front of the paragraph row at step 0", () => {
    const html = renderToString(<DiagramView sample={sample} initialStep={0} />);
    const start = growthOrder(layoutDiagram(sample)).start;
    expect(count(html, /data-edge="/g)).toBe(0);
    expect(count(html, /data-node="(?!norm:)/g)).toBe(1);
    expect(html).toContain(`data-node="${start}"`);
    expect(count(html, /data-node="norm:/g)).toBe(sample.norms.length);
    expect(html).toContain(`Schritt 0 von ${total}`);
  });

  it("highlights the edge added last", () => {
    const order = growthOrder(layoutDiagram(sample));
    const html = renderToString(<DiagramView sample={sample} initialStep={5} />);
    expect(count(html, /data-edge="/g)).toBe(5);
    const latest = order.edges[4]!;
    expect(html).toMatch(new RegExp(`stroke="#1f5fa8"[^>]*data-edge="${latest.replace(/[|.]/g, "\\$&")}"`));
  });

  it("labels the caption honestly in every frame", () => {
    const html = renderToString(<DiagramView sample={sample} initialStep={7} />);
    expect(html).toContain("Modellbewertung und Sichtung, keine Fachprüfung");
    expect(html).toContain("Fachstatus aller Verbindungen: offen");
    expect(html).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
  });

  it("clamps an out-of-range start step", () => {
    expect(renderToString(<DiagramView sample={sample} initialStep={999} />)).toContain(`Schritt ${total} von ${total}`);
    expect(renderToString(<DiagramView sample={sample} initialStep={-3} />)).toContain(`Schritt 0 von ${total}`);
  });
});
