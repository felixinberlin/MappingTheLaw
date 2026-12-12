// SPDX-License-Identifier: Apache-2.0
// Only the dates and calendar exceptions in the two protocols are in scope.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isIsoDate } from "@mappingthelaw/core";

const json = file => JSON.parse(readFileSync(new URL(file, import.meta.url)));
export const pins = json("deadline-upstream.json");
const day = 86400000;
const iso = ms => new Date(ms).toISOString().slice(0, 10);
const weekday = ms => new Date(ms).getUTCDay();
const weekend = ms => [0, 6].includes(weekday(ms));
function forward(ms, state) {
  while (weekend(ms) || (state === "BE" && iso(ms) === "2025-05-08")) ms += day;
  return ms;
}

// No end-of-month truncation in this sample. Day of month stays below 28.
function followingMonth(ms) {
  const d = new Date(ms);
  assert(d.getUTCDate() <= 27);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function reference(post, state, lag, moveReceipt = false) {
  if (post == null) return null;
  assert(isIsoDate(post) && ["BE", "HH"].includes(state));
  assert([3, 4].includes(lag));
  const service = Date.parse(post) + lag * day;
  const receipt = moveReceipt ? forward(service, state) : service;
  const raw = followingMonth(receipt);
  return { receipt: iso(receipt), raw: iso(raw), end: iso(forward(raw, state)) };
}
function panel() {
  const rows = [];
  for (const month of ["2024-02", "2025-02", "2026-02", "2025-09", "2026-09"]) {
    const lag = month < "2025" ? 3 : 4;
    for (let d = 1; d <= 21; d++) {
      const post = month + "-" + String(d).padStart(2, "0");
      if (weekend(Date.parse(post))) continue;
      const { raw, end } = reference(post, "BE", lag);
      if ([raw, end].some(x => x.endsWith("-03-08"))) continue;
      rows.push({ post, state: "BE", lag, panel: month.endsWith("02") ? "C" : "C2" });
    }
  }
  for (const state of ["BE", "HH"]) for (const d of ["03", "04", "05"]) {
    rows.push({ post: "2025-04-" + d, state, lag: 4, panel: "holiday" });
  }
  return rows;
}
export const cases = panel();
export function targetsFor({ panel, lag }) {
  return panel === "holiday" || lag === 3 ? ["quiet"] : ["quiet", "bescheid", "fristen"];
}

export function score(input) {
  assert.deepEqual(input.revisions, pins.map(pin => pin.revision));
  assert.equal(input.results.length, cases.length);
  const counts = {};
  const failures = [];
  for (const [i, row] of cases.entries()) {
    const { state, post, panel, lag } = row;
    const { values, ...observed } = input.results[i];
    assert.deepEqual(observed, row);
    assert.deepEqual(Object.keys(values).sort(), targetsFor(row).sort());
    const ref = reference(post, state, lag);
    for (const [target, pair] of Object.entries(values)) {
      assert(Array.isArray(pair) && pair.length === 2 && pair.every(s => typeof s === "string" && isIsoDate(s)));
      const [receipt, end] = pair;
      const key = [panel, post.slice(0, 4), target, state].join("/");
      const summary = counts[key] ??= { n: 0, receiptErrors: 0, masked: 0, late: 0, early: 0 };
      summary.n++;
      if (receipt !== ref.receipt) {
        summary.receiptErrors++;
        if (end === ref.end) summary.masked++;
      }
      const days = (Date.parse(end) - Date.parse(ref.end)) / day;
      if (days > 0) summary.late++;
      if (days < 0) summary.early++;
      if (days || receipt !== ref.receipt) failures.push({ key, post, receipt, end, ref, days });
    }
  }
  return { counts, failures };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : json("deadline-observations.json");
  console.log(JSON.stringify(score(data), null, 2));
}
