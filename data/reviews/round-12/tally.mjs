// SPDX-License-Identifier: Apache-2.0
// Round 12 (`triggers`): counts the votes with the rule in rule.json. Written and tested before the first vote. Changes no release.
// Differs from round 11: reviewers also name how B follows (`effect`) and what starts it (`start`), a new link is stopped
// only by its direct way back, and a link gives way to a wider one only if that one is adopted.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { longerPath } from "../round-11/tally.mjs";

export { longerPath };
export const DECISIONS = { check_link: ["keep", "change", "remove", "offen"], add_link: ["adopt", "keep", "offen"] };
/** How B follows: by law, or because someone must, should or may act. Recorded next to the link; the type stays `triggers`. */
export const EFFECTS = ["law", "authority_must", "authority_should", "authority_may", "court_may", "person_may"];
/** What starts B: A itself, that nobody follows A, or that time passes after A. */
export const STARTS = ["occurs", "not_followed", "time_passes"];
const PREDICATES = ["related_to", "requires", "exception_to", "part_of", "broader_than", "evidence_for", "close_match", "exact_match", "triggers"];

const periodKey = (a) => (a ? [a.mode, a.from ?? "", a.until ?? ""].join("|") : null);
const toPeriod = (key) => {
  const [mode, from, until] = key.split("|");
  return { mode, ...(from ? { from } : {}), ...(until ? { until } : {}) };
};
const pickOf = ({ decision, relation }) => (decision === "change" ? [relation.s, relation.p, relation.o].join("|") : decision);
const holds = (kind) => (kind === "check_link" ? "keep" : "adopt");
/** Does this answer end in a `triggers` link? */
const saysTriggers = (kind, a) => a.decision === holds(kind) || (a.decision === "change" && a.relation?.p === "triggers");

/** Checks one vote file against its case file. `quoteOk(fundstelle, fragment)` looks the words up in the statute archive. */
export function readVote(vote, casesText, quoteOk) {
  const cases = new Map(JSON.parse(casesText).map((c) => [c.case, c]));
  assert.ok(vote.reviewer && vote.provider, "reviewer and provider are missing");
  assert.equal(vote.casesSha256, createHash("sha256").update(casesText).digest("hex"), `${vote.reviewer}: other case file`);
  assert.equal(new Set(vote.answers.map((a) => a.case)).size, vote.answers.length, `${vote.reviewer}: a case is answered twice`);
  assert.equal(vote.answers.length, cases.size, `${vote.reviewer}: not every case is answered`);
  return vote.answers.map((answer) => {
    const c = cases.get(answer.case);
    const where = `${vote.reviewer} ${answer.case}`;
    assert.ok(c, `${where}: unknown case`);
    assert.ok(DECISIONS[c.kind].includes(answer.decision), `${where}: ${answer.decision}`);
    assert.ok(answer.reason?.trim(), `${where}: no reason`);
    if (answer.decision === holds(c.kind) || answer.decision === "change") {
      assert.ok(answer.fragment?.trim().split(/\s+/).length >= 4 && quoteOk(answer.fundstelle, answer.fragment), `${where}: quote not found`);
    }
    if (answer.decision === "change") {
      assert.ok(PREDICATES.includes(answer.relation?.p) && answer.relation.s && answer.relation.o, `${where}: full relation needed`);
      const same = answer.relation.p === "triggers" && answer.relation.s === `concept:${c.subject.id}` && answer.relation.o === `concept:${c.object.id}`;
      assert.ok(!same, `${where}: change names the same link`);
    }
    if (saysTriggers(c.kind, answer)) {
      assert.ok(EFFECTS.includes(answer.effect), `${where}: effect is missing`);
      assert.ok(STARTS.includes(answer.start), `${where}: start is missing`);
    }
    return { reviewer: vote.reviewer, provider: vote.provider, ...answer };
  });
}

/** One Google and one OpenAI vote for the same key, and at most one counted vote for anything else. */
function agreed(rule, votes, keyOf) {
  const counted = votes.filter((v) => rule.countedProviders.includes(v.provider));
  for (const key of new Set(counted.map(keyOf))) {
    if (key === null) continue;
    const yes = counted.filter((v) => keyOf(v) === key);
    if (rule.countedProviders.every((p) => yes.some((v) => v.provider === p)) && counted.length - yes.length <= 1) return key;
  }
  return null;
}

