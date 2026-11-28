// Writes growth steps of the review package diagram as SVG files.
//
//   npm run frames -w @mappingthelaw/demo                       # all steps into apps/demo/frames/
//   npm run frames -w @mappingthelaw/demo -- --steps 0,6,18,last --out ../../docs/images
//
// A video from all frames (frames/ and the video stay out of Git):
//   ffmpeg -framerate 2 -i frames/growth-%02d.svg -vf "scale=1920:-2" -c:v libx264 -pix_fmt yuv420p frames/growth.mp4

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { frameCount, frameFileName, renderFrame } from "../src/diagram/frames.js";
import { sample } from "../src/sample/index.js";

const { values } = parseArgs({
  options: {
    out: { type: "string", default: "frames" },
    steps: { type: "string" },
  },
});

const total = frameCount(sample);
const steps = values.steps
  ? values.steps.split(",").map((s) => (s.trim() === "last" ? total : Number(s)))
  : Array.from({ length: total + 1 }, (_, i) => i);
if (steps.some((s) => !Number.isInteger(s) || s < 0 || s > total)) {
  console.error(`Steps must be integers between 0 and ${total}, or "last".`);
  process.exit(2);
}

const out = resolve(values.out);
mkdirSync(out, { recursive: true });
for (const step of steps) writeFileSync(join(out, frameFileName(step)), renderFrame(sample, step));
console.log(`Wrote ${steps.length} frame(s) of ${total + 1} to ${values.out}`);
