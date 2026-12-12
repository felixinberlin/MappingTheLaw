// SPDX-License-Identifier: Apache-2.0
// Paired local trials. Always run and verify the unaltered modules first.
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { audit } from "./audit.mjs";
import { score, reference } from "./deadlines.mjs";

assert.equal(process.argv.length, 3, "Supply the folder containing trees 0 through 5");
const run = (script, ...flags) => JSON.parse(execFileSync(process.execPath, [
  fileURLToPath(new URL(script, import.meta.url)), process.argv[2], ...flags,
], { stdio: ["ignore", "pipe", "inherit"] }));
function reproduce(script, record) {
  const original = JSON.parse(readFileSync(new URL(record, import.meta.url)));
  assert.deepEqual(run(script), original);
  return original;
}
const a = reproduce("observe.mjs", "observations.json");
const c = reproduce("observe-deadlines.mjs", "deadline-observations.json");
const b = run("observe.mjs", "--intervene");
const d = run("observe-deadlines.mjs", "--intervene");
assert.equal(b.intervention, "2025-grace");
assert.equal(d.intervention, "service-unshifted");
const expectedMoney = structuredClone(a);
const expectedDays = structuredClone(c);
let rents = 0, service = 0, ends = 0;
for (const [i, r] of audit(a).rent.entries()) {
  if (r.material) {
    rents++;
    Object.assign(expectedMoney.housing[i], { recognized: r.expected, benefit: r.expectedBenefit,
      residual: r.expectedBenefit - r.cold - r.heat });
  }
}
for (const { post, state, lag, values } of expectedDays.results) {
  if (!values.fristen) continue;
  const { receipt, end } = reference(post, state, lag);
  service += Number(receipt !== values.fristen[0]);
  ends += Number(end !== values.fristen[1]);
  values.fristen = [receipt, end];
}
assert.deepEqual([rents, service, ends], [3,22,12]);
assert.deepEqual(b, { ...expectedMoney, intervention: "2025-grace" });
assert.deepEqual(d, { ...expectedDays, intervention: "service-unshifted" });
assert(audit(b).rent.every(r => r.benefitDelta === 0 && r.residualDelta === 0 && r.housingDelta === 0));
assert.deepEqual(score(d).failures, []);
console.log(JSON.stringify({ reproduced: true, simulatedChanges: { rents, service, ends }, otherChanges: 0 }));