/** Counts both parts. `controls` are the case numbers known to be wrong; they are never adopted. */
export function tally({ rule, cases, votes, controls = [] }) {
  const rows = cases.map((c) => {
    const mine = votes.filter((v) => v.case === c.case);
    const counted = mine.filter((v) => rule.countedProviders.includes(v.provider));
    const pick = agreed(rule, mine, (v) => (v.decision === "offen" || v.decision === "keep" ? null : pickOf(v)));
    const row = { case: c.case, kind: c.kind, result: pick ?? "keep", votes: mine.map((v) => ({ reviewer: v.reviewer, provider: v.provider, decision: pickOf(v),
      ...(saysTriggers(c.kind, v) ? { effect: v.effect, start: v.start } : {}) })) };
    const control = controls.includes(c.case);
    if (control) Object.assign(row, { result: "keep", control: true });
    const link = c.kind === "check_link" ? row.result !== "remove" : row.result === "adopt";
    if (link) {
      // The answers that stand for the link as it will be: same pick, or `keep` for a link that stays.
      const stands = row.result === "keep" ? "keep" : row.result;
      const same = (value) => agreed(rule, mine, (v) => (pickOf(v) === stands && value(v) ? value(v) : null));
      const period = same((v) => periodKey(v.applicability));
      const old = row.result === "keep" ? periodKey(c.link.applicability) : null;
      if (old === null) row.applicability = period ? toPeriod(period) : { mode: "unspecified" };
      else if (period && period !== old) row.applicability = toPeriod(period);
      if (row.result === "keep" || row.result === "adopt" || row.result.split("|")[1] === "triggers") {
        row.effect = same((v) => v.effect);
        row.start = same((v) => v.start);
      }
      const named = [...new Set(counted.flatMap((v) => v.exceptions ?? []))]
        .filter((x) => rule.countedProviders.every((p) => counted.some((v) => v.provider === p && v.exceptions?.includes(x))));
      if (named.length && ["keep", "adopt"].includes(row.result)) row.exceptions = named;
    }
    // Everyone rejects the link, but for different results: it stays and goes to a follow-up.
    if (c.kind === "check_link" && !pick && counted.length && rule.countedProviders.every((p) => counted.some((v) => v.provider === p))
      && counted.every((v) => ["change", "remove"].includes(v.decision))) row.followUp = "rejected without a shared result";
    return row;
  });

  // Links after the count: a new link next to its own way back stays out; longer ways and circles are only noted.
  const byCase = new Map(cases.map((c) => [c.case, c]));
  const nodes = (c) => ({ s: `concept:${c.subject.id}`, o: `concept:${c.object.id}` });
  const after = () => rows.flatMap((r) => {
    if (r.kind === "check_link" ? r.result === "keep" : r.result === "adopt") return [nodes(byCase.get(r.case))];
    const [s, p, o] = r.result.split("|");
    return p === "triggers" ? [{ s, o }] : [];
  });
  // A link removed because a wider concept has the same one stays while that wider link is only proposed and not adopted.
  const adopted = (s, o) => rows.some((r) => r.kind === "add_link" && r.result === "adopt" && nodes(byCase.get(r.case)).s === s && nodes(byCase.get(r.case)).o === o);
  for (const row of rows.filter((r) => r.kind === "check_link" && r.result === "remove")) {
    const c = byCase.get(row.case), { o } = nodes(c);
    const proposed = (c.subject.widerConcepts ?? []).filter((g) => cases.some((x) => x.kind === "add_link" && nodes(x).s === g && nodes(x).o === o));
    if (proposed.length && !proposed.some((g) => adopted(g, o))) Object.assign(row, { result: "keep", followUp: "wider link not adopted" });
  }
  const links = after();
  for (const row of rows.filter((r) => r.kind === "add_link" && r.result === "adopt")) {
    const { s, o } = nodes(byCase.get(row.case));
    if (s === o || links.some((r) => r.s === o && r.o === s)) {
      for (const key of ["applicability", "effect", "start", "exceptions"]) delete row[key];
      Object.assign(row, { result: "keep", followUp: "way back" });
      continue;
    }
    const path = longerPath(links, s, o), circle = longerPath(links, o, s);
    if (path) row.longerPath = path;
    if (circle) row.circle = circle;
  }

  const reviewers = [...new Set(votes.map((v) => v.reviewer))].map((reviewer) => ({
    reviewer, controlsAccepted: votes.filter((v) => v.reviewer === reviewer && controls.includes(v.case) && v.decision === "adopt").length,
  }));
  return { rows, reviewers };
}
