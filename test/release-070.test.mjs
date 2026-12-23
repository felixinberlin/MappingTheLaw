// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import relations from "../data/releases/0.7.0/relations.json";
import assessments from "../data/releases/0.7.0/model-assessments.json";
import statuses from "../data/releases/0.7.0/expert-status.json";
import review from "../data/releases/0.7.0/review.json";
import diff from "../data/releases/0.7.0/diff-from-0.6.0.json";
import base from "../data/releases/0.6.0/relations.json";
import baseAssessments from "../data/releases/0.6.0/model-assessments.json";
import result from "../data/reviews/round-11/result.json";
import corrections from "../data/reviews/release-0.7.0/corrections.json";
import { releaseToPackage } from "../packages/core/src/index.ts";
import { releaseToJsonLd } from "../packages/open-data/src/index.ts";
import { decisions } from "../data/reviews/round-11/decisions.json";

const file = (path) => readFileSync(new URL(`../data/${path}`, import.meta.url), "utf8");
const cases = new Map(["a", "b"].flatMap((p) => JSON.parse(file(`reviews/round-11/cases-${p}.json`))).map((c) => [c.case, c]));
const byId = new Map(relations.map((r) => [r.id, r]));
const before = new Map(base.map((r) => [r.id, r]));
const { applied, dissent } = review.roundEleven;
const withheld = corrections.withheld.map((w) => w.case);
const idOf = (key) => cases.get(key).proposal?.relationId ?? cases.get(key).link.relationId;
const quotes = (r) => r.evidence.map((e) => /„([^“]+)“/.exec(e.note ?? "")?.[1]).filter(Boolean).map((q) => q.replace(/[.,;]$/, ""));

it("changes exactly what round 11 and the corrections decided, and nothing else", () => {
  const count = (list, p) => list.filter((r) => r.p === p).length;
  expect([base.length, relations.length]).toEqual([821, 837]);
  expect([count(base, "requires"), count(relations, "requires")]).toEqual([89, 101]);
  expect([count(base, "related_to"), count(relations, "related_to")]).toEqual([136, 140]);

  const adopted = result.rows.filter((r) => r.result === "adopt" && !withheld.includes(r.case)).map((r) => cases.get(r.case).proposal.relationId);
  const retyped = result.rows.filter((r) => r.result.includes("|"));
  expect([...diff.added].sort()).toEqual([...adopted, ...applied.retyped.map((r) => r.relationId)].sort());
  expect([...diff.removed].sort()).toEqual([...retyped, ...result.rows.filter((r) => r.result === "remove")].map((r) => cases.get(r.case).link.relationId).sort());
  for (const r of retyped) expect(relations.some((x) => [x.s, x.p, x.o].join("|") === r.result)).toBe(true);

  const touched = new Set([...applied.periods, ...applied.quotes, ...applied.exceptions, ...review.roundEleven.corrections.applied.evidence].map((x) => x.relationId));
  // An incremental reader learns of every kept link that differs.
  expect(diff.changed).toEqual(relations.filter((r) => before.has(r.id) && JSON.stringify(before.get(r.id)) !== JSON.stringify(r)).map((r) => r.id));
  expect(diff.changed).toHaveLength(19);
  for (const r of base.filter((x) => byId.has(x.id) && !touched.has(x.id))) expect(byId.get(r.id)).toEqual(r);
  for (const name of ["concepts.json", "norms.json", "sources.json"]) expect(file(`releases/0.7.0/${name}`)).toBe(file(`releases/0.6.0/${name}`));
});

it("leaves the control cases and the cases without agreement as they were", () => {
  for (const r of result.rows.filter((x) => x.kind === "add_link" && x.result === "keep")) expect(byId.has(cases.get(r.case).proposal.relationId), r.case).toBe(false);
  for (const r of result.rows.filter((x) => x.followUp)) expect(byId.get(cases.get(r.case).link.relationId).p, r.case).toBe("requires");
});

