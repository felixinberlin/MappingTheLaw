// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { bindings, inspect, load, run, stamp } from "../scripts/review-transfer.mjs";

const result = run();
const graph = load("0.3.0");
const event = "2026-06-30", observation = "2026-07-01";

it("checks interval intersection against exhaustive search on small closed intervals", () => {
  const days = [event, observation, "2026-07-02"];
  const intervals = days.flatMap((from, i) => days.slice(i).map(until => ({ from, until })));
  const edge = { s: "concept:A", o: "concept:B" };
  for (const a of intervals) for (const b of intervals) for (const c of intervals) {
    const sample = { nodes: new Map([[edge.s, { validity: a }], [edge.o, { validity: b }]]) };
    const possible = days.some(day => [a,b,c].every(x => x.from <= day && day <= x.until));
    const { gap } = inspect(sample, { ...edge, applicability: { mode: "bounded", ...c } });
    expect(gap === null).toBe(possible);
  }
});

it("finds the four empty intersections without looking at citations or predicates", () => {
  const { gaps, cohort, cohortGaps, views } = result.temporal;
  expect(gaps.map(x => x.id.slice(11, 19))).toEqual(["3325e063", "64833dfe", "b3ea6b4e", "c227ae97"]);
  expect([cohort, cohortGaps]).toEqual([23, 4]);
  expect(views.map(v => [v.active, v.outside, v.missing, v.both]))
    .toEqual([[544, 54, 341, 20], [587, 23, 343, 7], [587, 12, 343, 3]]);
});

it("refutes a shared subject role for two edges with the same predicate, norm and period", () => {
  const pair = graph.relations.filter(e => e.o === "norm:sgb2_65a2");
  expect(pair.map(e => e.p)).toEqual(["governed_by", "governed_by"]);
  expect(pair[0].applicability).toEqual(pair[1].applicability);
  expect(pair[0].evidence).toEqual(pair[1].evidence);
  expect(pair.map(e => bindings(graph, e, event, observation).candidates))
    .toEqual([[{ s: "event" }], [{ s: "observation" }]]);
  expect(stamp(graph, pair[0], { s: "event" })).not.toBe(stamp(graph, pair[0], { s: "observation" }));
  expect(() => bindings(graph, pair[0], observation, event)).toThrow();
});

it("retains ambiguity and missing inputs, and distinguishes moving only the event", () => {
  const { gaps, witnesses } = result.temporal;
  const cases = witnesses.filter(w => gaps.some(x => x.id === w.id));
  expect(cases.map(w => w.before.candidates.length)).toEqual([2, 1, 1, 1]);
  expect(cases.every(w => w.on.status === "no-binding" && w.absent.status === "missing-event")).toBe(true);
  const edge = graph.relations.find(e => e.applicability.mode === "unspecified");
  expect(bindings(graph, edge, event, observation).status).toBe("unknown");
  const incomplete = graph.relations.find(e => !graph.nodes.get(e.s).validity && e.applicability.mode === "atemporal");
  expect(bindings(graph, incomplete, event, observation).status).toBe("missing-period");
});

it("isolates hypothetical approval reuse from real release changes", () => {
  expect(result.firstTransfer).toEqual({ stable: 68, changed: 42, byField: { label: 0, definition: 0, validity: 42 } });
  expect(result.secondTransfer).toMatchObject({ stable: 666, changed: 0 });
  expect(result.synthetic).toEqual({ status: "fachlich_bestaetigt", abstain: false, changedStamp: true });
});

it("separates ID churn from changes classified as redundancy", () => {
  const { total, dissent, sharper, roadmapRemovalBounds, central, lowScoreExpected } = result.replay;
  expect(total).toMatchObject({ size: 668, removed: 127, unmatched: 2 });
  expect(dissent).toMatchObject({ size: 68, removed: 26, redundantRemoved: 9 });
  expect(sharper).toMatchObject({ size: 26, removed: 22, redundantRemoved: 22 });
  expect(roadmapRemovalBounds).toEqual([33, 36]);
  expect([central.removed, lowScoreExpected]).toEqual([8, 27]);
});
