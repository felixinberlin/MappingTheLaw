// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import relations from "../data/releases/0.8.0/relations.json";
import assessments from "../data/releases/0.8.0/model-assessments.json";
import statuses from "../data/releases/0.8.0/expert-status.json";
import review from "../data/releases/0.8.0/review.json";
import diff from "../data/releases/0.8.0/diff-from-0.7.0.json";
import base from "../data/releases/0.7.0/relations.json";
import baseAssessments from "../data/releases/0.7.0/model-assessments.json";
import first from "../data/reviews/round-12/result.json";
import second from "../data/reviews/round-12/follow-up/result.json";
import { decisions } from "../data/reviews/round-12/decisions.json";
import corrections from "../data/reviews/release-0.8.0/corrections.json";
import { releaseToPackage } from "../packages/core/src/index.ts";
import { releaseToJsonLd } from "../packages/open-data/src/index.ts";

const file = (path) => readFileSync(new URL(`../data/${path}`, import.meta.url), "utf8");
const cases = new Map(["cases-a", "cases-b", "follow-up/cases"].flatMap((f) => JSON.parse(file(`reviews/round-12/${f}.json`))).map((c) => [c.case, c]));
const rows = [...first.rows.filter((r) => !second.rows.some((x) => x.case === r.case)), ...second.rows];
const byId = new Map(relations.map((r) => [r.id, r]));
const before = new Map(base.map((r) => [r.id, r]));
const idOf = (key) => cases.get(key).proposal?.relationId ?? cases.get(key).link.relationId;
const withheld = [...decisions.filter((d) => d.withheld).flatMap((d) => d.cases), ...corrections.withheld.map((x) => x.case)];
const removedByCorrection = corrections.removed.map((x) => x.case);
const sharedAllowed = decisions.filter((d) => d.sharedQuoteAllowed).flatMap((d) => d.cases);
const { applied, dissent } = review.roundTwelve;
const support = (r) => r.evidence.filter((e) => e.note?.startsWith("„"));
const quote = (e) => /„([^“]+)“/.exec(e.note)[1].replace(/[.,;]$/, "");

it("changes exactly what both votes and the decisions say", () => {
  const count = (list, p) => list.filter((r) => r.p === p).length;
  expect([base.length, relations.length]).toEqual([837, 838]);
  expect(["triggers", "related_to", "requires", "governed_by", "evidence_for"].map((p) => [count(base, p), count(relations, p)])).toEqual([[63, 63], [140, 140], [101, 101], [366, 366], [18, 19]]);
  const adopted = rows.filter((r) => r.result === "adopt" && !withheld.includes(r.case));
  const decided = decisions.filter((d) => d.relation).map(({ relation: r }) => relations.find((x) => x.s === r.s && x.p === r.p && x.o === r.o).id);
  expect([...diff.added].sort()).toEqual([...adopted.map((r) => idOf(r.case)), ...decided].sort());
  const gone = rows.filter((r) => r.kind === "check_link" && (r.result !== "keep" || removedByCorrection.includes(r.case))).map((r) => idOf(r.case));
  const replaced = adopted.flatMap((r) => cases.get(r.case).proposal.replaces ?? []);
  expect([...diff.removed].sort()).toEqual([...gone, ...replaced].sort());
  expect(diff.changed).toEqual(relations.filter((r) => before.has(r.id) && JSON.stringify(before.get(r.id)) !== JSON.stringify(r)).map((r) => r.id));
  const touched = new Set([
    ...applied.periods.map((x) => x.relationId),
    ...applied.quotes.map((x) => x.relationId),
    ...applied.exceptions.map((x) => x.relationId),
    ...(corrections.evidence ?? []).map((x) => idOf(x.case)),
    ...(corrections.comments ?? []).map((x) => x.relationId ?? idOf(x.case)),
    ...(applied.hygiene?.removedModelCited ?? []).map((x) => x.relationId),
    ...(applied.hygiene?.deduplicated ?? []).map((x) => x.relationId),
  ]);
  for (const id of diff.changed) expect(touched.has(id), id).toBe(true);
  for (const name of ["concepts.json", "norms.json", "sources.json"]) expect(file(`releases/0.8.0/${name}`)).toBe(file(`releases/0.7.0/${name}`));
});

