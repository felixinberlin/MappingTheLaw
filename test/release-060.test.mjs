// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { releaseRelationId } from "@mappingthelaw/core";
import review from "../data/releases/0.6.0/review.json";
import norms from "../data/releases/0.6.0/norms.json";
import relations from "../data/releases/0.6.0/relations.json";
import statuses from "../data/releases/0.6.0/expert-status.json";
import assessments from "../data/releases/0.6.0/model-assessments.json";
import diff from "../data/releases/0.6.0/diff-from-0.5.0.json";
import base from "../data/releases/0.5.0/relations.json";
import blind from "../data/reviews/release-0.6.0/blind.json";
import concepts from "../data/releases/0.6.0/concepts.json";
import baseConcepts from "../data/releases/0.5.0/concepts.json";
import sources from "../data/releases/0.6.0/sources.json";
import adopted8 from "../data/reviews/round-8/adopted.json";

const casesOf = (part) => JSON.parse(readFileSync(new URL(`../data/reviews/round-10/cases-${part}.json`, import.meta.url), "utf8"));
const textOf = (e) => (/^„([\s\S]*?)“/.exec(e.note ?? "")?.[1] ?? "").replace(/\s+/g, " ");
const relationOfConcept = (id) => relations.filter(r => r.s === `concept:${id}` && r.p === "governed_by");

it("keeps Round 7 (13 links) and Round 8 (48 links, 21 new norms) in 0.6.0 except for later decisions, all statements open", () => {
  const { entries: r7Entries, packetSha256, outcome: r7Outcome, voters } = review.roundSeven;
  expect(packetSha256).toBe(blind.packetSha256);
  expect(voters).toHaveLength(6);
  expect(r7Outcome).toMatchObject({ added: 13, open: 1, kept: 14, declinedBeforeBlindCheck: 4 });

  const { entries: r8Entries, outcome: r8Outcome } = review.roundEight;
  expect(r8Outcome).toMatchObject({
    added: 48,
    disputed: 4,
    open: 3,
    kept: 2,
    controls: 4,
    newNorms: 21,
    notProposed: 17,
  });

  const byId = new Map(relations.map(r => [r.id, r]));
  const normByKey = new Map(norms.map(n => [n.key, n]));
  expect(norms).toHaveLength(335);
  expect(byId.size).toBe(821);
  expect(relations.filter(r => r.p === "governed_by")).toHaveLength(366);
  expect(relations.filter(r => r.p === "related_to")).toHaveLength(136);

  const linkedNorms = new Set(relations.flatMap(r => [r.s, r.o]).filter(x => x.startsWith("norm:")));
  expect(linkedNorms.size).toBe(230);
  const conceptsWithNorm = new Set(relations.filter(r => r.p === "governed_by").map(r => r.s));
  expect(conceptsWithNorm.size).toBe(252);

  const openKeys7 = r7Entries.filter(e => !e.adopted && e.verdict === "offen").map(e => e.key);
  expect(openKeys7).toEqual(["r7:widerspruchsausschuss-36a"]);

  for (const e of r7Entries) {
    const { s, p, o } = e.proposal;
    const id = releaseRelationId(s, p, o);
    expect(byId.has(id)).toBe(e.adopted);
    if (!e.adopted) continue;
    expect(byId.get(id)).toMatchObject(e.proposal);
    const a = assessments.find(x => x.relationId === id);
    expect(a).toMatchObject({
      asked: 6,
      answered: 6,
      agree: e.tally.vorschlag,
      reject: e.tally.bisher,
      carried: 0,
      counterProposal: 0,
      agreement: e.tally.bisher > 0 ? "disputed" : "agreed",
    });
  }

  for (const norm of adopted8.norms) expect(normByKey.get(norm.key)).toEqual(norm);
  // One link of Round 8 moved from the double provision § 24 Abs. 1 Satz 1 SGB X to § 24 Abs. 1 SGB X.
  const moved = adopted8.relations.filter(r => !byId.has(r.id));
  expect(moved.map(r => [r.s, r.o])).toEqual([["concept:SGB10_P24_ANHOERUNG_ERSTATTUNG", "norm:sgb10_24_1s1"]]);
  const target = releaseRelationId(moved[0].s, moved[0].p, "norm:sgb10_24");
  expect(byId.get(target)).toEqual({ ...moved[0], id: target, o: "norm:sgb10_24" });
  const renumbered = new Set(review.corrections.applied.sentences.map(x => x.relationId));
  for (const rel of adopted8.relations.filter(r => r !== moved[0] && !renumbered.has(r.id))) expect(byId.get(rel.id)).toEqual(rel);
  const assessmentById = new Map(assessments.map(a => [a.relationId, a]));
  for (const a of adopted8.modelAssessments.filter(x => x.relationId !== moved[0].id)) expect(assessmentById.get(a.relationId)).toEqual(a);

  expect(r8Entries.filter(e => e.result === "offen").map(e => e.case)).toEqual(["R8-25", "R8-28", "R8-30"]);
  expect(r8Entries.filter(e => e.result === "bisher").map(e => e.case)).toEqual(["R8-26", "R8-27"]);
  expect(r8Entries.filter(e => e.control).every(e => !e.adopted)).toBe(true);
  expect(
    r8Entries
      .filter(e => e.adopted && assessmentById.get(e.relationId)?.agreement === "disputed")
      .map(e => e.case),
  ).toEqual(["R8-21", "R8-44", "R8-50", "R8-56"]);

  const expectedAdded = [
    ...r7Entries.filter(e => e.adopted).map(e => e.relationId),
    ...adopted8.relations.map(r => (r === moved[0] ? target : r.id)),
    ...review.roundTen.entries.flatMap(e => e.addLinks ?? []).map(l => l.relationId),
  ].filter(id => !review.corrections.applied.removed.includes(id)).sort();
  expect([...diff.added].sort()).toEqual(expectedAdded);
  // The digest covers citations, not quotes: unchanged links may gain quotes of removed doubles, or have a listed correction.
  const replaced = new Set(review.corrections.applied.evidence);
  for (const { evidence, ...r } of base.filter(x => !diff.removed.includes(x.id) && !diff.changed.includes(x.id))) {
    expect(byId.get(r.id)).toMatchObject(r);
    if (!replaced.has(r.id)) expect(byId.get(r.id).evidence).toEqual(expect.arrayContaining(evidence));
  }
  expect(diff.removed.every(id => !byId.has(id))).toBe(true);
  expect(statuses.every(a => a.status === "offen")).toBe(true);
});

