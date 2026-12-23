// SPDX-License-Identifier: Apache-2.0
// Round 11 (`requires`): the counting rule, tried with made-up votes before the first real one, and the case files.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { longerPath, readVote, tally } from "../data/reviews/round-11/tally.mjs";
import { dateHints } from "../data/reviews/round-11/build-cases.mjs";
import release from "../data/releases/0.6.0/relations.json";
import rule from "../data/reviews/round-11/rule.json";
import { proposals } from "../data/reviews/round-11/proposals.json";
import { declined } from "../data/reviews/round-11/declined.json";
import result from "../data/reviews/round-11/result.json";
import { decisions } from "../data/reviews/round-11/decisions.json";

const file = (name) => readFileSync(new URL(`../data/reviews/round-11/${name}`, import.meta.url), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const check = (id, s, o, applicability = { mode: "atemporal" }) => ({ case: id, kind: "check_link", subject: { id: s }, object: { id: o }, link: { applicability } });
const add = (id, s, o) => ({ case: id, kind: "add_link", subject: { id: s }, object: { id: o } });
const vote = (provider, id, decision, more = {}) => ({ reviewer: `${provider}-1`, provider, case: id, decision, ...more });
const both = (id, decision, more) => [vote("google", id, decision, more), vote("openai", id, decision, more)];
const change = (p) => ({ relation: { s: "concept:A", p, o: "concept:B" } });
const since = (from) => ({ applicability: { mode: "open_ended", from } });
const one = (c, votes, controls) => tally({ rule, cases: [c], votes, controls }).rows[0];

describe("round 11: counting", () => {
  const link = check("A1", "A", "B");
  it("changes a link only when Google and OpenAI name the same result", () => {
    expect(one(link, both("A1", "remove")).result).toBe("remove");
    expect(one(link, both("A1", "change", change("related_to"))).result).toBe("concept:A|related_to|concept:B");
    expect(one(link, both("A1", "keep")).result).toBe("keep");
    expect(one(link, both("A1", "offen")).result).toBe("keep");
    expect(one(link, [vote("google", "A1", "remove"), vote("openai", "A1", "keep")])).toMatchObject({ result: "keep" });
    expect(one(link, [vote("google", "A1", "remove"), vote("google", "A1", "remove")]).result).toBe("keep");
  });
  it("keeps a link rejected for different results and puts it on the follow-up list", () => {
    const row = one(link, [vote("google", "A1", "remove"), vote("openai", "A1", "change", change("related_to"))]);
    expect(row).toMatchObject({ result: "keep", followUp: "rejected without a shared result" });
    expect(one(link, [vote("google", "A1", "remove"), vote("openai", "A1", "offen")]).followUp).toBeUndefined();
  });
  it("lists a Claude vote without counting it, and allows one other counted vote at most", () => {
    expect(one(link, [vote("google", "A1", "remove"), vote("anthropic", "A1", "remove")]).result).toBe("keep");
    expect(one(link, [...both("A1", "remove"), vote("anthropic", "A1", "keep"), vote("openai", "A1", "keep")])).toMatchObject({ result: "remove", votes: { length: 4 } });
    expect(one(link, [...both("A1", "remove"), vote("google", "A1", "keep"), vote("openai", "A1", "offen")]).result).toBe("keep");
  });
  it("changes the period of a kept link only when both name the same other one", () => {
    expect(one(link, both("A1", "keep", since("2023-01-01"))).applicability).toEqual({ mode: "open_ended", from: "2023-01-01" });
    expect(one(link, [vote("google", "A1", "keep", since("2023-01-01")), vote("openai", "A1", "keep", since("2024-01-01"))]).applicability).toBeUndefined();
    expect(one(link, both("A1", "keep", { applicability: { mode: "atemporal" } })).applicability).toBeUndefined();
    expect(one(link, both("A1", "change", change("related_to"))).applicability).toEqual({ mode: "unspecified" });
  });
  it("records an exception only when both name the provision, and only for a link that holds", () => {
    const ex = (...exceptions) => ({ exceptions });
    expect(one(link, [vote("google", "A1", "keep", ex("§ 1", "§ 2")), vote("openai", "A1", "keep", ex("§ 2"))]).exceptions).toEqual(["§ 2"]);
    expect(one(link, both("A1", "remove", ex("§ 2"))).exceptions).toBeUndefined();
  });
  it("adds a link with a shared period, otherwise unspecified, and never a control", () => {
    const c = add("B1", "A", "B");
    expect(one(c, both("B1", "adopt", since("2023-01-01")))).toMatchObject({ result: "adopt", applicability: { mode: "open_ended", from: "2023-01-01" } });
    expect(one(c, [vote("google", "B1", "adopt", since("2023-01-01")), vote("openai", "B1", "adopt")]).applicability).toEqual({ mode: "unspecified" });
    expect(one(c, [vote("google", "B1", "adopt"), vote("openai", "B1", "keep")]).result).toBe("keep");
    const result = tally({ rule, cases: [c], votes: both("B1", "adopt"), controls: ["B1"] });
    expect(result.rows[0]).toMatchObject({ result: "keep", control: true });
    expect(result.reviewers).toEqual([{ reviewer: "google-1", controlsAccepted: 1 }, { reviewer: "openai-1", controlsAccepted: 1 }]);
  });
  it("stops a new link that is only a shortcut or closes a circle after the count", () => {
    const cases = [check("A1", "B", "C"), add("B1", "A", "B"), add("B2", "A", "C"), add("B3", "C", "B")];
    const votes = [both("A1", "keep"), both("B1", "adopt"), both("B2", "adopt"), both("B3", "adopt")].flat();
    expect(tally({ rule, cases, votes }).rows.map((r) => [r.case, r.result, r.followUp])).toEqual([
      ["A1", "keep", undefined], ["B1", "adopt", undefined], ["B2", "keep", "shortcut"], ["B3", "keep", "circle"]]);
    const removed = [...both("A1", "remove"), ...both("B1", "adopt"), ...both("B2", "adopt"), ...both("B3", "keep")];
    expect(tally({ rule, cases, votes: removed }).rows[2].result).toBe("adopt");
  });
  it("finds a longer path and reads dates", () => {
    const links = [{ s: "A", o: "B" }, { s: "B", o: "C" }, { s: "A", o: "C" }, { s: "C", o: "B" }];
    expect(longerPath(links, "A", "C")).toEqual(["A", "B", "C"]);
    expect(longerPath(links, "B", "C")).toBeNull();
    const ended = { label: "X", validity: { from: "2005-01-01", until: "2022-12-31" } };
    expect(dateHints({ mode: "atemporal" }, [ended, { label: "Y" }])).toHaveLength(1);
    expect(dateHints({ mode: "unspecified" }, [ended])).toEqual([]);
    expect(dateHints({ mode: "bounded", from: "2005-01-01", until: "2022-12-31" }, [ended])).toEqual([]);
    expect(dateHints({ mode: "open_ended", from: "2023-01-01" }, [{ label: "Z", validity: { from: "2026-07-01", until: null } }])).toHaveLength(1);
  });
});

describe("round 11: vote files", () => {
  const cases = JSON.stringify([check("A1", "A", "B"), add("B1", "A", "B")]);
  const answers = [
    { case: "A1", decision: "keep", reason: "x", fundstelle: "§ 1", fragment: "vier Wörter stehen da" },
    { case: "B1", decision: "keep", reason: "x" },
  ];
  const read = (more = {}, first = {}) => readVote({ reviewer: "r", provider: "google", casesSha256: sha(cases), answers: [{ ...answers[0], ...first }, answers[1]], ...more }, cases, (f) => f === "§ 1");
  it("accepts a complete file and refuses gaps, wrong quotes and wrong cases", () => {
    expect(read()).toHaveLength(2);
    expect(() => read({ casesSha256: "x" })).toThrow("other case file");
    expect(() => read({ answers: [answers[0]] })).toThrow("not every case");
    expect(() => read({ answers: [answers[0], answers[0]] })).toThrow("twice");
    expect(() => read({}, { fundstelle: "§ 2" })).toThrow("quote not found");
    expect(() => read({}, { fragment: "nur drei Wörter" })).toThrow("quote not found");
    expect(() => read({}, { decision: "adopt" })).toThrow("adopt");
    expect(() => read({}, { decision: "change", ...change("requires") })).toThrow("same link");
    expect(() => read({}, { decision: "change" })).toThrow("full relation");
    expect(read({}, { decision: "remove", fragment: "" })).toHaveLength(2);
  });
});

describe("round 11: case files", () => {
  const a = JSON.parse(file("cases-a.json")), b = JSON.parse(file("cases-b.json"));
  it("asks about every requires link of 0.6.0 once, and about new ones only in part B", () => {
    const ids = release.filter((r) => r.p === "requires").map((r) => r.id).sort();
    expect(a.map((c) => c.link.relationId).sort()).toEqual(ids);
    expect(b).toHaveLength(proposals.length);
    expect(b.some((c) => ids.includes(c.proposal.relationId))).toBe(false);
    const key = (x) => `${x.s}|${x.o}`;
    expect(proposals.map(key).filter((x) => declined.map(key).includes(x))).toEqual([]);
    expect(rule.casesSha256).toEqual({ a: sha(file("cases-a.json")), b: sha(file("cases-b.json")) });
  });
  it("gives no hint which cases are controls", () => {
    const shape = (c) => Object.keys(c).join();
    expect(new Set(b.map(shape)).size).toBe(1);
    for (const name of ["cases-b.json", "proposals.json", "declined.json"]) expect(file(name)).not.toMatch(/control|kontroll/i);
  });
});

describe("round 11: result", () => {
  const texts = { a: file("cases-a.json"), b: file("cases-b.json") };
  const cases = [...JSON.parse(texts.a), ...JSON.parse(texts.b)];
  it("is what the rule gives for the published votes and controls", () => {
    expect(sha(file("controls.json"))).toBe(rule.controlsSha256);
    const controls = JSON.parse(file("controls.json")).controls.map(({ s, o }) => cases.find((c) => c.proposal?.s === s && c.proposal.o === o).case);
    // The quotes were checked against the statute archive by review.mjs; the archive is not part of the repository.
    const votes = ["a", "b"].flatMap((part) => readdirSync(new URL(`../data/reviews/round-11/votes-${part}/`, import.meta.url)).sort()
      .flatMap((name) => readVote(JSON.parse(file(`votes-${part}/${name}`)), texts[part], () => true)));
    expect(tally({ rule, cases, votes, controls })).toEqual(result);
    expect(controls).toHaveLength(5);
    expect(result.reviewers.every((r) => r.controlsAccepted === 0)).toBe(true);
  });
  it("keeps the later decisions apart from the votes", () => {
    const row = (id) => result.rows.find((r) => r.case === id);
    const [date, quote] = decisions;
    expect(row("R11-A82")).toMatchObject({ result: "keep" });
    expect(row("R11-A82").applicability).toBeUndefined();
    expect(date.before).toEqual(cases.find((c) => c.case === "R11-A82").link.applicability);
    expect(quote.cases.map((id) => row(id).result)).toEqual(["keep", "adopt", "adopt"]);
  });
});