it("keeps out what was rejected, withheld, removed by correction or a control", () => {
  expect(withheld).toEqual(["R12-B06", "R12-B37", "R12-B47", "R12-B26", "R12-B44"]);
  expect(removedByCorrection).toEqual(["R12-A32"]);
  for (const r of rows.filter((x) => x.kind === "add_link" && (x.result === "keep" || withheld.includes(x.case)))) expect(byId.has(idOf(r.case)), r.case).toBe(false);
  for (const key of removedByCorrection) expect(byId.has(idOf(key)), key).toBe(false);
});

it("says beside each triggers link how the consequence follows, and null where the reviewers differ", () => {
  const facts = new Map(review.statements.filter((s) => s.triggers).map((s) => [s.relationId, s.triggers]));
  expect([...facts.keys()].sort()).toEqual(relations.filter((r) => r.p === "triggers").map((r) => r.id));
  for (const row of rows.filter((r) => byId.get(idOf(r.case))?.p === "triggers")) expect(facts.get(idOf(row.case))).toMatchObject({ effect: row.effect ?? null, start: row.start ?? null });
  expect(relations.some((r) => "effect" in r || "start" in r)).toBe(false);
});

it("shows doubt where counted reviewers did not keep a link, and leaves older counts alone", () => {
  const old = new Map(baseAssessments.map((a) => [a.relationId, a]));
  const recounted = new Set([...diff.added, ...applied.periods.map((p) => p.relationId)]);
  for (const a of assessments.filter((x) => !recounted.has(x.relationId))) {
    const d = dissent.find((x) => x.relationId === a.relationId);
    expect(a).toEqual({ ...old.get(a.relationId), ...(d ? { later: { round: "pruefrunde-12", asked: 4, agree: d.keep } } : {}) });
  }
  expect(dissent.filter((d) => !d.settled).map((d) => d.case)).toEqual(corrections.open.find((x) => x.id === "unsettled").cases);
  // Decided after the count: no vote names this type, and the numbers say so.
  for (const { relationId } of applied.retyped) expect(assessments.find((a) => a.relationId === relationId)).toMatchObject({ agree: 0, agreement: "disputed" });
});

it("names every link that shares its only quote with the requires link running back", () => {
  const shared = applied.added.filter(({ relationId }) => {
    const r = byId.get(relationId), back = relations.find((x) => r.p === "triggers" && x.p === "requires" && x.s === r.o && x.o === r.s);
    return back && new Set([...support(r), ...support(back)].map(quote)).size === 1;
  });
  expect(shared.map((x) => x.case)).toEqual(sharedAllowed);
});

it("carries every link by a quote and every exception as a marked citation, through both converters", () => {
  const parts = Object.fromEntries(["manifest", "concepts", "norms"].map((n) => [n, JSON.parse(file(`releases/0.8.0/${n}.json`))]));
  const release = { ...parts, relations, modelAssessments: assessments, expertStatus: statuses };
  const packed = new Map(releaseToPackage(release).relations.map((r) => [r.id, r]));
  const linked = new Map(releaseToJsonLd(release)["@graph"].map((n) => [decodeURIComponent(n["@id"]).split("/relation/")[1], n]));
  for (const id of diff.added) expect(support(byId.get(id)).length, id).toBeGreaterThan(0);
  const marked = /^(Ausnahme|Entsprechende Anwendung): „/;
  expect(applied.exceptions).toHaveLength(30);
  for (const { case: key, relationId, exceptions } of applied.exceptions) for (const named of exceptions) {
    const { fundstelle, quote: words } = corrections.exceptions.find((e) => e.named === named);
    const has = (list) => list.some((e) => marked.test(e.note ?? "") && e.note.includes(words.slice(0, 30)));
    expect(has(byId.get(relationId).evidence), `${key} ${fundstelle}`).toBe(true);
    expect(has(packed.get(relationId).evidence), key).toBe(true);
    expect(has(linked.get(relationId)["mtl:evidence"].map((e) => ({ note: e["rdfs:comment"]?.["@value"] }))), key).toBe(true);
    expect(support(byId.get(relationId)).some((e) => e.note.includes(words)), `${key}: also as support`).toBe(false);
  }
});

it("claims no expert review", () => {
  expect(statuses.every((s) => s.status === "offen")).toBe(true);
  expect(relations.every((r) => r.evidenceStatus === "ausstehend")).toBe(true);
  expect(review.statements.every((s) => byId.has(s.relationId))).toBe(true);
});