it("dates links by vote, and one by a decision that no vote carries", () => {
  expect(applied.periods.map((p) => [p.case, p.by])).toEqual([["R11-A51", "votes"], ["R11-A52", "votes"], ["R11-A77", "votes"], ["R11-A82", "decision"]]);
  const [a82] = decisions;
  expect(byId.get(a82.relationId).applicability).toEqual(a82.applicability);
  const count = (id) => assessments.find((a) => a.relationId === id);
  // Google named the same day but another type, so this link is not agreed.
  expect(count(a82.relationId)).toMatchObject({ round: "pruefrunde-11", asked: 2, agree: 1, counterProposal: 1, agreement: "disputed" });
  for (const p of applied.periods.filter((x) => x.by === "votes")) expect(count(p.relationId)).toMatchObject({ asked: 2, agree: 2, agreement: "agreed" });
  const changed = new Set([...diff.added, ...applied.periods.map((p) => p.relationId)]);
  const old = new Map(baseAssessments.map((a) => [a.relationId, a]));
  for (const a of assessments.filter((x) => !changed.has(x.relationId))) {
    // Older counts stay; where round 11 disagreed, its result stands beside them.
    const { later, ...counts } = a;
    expect(counts).toEqual(old.get(a.relationId));
    const d = dissent.find((x) => x.relationId === a.relationId);
    expect(later).toEqual(d && { round: "pruefrunde-11", asked: d.asked, agree: d.keep });
  }
  expect(dissent.map((d) => d.case)).toEqual(["A01", "A03", "A20", "A31", "A56", "A61", "A67", "A68", "A70", "A86"].map((x) => `R11-${x}`));
});

it("gives a link next to its triggers a quote of its own", () => {
  for (const id of decisions[1].cases.filter((x) => !withheld.includes(x))) {
    const c = cases.get(id);
    const [s, o] = [`concept:${c.subject.id}`, `concept:${c.object.id}`];
    const link = relations.find((r) => r.p === "requires" && r.s === s && r.o === o);
    const opposite = relations.filter((r) => r.p === "triggers" && r.s === o && r.o === s).flatMap(quotes);
    expect(opposite.length, id).toBeGreaterThan(0);
    expect(quotes(link).some((q) => !opposite.some((x) => x.includes(q))), id).toBe(true);
  }
});

it("loses no quote of a removed or retyped link, and claims no expert review", () => {
  const all = relations.filter((r) => r.p === "requires" || diff.added.includes(r.id)).flatMap(quotes);
  for (const id of diff.removed) for (const q of quotes(before.get(id))) expect(all.some((x) => x.includes(q)), q).toBe(true);
  expect(statuses.every((s) => s.status === "offen")).toBe(true);
  expect(relations.every((r) => r.evidenceStatus === "ausstehend")).toBe(true);
  expect(review.statements.every((s) => byId.has(s.relationId))).toBe(true);
});

it("keeps the withheld links out", () => {
  expect(withheld).toEqual(["R11-B16", "R11-B19", "R11-B28", "R11-B32", "R11-B33"]);
  for (const key of withheld) expect(byId.has(idOf(key)), key).toBe(false);
});

it("carries every exception as its own citation, marked as such, through both converters", () => {
  const parts = Object.fromEntries(["manifest", "concepts", "norms"].map((n) => [n, JSON.parse(file(`releases/0.7.0/${n}.json`))]));
  const release = { ...parts, relations, modelAssessments: assessments, expertStatus: statuses };
  const packed = new Map(releaseToPackage(release).relations.map((r) => [r.id, r]));
  const linked = new Map(releaseToJsonLd(release)["@graph"].map((n) => [decodeURIComponent(n["@id"]).split("/relation/")[1], n]));
  const live = applied.exceptions.filter((e) => !withheld.includes(e.case));
  expect(live).toHaveLength(21);
  for (const { case: key, relationId, exceptions } of live) for (const fundstelle of exceptions) {
    const marked = /^(Ausnahme|Entsprechende Anwendung): „/;
    const has = (list) => list.some((e) => e.fundstelle === fundstelle && marked.test(e.note ?? ""));
    expect(has(byId.get(relationId).evidence), key).toBe(true);
    expect(has(packed.get(relationId).evidence), key).toBe(true);
    expect(has(linked.get(relationId)["mtl:evidence"].map((e) => ({ fundstelle: e["rdfs:label"], note: e["rdfs:comment"]?.["@value"] }))), key).toBe(true);
  }
  expect(relations.some((r) => r.evidence.some((e) => e.note?.includes("Mit Ausnahmen")))).toBe(false);
});
