// SPDX-License-Identifier: Apache-2.0
// Scoped research contrasts for the cases in protocol.md. Never a claimant-facing decision.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { relationsAt, shouldAbstain, isIsoDate } from "@mappingthelaw/core";
import { earnings, housing, families } from "./cases.mjs";

const read = file => readFileSync(new URL(file, import.meta.url));
const json = file => JSON.parse(read(file));
const hash = data => createHash("sha256").update(data).digest("hex");
const release = "../../data/releases/0.3.0/";
const manifest = json(release + "manifest.json");
function checked(name) {
  const bytes = read(release + name);
  assert.equal("sha256:" + hash(bytes), manifest.files[name]);
  return JSON.parse(bytes);
}
const relations = checked("relations.json");
const concepts = checked("concepts.json");
const markers = checked("eli-markers.json").markers;
const norms = checked("norms.json");
const assessments = checked("expert-status.json");
// Check the release premises explicitly. Historical dates and missing provisions require outside evidence.
const quote = key => norms.find(n => n.key === key).quote;
assert.match(quote("sgb2_11b_2"), /insgesamt 100 Euro/);
assert.deepEqual(quote("sgb2_11b").match(/\d+(?: \d+)? (?:Euro|Prozent)/g),
  ["100 Euro", "520 Euro", "20 Prozent", "520 Euro", "1 000 Euro", "30 Prozent",
    "1 000 Euro", "1 200 Euro", "10 Prozent", "1 200 Euro", "1 500 Euro"]);
assert.match(quote("sgb10_37"), /vierten Tag nach der Aufgabe zur Post/);
assert.match(quote("sgg_84"), /binnen eines Monats/);
assert(!norms.some(n => /^(sgg_64|sgb2_72)(_|$)/.test(n.key)));
assert.equal(relations.find(r => r.o === "norm:sgb10_37").applicability.mode, "atemporal");
const capId = "rel:sha256:ffc94520d2ccdbd06b1f6c7c9b67e901903a8408157556aa4f9580f826857343";
const cap = relations.find(e => e.id === capId);
const subject = concepts.find(c => cap.s === "concept:" + c.id);
const norm = norms.find(n => cap.o === "norm:" + n.key);
const marker = markers.find(m => m.key === norm.key);
assert.equal(norm.key, "sgb2_22_1s6");
assert.match(norm.quote, /eineinhalbmal/);
assert.equal(cap.applicability.from, subject.validity.from);
assert.equal(marker.quote, "found");
assert.equal(cap.s, "concept:CONCEPT_SGB2_KD_MAX_LIMIT");
assert.equal(cap.p, "governed_by");
const status = assessments.find(a => a.relationId === cap.id);
const decision = shouldAbstain(cap, status);
assert.equal(decision.reason, "offen");

export function capAt(day, edge = cap) {
  if (day == null) return null;
  assert(isIsoDate(day) && day >= "2025-01-01" && day <= manifest.knownAt);
  const state = relationsAt({ relations: [edge] }, day)[0].status;
  if (state === "unknown") return null;
  return state === "applies";
}

// Independent statutory date check, not inferred from publication time or from the observed app.
function housingExpected(date, cold, heat, limit) {
  const active = capAt(date);
  if (active == null) return null;
  assert.equal(active, date >= "2026-07-01", "Graph conflicts with independently dated amendment");
  return (active ? Math.min(cold, limit * 1.5) : cold) + heat;
}

// Whole-euro probes. Accumulate cents per euro rather than reusing the apps' bracket summation.
export function allowance(gross, child, day) {
  if (day == null) return null;
  assert(isIsoDate(day) && day >= "2023-06-01" && day <= manifest.knownAt);
  assert(Number.isSafeInteger(gross) && gross >= 0 && gross <= 1800);
  let cents = 0;
  for (let euro = 1; euro <= Math.min(gross, child ? 1500 : 1200); euro++) {
    if (euro <= 100) cents += 100;
    else if (euro <= 520) cents += 20;
    else if (euro <= 1000) cents += day < "2023-07-01" ? 20 : 30;
    else cents += 10;
  }
  return cents / 100;
}

const supplement = day => day == null ? null : day < "2022-07-01" ? 0 : day < "2025-01-01" ? 20 : 25;
const childBenefit = day => day == null ? null : day < "2025-01-01" ? 250 : day < "2026-01-01" ? 255 : 259;
const dayFor = year => year === 2025 ? "2025-07-01" : "2026-07-01";
function boundary(change, test, control) {
  const shift = n => new Date(Date.parse(change) + n * 86400000).toISOString().slice(0, 10);
  const dates = [shift(-1), change, shift(1), null];
  return { change, dates, expected: dates.map(test), unaffected: dates.map(control) };
}
export function contrasts() {
  return [
    boundary("2023-07-01", d => allowance(1000, false, d), d => allowance(520, false, d)),
    ...["2022-07-01", "2025-01-01"].map(d => boundary(d, supplement, t => t ? 0 : null)),
    ...["2025-01-01", "2026-01-01"].map(d => boundary(d, childBenefit, t => t ? 0 : null)),
    boundary(cap.applicability.from, d => housingExpected(d, 1100, 100, 600), d => housingExpected(d, 900, 100, 600)),
  ];
}

