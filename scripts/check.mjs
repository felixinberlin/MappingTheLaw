#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// npm run check: every check, with one build of the packages for all steps.
// Each step is the normal command. It skips its own package build, because
// MTL_PACKAGES_BUILT is set for these steps only. Stops at the first failure.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const STEPS = ["build:packages", "typecheck", "test", "validate", "build"];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const { MTL_PACKAGES_BUILT: _, ...env } = process.env; // never trust one from outside
  const times = [];
  for (const step of STEPS) {
    const start = performance.now();
    const { status, signal, error } = spawnSync("npm", ["run", step, "--silent"], { cwd, stdio: "inherit", env });
    if (error) console.error(error.message);
    if (status !== 0) {
      console.error(`\nCheck failed: npm run ${step}${signal ? ` (${signal})` : ""}`);
      process.exit(status || 1);
    }
    times.push(`${step} ${((performance.now() - start) / 1000).toFixed(1)} s`);
    env.MTL_PACKAGES_BUILT = "1";
  }
  console.log(`\nAll checks passed: ${times.join(" · ")}`);
}
