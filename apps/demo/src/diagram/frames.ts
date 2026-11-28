// Renders growth steps of the diagram to standalone SVG text, without a
// browser. Used by scripts/render-frames.tsx and by the tests that keep the
// images in docs/images in sync with the data.

import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import type { Sample } from "../sample/types.js";
import { diagramCaption, diagramTitle } from "./caption.js";
import { DiagramSvg } from "./DiagramSvg.js";
import { growthOrder, layoutDiagram, visibleAt } from "./layout.js";

export function frameCount(sample: Sample): number {
  return growthOrder(layoutDiagram(sample)).edges.length;
}

/** One growth step as an SVG document (0 = only the start concept). */
export function renderFrame(sample: Sample, step: number): string {
  const diagram = layoutDiagram(sample);
  const order = growthOrder(diagram);
  const total = order.edges.length;
  const clamped = Math.min(total, Math.max(0, step));
  const visible = visibleAt(diagram, order, clamped);
  const svg = renderToString(
    h(DiagramSvg, {
      diagram,
      nodes: visible.nodes,
      edges: visible.edges,
      latest: clamped > 0 ? order.edges[clamped - 1]! : null,
      linked: visible.linked,
      fit: false,
      title: diagramTitle(sample),
      caption: diagramCaption(sample, clamped, total),
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`;
}

/** File name of a frame, zero-padded so files sort in step order. */
export function frameFileName(step: number): string {
  return `growth-${String(step).padStart(2, "0")}.svg`;
}