function cents(value) {
  assert(Number.isFinite(value) && value >= 0 && value <= 10000);
  assert(Math.abs(Math.round(value * 100) - value * 100) < 1e-6);
  return Math.round(value * 100);
}
function delta(actual, expected) {
  return (cents(actual) - cents(expected)) / 100;
}
function exactPanel(observed, planned) {
  assert.equal(observed.length, planned.length);
  for (const [i, row] of planned.entries())
    for (const [key, value] of Object.entries(row)) assert.equal(observed[i][key], value, key);
}
export function audit(observed) {
  assert.deepEqual(observed.revisions, json("upstream.json").map(x => x.revision));
  exactPanel(observed.earnings, earnings);
  exactPanel(observed.families, families);
  exactPanel(observed.housing, housing);
  const errors = [];
  const targets = ["cli26", "web25", "web26", "leipzig"];
  for (const { gross, child, net, ...values } of observed.earnings) {
    assert.equal(net, gross <= 520 ? gross : Math.round(0.75 * gross));
    for (const target of targets) {
      const expected = allowance(gross, child, dayFor(target === "cli26" || target === "web26" ? 2026 : 2025));
      assert(net >= expected);
      const difference = delta(values[target], expected);
      if (difference) errors.push({ target, gross, child, difference });
    }
  }

  const payments = observed.families.map(({ year, age, cli, web }) => {
    const day = dayFor(year);
    const child = age !== null;
    const basic = 563 + 600 + (age === 4 ? 357 : age === 8 ? 390 : 0);
    const extra = 563 * (age === 4 ? 36 : age === 8 ? 12 : 0) / 100;
    const income = child ? childBenefit(day) : 0;
    const plus = child ? supplement(day) : 0;
    const base = (cents(basic) + cents(extra) - cents(income)) / 100;
    const total = (cents(base) + cents(plus)) / 100;
    assert.equal(web.path, "grundsicherung");
    assert.equal(Boolean(cli), year === 2026);
    return { year, age, base, total, webDelta: delta(web.amount, total),
      webComponentDeltas: [delta(web.needsIncludingSupplement, basic + extra + plus),
        delta(web.supplement, plus), delta(web.childBenefit, income), delta(web.extra, extra)],
      cliBaseDelta: cli ? delta(cli.amount, base) : null, cliTotalDelta: cli ? delta(cli.amount, total) : null,
      cliComponentDeltas: cli ? [delta(cli.needs, basic + extra), delta(cli.income, income), delta(cli.extra, extra)] : null };
  });
  const rent = observed.housing.map(({ year, cold, heat, limit, path, recognized, benefit, residual, noLimitBenefit }) => {
    assert.equal(path, "grundsicherung");
    const day = dayFor(year);
    const expected = housingExpected(day, cold, heat, limit);
    const loss = delta(benefit, expected + 563);
    return { day, cold, heat, limit, recognized, expected, benefit, expectedBenefit: expected + 563,
      housingDelta: delta(recognized, expected), benefitDelta: loss, material: Math.abs(loss) >= 1,
      residualDelta: delta(residual, expected + 563 - cold - heat),
      noLimitDelta: delta(noLimitBenefit, expected + 563) };
  });
  // Difference in the intervention effect between years. Cancels a year-specific flat benefit.
  const paired = rent.filter(r => r.day.startsWith("2025")).map(before => {
    const after = rent.find(r => r.day.startsWith("2026") && r.cold === before.cold && r.heat === before.heat);
    const effect = r => r.benefit - (r.noLimitDelta + r.expectedBenefit);
    const expectedChange = after.expected - before.expected;
    return { cold: before.cold, heat: before.heat, observedChange: effect(after) - effect(before), expectedChange };
  });
  return { basis: { release: manifest.release, knownAt: manifest.knownAt, id: cap.id,
    subject: cap.s, predicate: cap.p, object: cap.o, applicability: cap.applicability,
    citation: norm.fundstelle, evidenceStatus: cap.evidenceStatus, sourceDate: norm.quellenstand,
    expression: marker.expressionEli, element: marker.elementId, match: marker.status,
    expertStatus: status.status, relationDigest: status.relationDigest, abstain: decision.abstain },
    boundaries: contrasts(), earnings: { casesPerTarget: earnings.length, targets, errors }, payments, rent, paired };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const observed = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : json("observations.json");
  console.log(JSON.stringify(audit(observed), null, 2));
}
