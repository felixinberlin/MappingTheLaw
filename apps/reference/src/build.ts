// SPDX-License-Identifier: Apache-2.0
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildReferencePage } from "./page.ts";

const dist = new URL("../dist/", import.meta.url);
const output = new URL("index.html", dist);
mkdirSync(dist, { recursive: true });
writeFileSync(output, buildReferencePage());
console.log(`Referenzanwendung: ${fileURLToPath(output)}`);
