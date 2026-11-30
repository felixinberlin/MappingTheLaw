// SPDX-License-Identifier: Apache-2.0
// Build all packages once, before any test starts. Never build packages inside
// a test: other tests read the same dist folders and could load a half-written file.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export default function setup() {
  execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/build-packages.mjs", import.meta.url))], { stdio: "inherit" });
}
