// SPDX-License-Identifier: Apache-2.0
// Round 11: counts the votes with the rule in rule.json. Written and tested before the first vote. Changes no release.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

export const DECISIONS = { check_link: ["keep", "change", "remove", "offen"], add_link: ["adopt", "keep", "offen"] };
const NEEDS_QUOTE = ["adopt", "change", "keep"];
const PREDICATES = ["related_to", "triggers", "exception_to", "part_of", "broader_than", "evidence_for", "close_match", "exact_match", "requires"];

/** A `requires` way from s to o over at least one other concept, as a list of nodes; null if there is none. */
export function longerPath(links, s, o) {
  const next = new Map();
  for (const r of links) if (r.s !== s || r.o !== o) next.set(r.s, [...(next.get(r.s) ?? []), r.o]);
  const queue = [[s]], seen = new Set([s]);
  while (queue.length) {
    const path = queue.shift();
    for (const node of next.get(path.at(-1)) ?? []) {
      if (node === o) return [...path, o];
      if (!seen.has(node)) { seen.add(node); queue.push([...path, node]); }
    }
  }
  return null;
}

const periodKey = (a) => (a ? [a.mode, a.from ?? "", a.until ?? ""].join("|") : null);
const toPeriod = (key) => {
  const [mode, from, until] = key.split("|");
  return { mode, ...(from ? { from } : {}), ...(until ? { until } : {}) };
};
const pickOf = ({ decision, relation }) => (decision === "change" ? [relation.s, relation.p, relation.o].join("|") : decision);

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
    // In part B `keep` leaves the graph as it is, so it needs no quote; in part A it confirms the link.
    if (NEEDS_QUOTE.includes(answer.decision) && !(c.kind === "add_link" && answer.decision === "keep")) {
      assert.ok(answer.fragment?.trim().split(/\s+/).length >= 4 && quoteOk(answer.fundstelle, answer.fragment), `${where}: quote not found`);
    }
    if (answer.decision === "change") {
      assert.ok(PREDICATES.includes(answer.relation?.p) && answer.relation.s && answer.relation.o, `${where}: full relation needed`);
      const same = answer.relation.p === "requires" && answer.relation.s === `concept:${c.subject.id}` && answer.relation.o === `concept:${c.object.id}`;
      assert.ok(!same, `${where}: change names the same link`);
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
    const row = { case: c.case, kind: c.kind, result: pick ?? "keep", votes: mine.map((v) => ({ reviewer: v.reviewer, provider: v.provider, decision: pickOf(v) })) };
    const stays = c.kind === "check_link" ? "keep" : "adopt";
    const period = agreed(rule, mine, (v) => (v.decision === stays && v.applicability ? periodKey(v.applicability) : null));
    if (c.kind === "add_link" && pick) {
      row.applicability = period ? toPeriod(period) : { mode: "unspecified" };
      if (controls.includes(c.case)) Object.assign(row, { result: "keep", control: true });
    } else if (row.result === "keep" && c.kind === "check_link" && period && period !== periodKey(c.link.applicability)) {
      row.applicability = toPeriod(period);
    } else if (pick && pick !== "remove") {
      const changed = agreed(rule, mine, (v) => (pickOf(v) === pick && v.applicability ? periodKey(v.applicability) : null));
      row.applicability = changed ? toPeriod(changed) : { mode: "unspecified" };
    }
    const named = [...new Set(counted.flatMap((v) => v.exceptions ?? []))]
      .filter((x) => rule.countedProviders.every((p) => counted.some((v) => v.provider === p && v.exceptions?.includes(x))));
    if (named.length && (row.result === "keep" ? c.kind === "check_link" : row.result === "adopt")) row.exceptions = named;
    // Everyone rejects the link, but for different results: it stays and goes to a follow-up.
    if (c.kind === "check_link" && !pick && counted.length && rule.countedProviders.every((p) => counted.some((v) => v.provider === p))
      && counted.every((v) => ["change", "remove"].includes(v.decision))) row.followUp = "rejected without a shared result";
    return row;
  });

  // Links after the count: a new link that closes a circle stays out, then one that is only a shortcut.
  const byCase = new Map(cases.map((c) => [c.case, c]));
  const nodes = (c) => ({ s: `concept:${c.subject.id}`, o: `concept:${c.object.id}` });
  const adopted = () => rows.filter((r) => r.kind === "add_link" && r.result === "adopt");
  const after = () => rows.flatMap((r) => {
    if (r.kind === "check_link" ? r.result === "keep" : r.result === "adopt") return [nodes(byCase.get(r.case))];
    const [s, p, o] = r.result.split("|");
    return p === "requires" ? [{ s, o }] : [];
  });
  const stop = (reason, test) => {
    const links = after();
    for (const row of adopted().filter((r) => test(links, nodes(byCase.get(r.case))))) Object.assign(row, { result: "keep", followUp: reason });
  };
  stop("circle", (links, { s, o }) => s === o || links.some((r) => r.s === o && r.o === s) || longerPath(links, o, s));
  stop("shortcut", (links, { s, o }) => longerPath(links, s, o));

  const reviewers = [...new Set(votes.map((v) => v.reviewer))].map((reviewer) => ({
    reviewer, controlsAccepted: votes.filter((v) => v.reviewer === reviewer && controls.includes(v.case) && v.decision === "adopt").length,
  }));
  return { rows, reviewers };
}
