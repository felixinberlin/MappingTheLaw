// SPDX-License-Identifier: Apache-2.0
// Replay against measured outputs. No third-party code runs here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { audit } from "./audit.mjs";
import { reference, score, pins } from "./deadlines.mjs";

export function compare(root = fileURLToPath(new URL(".", import.meta.url))) {
  const read = name => JSON.parse(readFileSync(join(root, name + ".json")));
  const money = audit(read("observations"));
  const c = read("deadline-observations");
  const calendar = score(c);
  const august = read("august-observations");
  const py = read("python-observations");
  assert.deepEqual(august.revisions, pins.map(pin => pin.revision));
  assert.deepEqual(august.results.map(r => r.post), [4,5,6,7,8,3,4,5,6,7].map((d, i) =>
    (i < 5 ? "2025" : "2026") + "-08-0" + d));
  const rows = [...c.results.filter(r => r.values.fristen), ...august.results];
  assert.deepEqual(Object.keys(py).sort(), rows.map(r => r.post).sort());
  const parityErrors = [];
  const augustDeltaDays = [];
  for (const { post, values } of rows) {
    const [service, end] = values.fristen;
    if (py[post][0] !== service || py[post][1] !== end) parityErrors.push(post);
    if (post.includes("-08-")) {
      const expected = reference(post, "BE", 4).end;
      augustDeltaDays.push((Date.parse(end) - Date.parse(expected)) / 86400000);
    }
  }
  const rent = money.rent.filter(r => r.material);
  const late = calendar.failures.filter(f => f.days > 0);
  return {
    review: money.basis,
    earnings: money.earnings,
    payments: money.payments,
    housing: { cases: money.rent.length, material: rent, paired: money.paired },
    deadlines: { counts: calendar.counts, late },
    replication: { n: rows.length, parityErrors, augustDeltaDays },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = compare(process.argv[2]);
  console.log(JSON.stringify(result, null, 2));
}
