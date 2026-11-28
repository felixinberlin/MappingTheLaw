import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diagramCaption } from "../src/diagram/caption.js";
import { frameCount, frameFileName, renderFrame } from "../src/diagram/frames.js";
import { sample } from "../src/sample/index.js";

const total = frameCount(sample);
const imagesDir = new URL("../../../docs/images/", import.meta.url);

describe("frames", () => {
  it("has one frame per growth step plus the start", () => {
    expect(total).toBe(sample.relations.length + sample.normLinks.length);
  });

  it("renders a standalone SVG document with the step in its caption", () => {
    const svg = renderFrame(sample, 6);
    expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg).toContain(diagramCaption(sample, 6, total));
    expect(svg.match(/data-edge="/g)).toHaveLength(6);
    expect(svg).not.toContain('width="100%"');
  });

  it("is deterministic and clamps steps outside the range", () => {
    expect(renderFrame(sample, 6)).toBe(renderFrame(sample, 6));
    expect(renderFrame(sample, 999)).toBe(renderFrame(sample, total));
    expect(renderFrame(sample, -1)).toBe(renderFrame(sample, 0));
  });

  it("names files so they sort in step order", () => {
    expect(frameFileName(0)).toBe("growth-00.svg");
    expect(frameFileName(43)).toBe("growth-43.svg");
  });

  it("keeps the images in docs/images in sync with the data", () => {
    const files = readdirSync(imagesDir).filter((f) => /^growth-\d{2}\.svg$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const step = Number(file.slice(7, 9));
      expect(readFileSync(new URL(file, imagesDir), "utf8"), `${file} is stale: regenerate with npm run frames`).toBe(
        renderFrame(sample, step),
      );
    }
  });
});
