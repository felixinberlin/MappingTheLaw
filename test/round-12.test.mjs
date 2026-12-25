// SPDX-License-Identifier: Apache-2.0
// Round 12 (`triggers`): the counting rule and the discovery check, tried with made-up answers before the first real one.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readVote, tally } from "../data/reviews/round-12/tally.mjs";
import { sift } from "../data/reviews/round-12/discover.mjs";
import release from "../data/releases/0.7.0/relations.json";
import rule from "../data/reviews/round-12/rule.json";
import { proposals } from "../data/reviews/round-12/proposals.json";
import { declined } from "../data/reviews/round-12/declined.json";
import result from "../data/reviews/round-12/result.json";
import discovery from "../data/reviews/round-12/discovery.json";

const file = (name) => readFileSync(new URL(`../data/reviews/round-12/${name}`, import.meta.url), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const check = (id, s, o, widerConcepts = []) => ({ case: id, kind: "check_link", subject: { id: s, widerConcepts }, object: { id: o }, link: { applicability: { mode: "atemporal" } } });
const add = (id, s, o) => ({ case: id, kind: "add_link", subject: { id: s, widerConcepts: [] }, object: { id: o } });
const vote = (provider, id, decision, more = {}) => ({ reviewer: `${provider}-1`, provider, case: id, decision, effect: "law", start: "occurs", ...more });
const both = (id, decision, more) => [vote("google", id, decision, more), vote("openai", id, decision, more)];
const change = (p) => ({ relation: { s: "concept:A", p, o: "concept:B" } });
const since = (from) => ({ applicability: { mode: "open_ended", from } });
const one = (c, votes, controls) => tally({ rule, cases: [c], votes, controls }).rows[0];

describe("round 12: counting", () => {
  const link = check("A1", "A", "B"), fresh = add("B1", "A", "B");
  it("changes a link only when Google and OpenAI name the same result", () => {
    expect(one(link, both("A1", "remove")).result).toBe("remove");
    expect(one(link, both("A1", "change", change("requires"))).result).toBe("concept:A|requires|concept:B");
    expect(one(link, both("A1", "keep")).result).toBe("keep");
    expect(one(link, both("A1", "offen")).result).toBe("keep");
    expect(one(link, [vote("google", "A1", "remove"), vote("google", "A1", "remove")]).result).toBe("keep");
    expect(one(link, [vote("google", "A1", "remove"), vote("anthropic", "A1", "remove")]).result).toBe("keep");
    expect(one(link, [...both("A1", "remove"), vote("google", "A1", "keep"), vote("openai", "A1", "offen")]).result).toBe("keep");
    expect(one(link, [vote("google", "A1", "remove"), vote("openai", "A1", "change", change("related_to"))]))
      .toMatchObject({ result: "keep", followUp: "rejected without a shared result" });
  });
  it("records effect and start only when both name the same, and never lets them decide", () => {
    expect(one(link, both("A1", "keep"))).toMatchObject({ effect: "law", start: "occurs" });
    const split = one(link, [vote("google", "A1", "keep", { effect: "authority_may" }), vote("openai", "A1", "keep", { effect: "authority_should" })]);
    expect(split).toMatchObject({ result: "keep", effect: null, start: "occurs" });
    expect(one(link, both("A1", "remove"))).not.toHaveProperty("effect");
    expect(one(link, both("A1", "change", change("requires")))).not.toHaveProperty("effect");
    const turned = { relation: { s: "concept:B", p: "triggers", o: "concept:A" } };
    expect(one(link, both("A1", "change", turned))).toMatchObject({ result: "concept:B|triggers|concept:A", effect: "law" });
  });
  it("handles periods and exceptions like round 11", () => {
    expect(one(link, both("A1", "keep", since("2023-01-01"))).applicability).toEqual({ mode: "open_ended", from: "2023-01-01" });
    expect(one(link, both("A1", "keep", { applicability: { mode: "atemporal" } })).applicability).toBeUndefined();
    expect(one(fresh, both("B1", "adopt", since("2023-01-01"))).applicability).toEqual({ mode: "open_ended", from: "2023-01-01" });
    expect(one(fresh, [vote("google", "B1", "adopt", since("2023-01-01")), vote("openai", "B1", "adopt")]).applicability).toEqual({ mode: "unspecified" });
    expect(one(link, both("A1", "keep", { exceptions: ["§ 2"] })).exceptions).toEqual(["§ 2"]);
    expect(one(link, both("A1", "remove", { exceptions: ["§ 2"] })).exceptions).toBeUndefined();
  });
  it("never adopts a control and shows who accepted it", () => {
    const result = tally({ rule, cases: [fresh], votes: both("B1", "adopt"), controls: ["B1"] });
    expect(result.rows[0]).toMatchObject({ result: "keep", control: true });
    expect(result.rows[0]).not.toHaveProperty("effect");
    expect(result.reviewers.map((r) => r.controlsAccepted)).toEqual([1, 1]);
  });
  it("stops a new link next to its way back, and only notes a longer path or a circle", () => {
    const back = tally({ rule, cases: [check("A1", "B", "A"), fresh], votes: [...both("A1", "keep"), ...both("B1", "adopt")] });
    expect(back.rows[1]).toMatchObject({ result: "keep", followUp: "way back" });
    const cases = [check("A1", "A", "B"), check("A2", "B", "C"), add("B1", "A", "C"), add("B2", "C", "A")];
    const votes = [both("A1", "keep"), both("A2", "keep"), both("B1", "adopt"), both("B2", "keep")].flat();
    expect(tally({ rule, cases, votes }).rows[2]).toMatchObject({ result: "adopt", longerPath: ["concept:A", "concept:B", "concept:C"] });
    const round = [both("A1", "keep"), both("A2", "keep"), both("B1", "keep"), both("B2", "adopt")].flat();
    expect(tally({ rule, cases, votes: round }).rows[3]).toMatchObject({ result: "adopt", circle: ["concept:A", "concept:B", "concept:C"] });
  });
  it("lets a link give way to a wider one only if that one is adopted", () => {
    const cases = [check("A1", "SPECIAL", "B", ["concept:A"]), fresh];
    const kept = tally({ rule, cases, votes: [...both("A1", "remove"), ...both("B1", "keep")] });
    expect(kept.rows[0]).toMatchObject({ result: "keep", followUp: "wider link not adopted" });
    expect(tally({ rule, cases, votes: [...both("A1", "remove"), ...both("B1", "adopt")] }).rows[0].result).toBe("remove");
    expect(one(cases[0], both("A1", "remove")).result).toBe("remove");
  });
});

describe("round 12: vote files", () => {
  const cases = JSON.stringify([check("A1", "A", "B"), add("B1", "A", "B")]);
  const first = { case: "A1", decision: "keep", reason: "x", fundstelle: "§ 1", fragment: "vier Wörter stehen da", effect: "law", start: "occurs" };
  const read = (more = {}) => readVote({ reviewer: "r", provider: "google", casesSha256: sha(cases), answers: [{ ...first, ...more }, { case: "B1", decision: "keep", reason: "x" }] }, cases, (f) => f === "§ 1");
  it("needs a quote, an effect and a start for every triggers link", () => {
    expect(read()).toHaveLength(2);
    expect(() => read({ fundstelle: "§ 2" })).toThrow("quote not found");
    expect(() => read({ effect: undefined })).toThrow("effect is missing");
    expect(() => read({ start: "sometimes" })).toThrow("start is missing");
    expect(() => read({ decision: "change", ...change("triggers") })).toThrow("same link");
    expect(read({ decision: "change", ...change("requires"), effect: undefined, start: undefined })).toHaveLength(2);
    expect(read({ decision: "remove", fragment: "", effect: undefined, start: undefined })).toHaveLength(2);
  });
});

describe("round 12: discovery", () => {
  const graph = { concepts: new Map(["a", "b", "c", "d"].map((id) => [id, { label: id }])), triggers: [{ s: "a", o: "b" }] };
  graph.concepts.get("d").validity = { from: "2026-07-01", until: null };
  const list = { proposals: [{ s: "b", o: "c" }], declined: [{ s: "a", o: "d" }] };
  const candidate = (s, o, more) => ({ s, o, citation: "§ 1", quote: "vier Wörter stehen da", applicability: { mode: "atemporal" }, ...more });
  const run = (...candidates) => sift({ reviewer: "m", provider: "google", candidates }, graph, list, (c) => (c === "§ 1" ? null : "quote: not found"));
  it("lets only new pairs with an exact quote and a fitting period pass", () => {
    expect(run(candidate("a", "c")).usable).toEqual([{ s: "a", o: "c", applicability: { mode: "atemporal" }, citation: "§ 1", quote: "vier Wörter stehen da", from: "m" }]);
    const problem = (...c) => run(candidate(...c)).refused[0].problem;
    expect(problem("a", "x")).toBe("unknown concept");
    expect(problem("a", "b")).toBe("already in the release");
    expect(problem("b", "c")).toBe("already on the list");
    expect(problem("a", "d")).toBe("declined before the round");
    expect(problem("b", "a")).toBe("the way back is already there");
    expect(problem("a", "c", { quote: "nur drei Wörter" })).toBe("quote shorter than four words");
    expect(problem("a", "c", { citation: "§ 2" })).toBe("quote: not found");
    expect(problem("a", "c", { applicability: undefined })).toBe("no period");
    expect(problem("c", "d", { applicability: { mode: "open_ended", from: "2020-01-01" } })).toContain("starts 2026-07-01");
    expect(run(candidate("a", "c"), candidate("a", "c"))).toMatchObject({ usable: { length: 1 }, refused: [{ problem: "already on the list" }] });
  });
});

describe("round 12: case files", () => {
  const a = JSON.parse(file("cases-a.json")), b = JSON.parse(file("cases-b.json"));
  const held = release.filter((r) => r.p === "triggers");
  const key = (x) => `${x.s}|${x.o}`;
  it("asks about every triggers link of 0.7.0 once, and about new ones only in part B", () => {
    expect(a.map((c) => c.link.relationId).sort()).toEqual(held.map((r) => r.id).sort());
    expect(b).toHaveLength(proposals.length);
    expect(new Set([...held, ...proposals, ...declined].map(key)).size).toBe(held.length + proposals.length + declined.length);
    expect(rule.casesSha256).toEqual({ a: sha(file("cases-a.json")), b: sha(file("cases-b.json")) });
  });
  it("offers every concept to the discovery round with the links it has", () => {
    expect(discovery).toHaveLength(269);
    expect(discovery.flatMap((c) => c.triggers)).toHaveLength(held.length);
  });
  it("gives no hint which cases are controls", () => {
    expect(new Set(b.map((c) => Object.keys(c).join())).size).toBe(1);
    for (const name of ["cases-b.json", "proposals.json", "declined.json"]) expect(file(name)).not.toMatch(/control|kontroll/i);
  });
  it("is a draft until every modelling rule is decided", () => {
    const open = rule.modelling.rules.filter((r) => !r.decidedAt);
    if (rule.fixedAt) expect(open).toEqual([]);
    else for (const name of ["votes-a", "votes-b", "controls.json"]) expect(existsSync(new URL(`../data/reviews/round-12/${name}`, import.meta.url))).toBe(false);
  });
});

describe("round 12: result", () => {
  it("is what the rule gives for the published votes and controls", () => {
    const texts = { a: file("cases-a.json"), b: file("cases-b.json") };
    const cases = [...JSON.parse(texts.a), ...JSON.parse(texts.b)];
    expect(sha(file("controls.json"))).toBe(rule.controlsSha256);
    const controls = JSON.parse(file("controls.json")).controls.map(({ s, o }) => cases.find((c) => c.proposal?.s === s && c.proposal.o === o).case);
    // The quotes were checked against the statute archive by review.mjs; the archive is not part of the repository.
    const votes = ["a", "b"].flatMap((part) => readdirSync(new URL(`../data/reviews/round-12/votes-${part}/`, import.meta.url)).sort()
      .flatMap((name) => readVote(JSON.parse(file(`votes-${part}/${name}`)), texts[part], () => true)));
    expect(tally({ rule, cases, votes, controls })).toEqual(result);
    expect(controls).toHaveLength(5);
    expect(result.reviewers.every((r) => r.controlsAccepted === 0)).toBe(true);
    const count = (kind, value) => result.rows.filter((r) => r.kind === kind && r.result === value).length;
    expect([count("check_link", "keep"), count("check_link", "remove"), count("add_link", "adopt")]).toEqual([50, 12, 28]);
  });
});
