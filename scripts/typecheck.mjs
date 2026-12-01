#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Checks the types of the root files and of every workspace with a typecheck
// script, side by side. Run it with npm run typecheck, which builds first.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fail, runJobs, runScript } from "./run-jobs.mjs";

const root = new URL("../", import.meta.url);
const jobs = new Map([["root files", { needs: [], run: () => runScript({ typecheck: "tsc -p tsconfig.json" }, "typecheck", root) }]]);
for (const parent of ["packages", "apps"]) {
  for (const name of readdirSync(new URL(`${parent}/`, root)).sort()) {
    const folder = new URL(`${parent}/${name}/`, root);
    if (!existsSync(new URL("package.json", folder))) continue;
    const { scripts = {} } = JSON.parse(readFileSync(new URL("package.json", folder), "utf8"));
    if (scripts.typecheck) jobs.set(`${parent}/${name}`, { needs: [], run: () => runScript(scripts, "typecheck", folder) });
  }
}
await runJobs(jobs).then(() => console.log(`Types are correct in ${jobs.size} projects.`), fail);
