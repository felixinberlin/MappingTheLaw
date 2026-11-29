// SPDX-License-Identifier: Apache-2.0
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readRelease } from "./release.ts";
import { renderReference } from "./render.ts";

const theme = new URL(import.meta.resolve("@mappingthelaw/theme/theme.css"));
const styles = new URL("./reference.css", import.meta.url);
const css = [theme, styles].map((file) => readFileSync(file, "utf8")).join("\n");
const html = renderReference(readRelease(), css);

const dist = new URL("../dist/", import.meta.url);
const output = new URL("index.html", dist);
mkdirSync(dist, { recursive: true });
writeFileSync(output, html);
console.log(`Referenzanwendung: ${fileURLToPath(output)}`);
