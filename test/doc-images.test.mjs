// SPDX-License-Identifier: Apache-2.0
// Keeps the generated SVG illustrations in docs/images/ in sync with
// Release 0.1.0 and scripts/render-doc-images.mjs.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { generateDocImages } from "../scripts/render-doc-images.mjs";

const imagesDir = new URL("../docs/images/", import.meta.url);
const generated = generateDocImages();

describe("documentation SVG illustrations", () => {
  it.each(Object.keys(generated))("keeps docs/images/%s deterministic and in sync with Release 0.1.0", (name) => {
    const onDisk = readFileSync(new URL(name, imagesDir), "utf8");
    expect(onDisk, `${name} is stale: regenerate with node scripts/render-doc-images.mjs`).toBe(generated[name]);
    expect(onDisk).toContain('role="img"');
    expect(onDisk).toContain("<title");
    expect(onDisk).toContain("<desc");
  });
});