it("applies the informed Rounds 9 and 10 with the rules fixed before the votes", () => {
  const byId = new Map(relations.map(r => [r.id, r]));
  const { roundNine, roundTen } = review;
  expect(roundNine.outcome).toEqual({ cases: 22, removed: 8, kept: 14 });
  expect(roundTen.outcome).toMatchObject({
    cases: 148, links: 12, offeredLinks: 39, newNorms: 36, removedLinks: 10, periodsApplied: 16, validities: 3, definitions: 27, definitionsToReword: 59,
  });
  for (const round of [roundNine, roundTen]) {
    expect(new Set(round.reviewers.map(r => r.provider))).toEqual(new Set(["google", "openai"]));
    expect(round.rule.type).toContain("not blind");
    for (const id of round.entries.flatMap(e => e.remove ?? [])) expect(byId.has(id)).toBe(false);
  }
  expect(norms.some(n => n.key === "sgb10_24_1s1")).toBe(false);
  for (const e of roundTen.entries.filter(x => x.kind === "period" && x.result === "change" && byId.has(x.relationId))) {
    expect(byId.get(e.relationId).applicability).toEqual(e.applicability);
    // Votes on the old period do not count for the new one.
    expect(assessments.find(a => a.relationId === e.relationId)).toMatchObject({ round: "pruefrunde-10", asked: 2, agree: 2, reject: 0 });
  }
});

it("never counts a correction as an adoption: the old definition stays when a reviewer wants other words", () => {
  const cases = new Map(casesOf("b").map(c => [c.case, c]));
  const now = new Map(concepts.map(c => [c.id, c]));
  const before = new Map(baseConcepts.map(c => [c.id, c]));
  const definitions = review.roundTen.entries.filter(e => e.kind === "definition");
  expect(definitions.filter(e => e.votes.every(v => v.decision === "fix"))).toHaveLength(19);
  const corrected = new Map(review.corrections.definitions.map(d => [d.conceptId, d.definition]));
  for (const e of definitions) {
    const adopted = e.votes.every(v => v.decision === "adopt");
    expect(e.result, e.case).toBe(adopted ? "change" : "keep");
    expect(now.get(e.concept).definition, e.case).toBe(corrected.get(e.concept) ?? (adopted ? cases.get(e.case).proposal.definition : before.get(e.concept).definition));
  }
});

it("keeps every quote of a removed link and names the day each law was saved", () => {
  const gone = base.filter(r => diff.removed.includes(r.id));
  expect(gone.length).toBeGreaterThan(0);
  for (const r of gone) {
    const kept = relationOfConcept(r.s.slice(8)).flatMap(x => x.evidence);
    for (const e of r.evidence) expect(kept.some(k => (e.note ? textOf(k).includes(textOf(e)) : k.fundstelle === e.fundstelle)), `${r.s} ${e.fundstelle}`).toBe(true);
  }
  expect(sources.retrieved).toBe("2026-12-02");
  expect(sources.laws.filter(l => l.retrieved).map(l => [l.officialAbbreviation, l.retrieved])).toEqual([["BEEG", "2026-12-22"]]);
  expect(norms.filter(n => n.quellenstand !== sources.retrieved).map(n => n.fundstelle)).toEqual(["§ 10 Abs. 5 BEEG"]);
});

it("records every correction made before publication, separately from the votes", () => {
  const { applied, definitions } = review.corrections;
  expect(Object.fromEntries(Object.entries(applied).map(([k, v]) => [k, v.length]))).toEqual({ definitions: 23, removed: 1, periods: 2, evidence: 10, sentences: 7 });
  const now = new Map(concepts.map(c => [c.id, c]));
  for (const d of definitions) expect(now.get(d.conceptId).definition).toBe(d.definition);
  // No model has judged these two periods.
  for (const { relationId } of applied.periods) expect(assessments.find(a => a.relationId === relationId)).toMatchObject({ asked: 0, agree: 0, agreement: "unknown" });
  // Rules that ended on 27 March 2026 no longer quote the wording in force since 23 April 2026.
  const ended = relations.filter(r => r.applicability.until === "2026-03-27");
  expect(ended).toHaveLength(7);
  for (const r of ended) expect(JSON.stringify(r.evidence)).not.toMatch(/Minderungszeitraums von einem Monat|eine zumutbare Arbeit nicht aufnehmen/);
});
