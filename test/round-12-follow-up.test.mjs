// SPDX-License-Identifier: Apache-2.0
// Second vote of round 12: counting old and new votes together, tried with made-up answers before the first real one.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { countAgain, readSecondVote } from "../data/reviews/round-12/follow-up/tally.mjs";
import { readVote, tally } from "../data/reviews/round-12/tally.mjs";
import rule from "../data/reviews/round-12/rule.json";
import second from "../data/reviews/round-12/follow-up/rule.json";
import first from "../data/reviews/round-12/result.json";
import decisions from "../data/reviews/round-12/decisions.json";
import counted from "../data/reviews/round-12/follow-up/result.json";
import reading from "../data/reviews/round-12/follow-up/second-reading.json";
import release from "../data/releases/0.7.0/relations.json";

const file = (name) => readFileSync(new URL(`../data/reviews/round-12/${name}`, import.meta.url), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const node = (s, o) => ({ subject: { id: s, widerConcepts: [] }, object: { id: o } });
const check = (id, s, o) => ({ case: id, kind: "check_link", ...node(s, o), link: { applicability: { mode: "atemporal" } } });
const add = (id, s, o, p = "triggers") => ({ case: id, kind: "add_link", ...node(s, o), proposal: { p } });
const vote = (reviewer, id, decision, more = {}) => ({ reviewer, provider: reviewer.split("-")[0], case: id, decision, effect: "law", start: "occurs", ...more });

describe("second vote of round 12: counting", () => {
  /** g1 and o1 voted first, g2 and o2 now. */
  const run = (c, [g1, o1], [g2, o2], more = {}) => {
    const firstVotes = [vote("google-1", c.case, g1), vote("openai-1", c.case, o1)];
    const newVotes = [vote("google-2", c.case, g2, more), vote("openai-2", c.case, o2, more)];
    const start = tally({ rule, cases: [c], votes: firstVotes });
    return countAgain({ rule, cases: [c], firstVotes, second: [c], newVotes, controls: [], first: start }).rows[0];
  };
  it("settles a split case when three of four agree", () => {
    expect(run(check("A1", "A", "B"), ["keep", "remove"], ["remove", "remove"])).toMatchObject({ before: "keep", result: "remove", settled: true });
    expect(run(check("A1", "A", "B"), ["keep", "remove"], ["keep", "keep"])).toMatchObject({ result: "keep", settled: true });
    expect(run(add("B1", "A", "B"), ["adopt", "keep"], ["adopt", "adopt"])).toMatchObject({ before: "keep", result: "adopt", settled: true, effect: "law" });
  });
  it("changes nothing when it stays two against two", () => {
    expect(run(check("A1", "A", "B"), ["keep", "remove"], ["keep", "remove"])).toMatchObject({ result: "keep", settled: false });
    expect(run(check("A1", "A", "B"), ["keep", "keep"], ["remove", "remove"])).toMatchObject({ result: "keep", settled: false });
    expect(run(add("B1", "A", "B"), ["adopt", "adopt"], ["keep", "keep"])).toMatchObject({ before: "adopt", result: "keep", settled: false });
    expect(run(check("A1", "A", "B"), ["offen", "remove"], ["remove", "offen"])).toMatchObject({ result: "keep", settled: false });
  });
  it("needs both new votes for the new case, and a shared period", () => {
    const c = add("C1", "A", "B", "evidence_for"), since = { applicability: { mode: "open_ended", from: "2026-07-01" } };
    const count = (...newVotes) => countAgain({ rule, cases: [], firstVotes: [], second: [c], newVotes, controls: [], first: { rows: [] } }).rows[0];
    expect(count(vote("google-2", "C1", "adopt", since), vote("openai-2", "C1", "adopt", since))).toMatchObject({ result: "adopt", settled: true, ...since });
    expect(count(vote("google-2", "C1", "adopt", since), vote("openai-2", "C1", "adopt")).applicability).toEqual({ mode: "unspecified" });
    expect(count(vote("google-2", "C1", "adopt", since), vote("openai-2", "C1", "keep"))).toMatchObject({ result: "keep", settled: false });
    expect(count(vote("google-2", "C1", "keep"), vote("openai-2", "C1", "keep"))).toMatchObject({ result: "keep", settled: true });
  });
  it("shows a case outside the list that changes because of the new votes", () => {
    const cases = [check("A1", "B", "A"), add("B1", "A", "B")];
    const firstVotes = ["google-1", "openai-1"].flatMap((r) => [vote(r, "A1", r === "google-1" ? "keep" : "remove"), vote(r, "B1", "adopt")]);
    const start = tally({ rule, cases, votes: firstVotes });
    const newVotes = [vote("google-2", "A1", "remove"), vote("openai-2", "A1", "remove")];
    const result = countAgain({ rule, cases, firstVotes, second: [cases[0]], newVotes, controls: [], first: start });
    expect(start.rows[1]).toMatchObject({ result: "keep", followUp: "way back" });
    expect(result.sideEffects).toMatchObject([{ case: "B1", before: { result: "keep" }, after: { result: "adopt" } }]);
  });
  it("needs a new vote from both providers under a new name", () => {
    const c = check("A1", "A", "B"), firstVotes = [vote("google-1", "A1", "keep"), vote("openai-1", "A1", "remove")];
    const count = (...newVotes) => countAgain({ rule, cases: [c], firstVotes, second: [c], newVotes, controls: [], first: tally({ rule, cases: [c], votes: firstVotes }) });
    expect(() => count(vote("google-2", "A1", "keep"))).toThrow("no new vote from openai");
    expect(() => count(vote("google-1", "A1", "keep"), vote("openai-2", "A1", "keep"))).toThrow("same name");
  });
  it("asks for effect and start only where the case is about triggers", () => {
    const text = JSON.stringify([check("A1", "A", "B"), add("C1", "A", "B", "evidence_for")]);
    const quote = { fundstelle: "§ 1", fragment: "vier Wörter stehen da" };
    const read = (a, c) => readSecondVote({ reviewer: "r", provider: "google", casesSha256: sha(text), answers: [{ case: "A1", reason: "x", ...a }, { case: "C1", reason: "x", ...c }] }, text, (f) => f === "§ 1");
    const keep = { decision: "keep", effect: "law", start: "occurs", ...quote };
    expect(read(keep, { decision: "adopt", ...quote })).toHaveLength(2);
    expect(() => read({ ...keep, effect: undefined }, { decision: "keep" })).toThrow("effect is missing");
    expect(() => read(keep, { decision: "adopt" })).toThrow("quote not found");
    expect(() => read(keep, { decision: "change" })).toThrow("change");
  });
});

describe("second vote of round 12: case file", () => {
  const cases = JSON.parse(file("follow-up/cases.json")), whole = [...JSON.parse(file("cases-a.json")), ...JSON.parse(file("cases-b.json"))];
  it("takes the cases over word for word and adds one", () => {
    expect(cases).toHaveLength(24);
    for (const { alsoRead, readTogether, ...c } of cases.slice(0, -1)) expect(c).toEqual(whole.find((x) => x.case === c.case));
    expect(cases.at(-1).proposal.p).toBe("evidence_for");
    expect(second.casesSha256).toBe(sha(file("follow-up/cases.json")));
  });
  it("covers every case the first two reviewers disagreed on", () => {
    const split = first.rows.filter((r) => new Set(r.votes.map((v) => v.decision)).size > 1).map((r) => r.case);
    expect(split).toHaveLength(21);
    expect(split.filter((id) => !second.cases.includes(id))).toEqual([]);
  });
  it("does not tell the reviewers how the first vote went", () => {
    for (const name of ["follow-up/README.md", "follow-up/rule.json", "follow-up/cases.json"]) expect(file(name)).not.toMatch(/adopted in the first|uneins|split/i);
  });
  it("counts the real first votes without a change when the new ones repeat them", () => {
    const texts = { a: file("cases-a.json"), b: file("cases-b.json") };
    const firstVotes = ["a", "b"].flatMap((p) => readdirSync(new URL(`../data/reviews/round-12/votes-${p}/`, import.meta.url)).sort()
      .flatMap((name) => readVote(JSON.parse(file(`votes-${p}/${name}`)), texts[p], () => true)));
    const controls = JSON.parse(file("controls.json")).controls.map(({ s, o }) => whole.find((c) => c.proposal?.s === s && c.proposal.o === o).case);
    const newVotes = [...firstVotes.filter((v) => second.cases.includes(v.case)).map((v) => ({ ...v, reviewer: `${v.provider}-again` })),
      ...["google", "openai"].map((p) => vote(`${p}-again`, "R12-C01", "keep"))];
    const again = countAgain({ rule, cases: whole, firstVotes, second: cases, newVotes, controls, first });
    expect(again.sideEffects).toEqual([]);
    expect(again.rows.filter((r) => r.before && r.before !== r.result)).toEqual([]);
    expect(again.rows.filter((r) => r.settled).map((r) => r.case)).toEqual(["R12-A57", "R12-B10", "R12-C01"]);
  });
  it("keeps the later decisions apart from the votes", () => {
    expect(first.rows.find((r) => r.case === "R12-A60").result).toContain("|requires|");
    for (const { relation } of decisions.decisions.filter((d) => d.relation)) {
      expect(release.some((r) => r.s === relation.s && r.o === relation.o && r.p === relation.p)).toBe(false);
    }
  });
});

describe("second vote of round 12: result", () => {
  const texts = { a: file("cases-a.json"), b: file("cases-b.json"), second: file("follow-up/cases.json") };
  const whole = [...JSON.parse(texts.a), ...JSON.parse(texts.b)], extra = JSON.parse(texts.second);
  const votes = (folder) => readdirSync(new URL(`../data/reviews/round-12/${folder}/`, import.meta.url)).sort().map((name) => JSON.parse(file(`${folder}/${name}`)));
  const caseOf = (id) => whole.find((c) => c.case === id) ?? extra.find((c) => c.case === id);
  const ends = (id) => [`concept:${caseOf(id).subject.id}`, `concept:${caseOf(id).object.id}`];
  /** The final result per case: the second count where there is one, else the first. */
  const rows = [...first.rows.filter((r) => !counted.rows.some((x) => x.case === r.case)), ...counted.rows];
  const key = (s, p, o) => `${s}|${p}|${o}`;
  /** The graph of 0.7.0 with every counted change and decision, without the links in `withheld`. */
  const graph = (withheld = []) => {
    const added = rows.filter((r) => r.result === "adopt" && !withheld.includes(r.case));
    const gone = new Set(rows.filter((r) => r.kind === "check_link" && r.result !== "keep").map((r) => key(ends(r.case)[0], "triggers", ends(r.case)[1])));
    const replaced = new Set(added.flatMap((r) => caseOf(r.case).proposal.replaces ?? []));
    return [...release.filter((r) => !gone.has(key(r.s, r.p, r.o)) && !replaced.has(r.id)).map((r) => [r.s, r.p, r.o]),
      ...added.map((r) => [ends(r.case)[0], caseOf(r.case).proposal.p, ends(r.case)[1]]),
      ...decisions.decisions.filter((d) => d.relation).map(({ relation: r }) => [r.s, r.p, r.o])];
  };

  it("is what the published votes give", () => {
    const firstVotes = ["a", "b"].flatMap((p) => votes(`votes-${p}`).flatMap((v) => readVote(v, texts[p], () => true)));
    const newVotes = votes("follow-up/votes").flatMap((v) => readSecondVote(v, texts.second, () => true));
    const controls = JSON.parse(file("controls.json")).controls.map(({ s, o }) => whole.find((c) => c.proposal?.s === s && c.proposal.o === o).case);
    expect(countAgain({ rule, cases: whole, firstVotes, second: extra, newVotes, controls, first })).toEqual(counted);
  });
  it("gives the published numbers, no duplicate, no circle and no lonely concept", () => {
    const size = (links) => [links.length, links.filter(([, p]) => p === "triggers").length];
    const links = graph();
    expect(size(links)).toEqual([844, 69]);
    expect(size(graph(reading.withhold.map((w) => w.case)))).toEqual([842, 67]);
    expect(new Set(links.map((l) => key(...l))).size).toBe(links.length);
    const next = Map.groupBy(links.filter(([, p]) => p === "triggers"), ([s]) => s);
    const reaches = (from, goal, seen = new Set()) => (next.get(from) ?? []).some(([, , o]) => o === goal || (!seen.has(o) && reaches(o, goal, seen.add(o))));
    expect([...next.keys()].filter((id) => reaches(id, id))).toEqual([]);
    const linked = (list) => new Set(list.filter(([, p]) => p !== "governed_by").flatMap(([s, , o]) => [s, o]));
    expect([...linked(release.map((r) => [r.s, r.p, r.o]))].filter((id) => id.startsWith("concept:") && !linked(links).has(id))).toEqual([]);
  });
  it("lets the second reading only propose: cases that change or stay, and the open ones by name", () => {
    const result = (id) => rows.find((r) => r.case === id)?.result;
    for (const { case: id, reason } of reading.withhold) expect([result(id), reason.length > 40]).toEqual(["adopt", true]);
    for (const { case: id } of [...reading.evidence, ...reading.scope]) expect(["adopt", "keep"]).toContain(result(id));
    expect(reading.unsettled).toEqual(counted.rows.filter((r) => r.kind === "check_link" && !r.settled).map((r) => r.case));
  });
});
