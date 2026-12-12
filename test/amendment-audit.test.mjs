// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { audit, capAt, contrasts } from "../experiments/amendments/audit.mjs";
import { cases, score, reference } from "../experiments/amendments/deadlines.mjs";
import { compare } from "../experiments/amendments/compare.mjs";

const read = name => readFileSync(new URL("../experiments/amendments/" + name, import.meta.url));
const money = JSON.parse(read("observations.json"));
const calendar = JSON.parse(read("deadline-observations.json"));
const actual = audit(money);
const result = compare();
const hash = data => createHash("sha256").update(data).digest("hex");

it("keeps the protocol, recorded inputs and frozen reference panel reproducible", () => {
  for (const line of read("SHA256SUMS").toString().trim().split("\n")) {
    const [digest, name] = line.split("  ");
    expect(hash(read(name))).toBe(digest);
  }
  const refs = cases.map(({post,state,lag}) => reference(post,state,lag));
  expect(hash(JSON.stringify(refs) + "\n")).toBe("bcfa60bf0411c3a9086de79548c2bb05c0942eb4ddcce8125ce5a12131d381c5");
});

it("rejects incomplete or incompatible observations", () => {
  expect(() => audit({ ...money, revisions: [] })).toThrow();
  expect(() => audit({ ...money, housing: money.housing.slice(1) })).toThrow();
  expect(() => score({ ...calendar, results: calendar.results.slice(1) })).toThrow();
  const bad = structuredClone(calendar);
  delete bad.results[0].values.quiet;
  expect(() => score(bad)).toThrow();
});

it("preserves uncertainty and separates synthetic boundary controls from observations", () => {
  expect(actual.basis).toMatchObject({ abstain: true, expertStatus: "offen", match: "coarser_match" });
  expect(capAt(null)).toBeNull();
  expect(capAt("2026-07-01", { applicability: { mode: "unspecified" } })).toBeNull();
  expect(() => capAt("2027-01-01")).toThrow();
  expect(reference(null, "BE", 4)).toBeNull();
  expect(contrasts().map(r => r.expected)).toEqual([
    [280,328,328,null], [0,20,20,null], [20,25,25,null],
    [250,255,255,null], [255,259,259,null], [1200,1000,1000,null],
  ]);
  for (const { unaffected: [a,b,c,d] } of contrasts()) expect([b,c,d]).toEqual([a,a,null]);
});

it("finds no earnings discrepancy and detects one planted old rate exactly", () => {
  expect(actual.earnings.errors).toEqual([]);
  const changed = structuredClone(money);
  changed.earnings.find(r => !r.child && r.gross === 1000).cli26 = 280;
  expect(audit(changed).earnings.errors).toEqual([{ target: "cli26", gross: 1000, child: false, difference: -48 }]);
});

it("distinguishes a supplemental payment from an incorrect base", () => {
  for (const x of actual.payments) {
    expect([x.webDelta, ...x.webComponentDeltas]).toEqual([0,0,0,0,0]);
    if (x.year === 2026) expect([x.cliBaseDelta, ...x.cliComponentDeltas]).toEqual([0,0,0,0]);
  }
  expect(actual.payments.map(x => x.cliTotalDelta)).toEqual([null,null,null,0,-25,-25]);
});

it("localizes the historical effect and restores the 2025 amount with the one-input intervention", () => {
  expect(actual.rent.map(r => r.benefitDelta)).toEqual([0,0,0,0,-1,-200,-200,...Array(7).fill(0)]);
  for (const r of actual.rent) {
    expect([r.housingDelta, r.residualDelta]).toEqual([r.benefitDelta,r.benefitDelta]);
    if (r.day.startsWith("2025")) expect(r.noLimitDelta).toBe(0);
  }
  expect(actual.paired.map(r => r.observedChange - r.expectedChange)).toEqual([0,0,0,0,1,200,200]);
});

it("distinguishes a hidden receipt error from a late deadline and covers the state comparison", () => {
  const { failures } = score(calendar);
  expect(failures).toHaveLength(22);
  expect(failures.every(r => r.key.includes("/fristen/"))).toBe(true);
  expect(failures.filter(r => r.key.startsWith("C/")).map(r => r.days)).toEqual(Array(10).fill(0));
  expect(result.deadlines.late.map(r => r.days)).toEqual(Array(6).fill([2,1]).flat());
  expect(calendar.results.filter(r => r.post === "2025-04-04").map(r => r.values.quiet[1]))
    .toEqual(["2025-05-09","2025-05-08"]);
});

it("predicts the whole error vector by varying only the service shift in the scoped reference", () => {
  for (const { post, values } of calendar.results.filter(r => r.values.fristen)) {
    const { receipt, end } = reference(post, "BE", 4, true);
    expect(values.fristen).toEqual([receipt, end]);
  }
  const post = "2025-09-02";
  expect(reference(post, "BE", 3, true)).toEqual(reference(post, "BE", 3));
  expect(reference(post, "BE", 4).end).toBe("2025-10-06");
  expect(reference(post, "BE", 4, true).end).toBe("2025-10-08");
  expect(result.replication).toEqual({ n: 68, parityErrors: [], augustDeltaDays: [0,2,1,0,0,0,2,1,0,0] });
});
