// SPDX-License-Identifier: Apache-2.0
// Second vote of round 12: the new votes are added to the first ones and counted with the same rule. Written and tested before
// the first new vote. Changes no release and leaves result.json of the first count as it is.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readVote, tally } from "../tally.mjs";

const sha = (text) => createHash("sha256").update(text).digest("hex");
const isTriggers = (c) => !c.proposal || c.proposal.p === "triggers";
const pick = (v) => (v.decision === "change" ? [v.relation.s, v.relation.p, v.relation.o].join("|") : v.decision);
const period = (a) => (a ? [a.mode, a.from ?? "", a.until ?? ""].join("|") : null);

/** Checks one file of the second vote. Cases about `triggers` follow round 12; other types need no effect and no start. */
export function readSecondVote(vote, casesText, quoteOk) {
  assert.equal(vote.casesSha256, sha(casesText), `${vote.reviewer}: other case file`);
  const cases = JSON.parse(casesText);
  assert.equal(new Set(vote.answers.map((a) => a.case)).size, vote.answers.length, `${vote.reviewer}: a case is answered twice`);
  assert.equal(vote.answers.length, cases.length, `${vote.reviewer}: not every case is answered`);
  const part = JSON.stringify(cases.filter(isTriggers));
  const other = new Set(cases.filter((c) => !isTriggers(c)).map((c) => c.case));
  const checked = readVote({ ...vote, casesSha256: sha(part), answers: vote.answers.filter((a) => !other.has(a.case)) }, part, quoteOk);
  const rest = vote.answers.filter((a) => other.has(a.case)).map((a) => {
    const where = `${vote.reviewer} ${a.case}`;
    assert.ok(["adopt", "keep", "offen"].includes(a.decision), `${where}: ${a.decision}`);
    assert.ok(a.reason?.trim(), `${where}: no reason`);
    if (a.decision === "adopt") assert.ok(a.fragment?.trim().split(/\s+/).length >= 4 && quoteOk(a.fundstelle, a.fragment), `${where}: quote not found`);
    return { reviewer: vote.reviewer, provider: vote.provider, ...a };
  });
  return [...checked, ...rest];
}

/** Does this result have one Google and one OpenAI vote behind it, and at most one counted vote against it? */
export function settled(rule, votes, result) {
  const counted = votes.filter((v) => rule.countedProviders.includes(v.provider));
  const yes = counted.filter((v) => pick(v) === result);
  return rule.countedProviders.every((p) => yes.some((v) => v.provider === p)) && counted.length - yes.length <= 1;
}

/** `cases` and `firstVotes`: the whole round. `second`: the cases of this vote. Links of round 12 are always counted together. */
export function countAgain({ rule, cases, firstVotes, second, newVotes, controls, first }) {
  for (const p of rule.countedProviders) assert.ok(newVotes.some((v) => v.provider === p), `no new vote from ${p}`);
  const old = new Set(firstVotes.map((v) => v.reviewer));
  assert.ok(!newVotes.some((v) => old.has(v.reviewer)), "a reviewer of the first vote has the same name");
  const all = [...firstVotes, ...newVotes];
  const known = new Set(cases.map((c) => c.case));
  const whole = tally({ rule, cases, votes: all.filter((v) => known.has(v.case)), controls }).rows;
  const before = new Map(first.rows.map((r) => [r.case, r]));
  const rows = second.map((c) => {
    const votes = all.filter((v) => v.case === c.case);
    if (known.has(c.case)) {
      const row = whole.find((r) => r.case === c.case);
      return { ...row, before: before.get(c.case).result, settled: !row.followUp && settled(rule, votes, row.result) };
    }
    const result = settled(rule, votes, "adopt") ? "adopt" : "keep";
    const row = { case: c.case, kind: c.kind, result, votes: votes.map(({ reviewer, provider, decision }) => ({ reviewer, provider, decision })) };
    if (result === "adopt") {
      const shared = [...new Set(votes.map((v) => period(v.applicability)))]
        .find((k) => k && settled(rule, votes.map((v) => ({ ...v, decision: period(v.applicability) })), k));
      row.applicability = shared ? votes.find((v) => period(v.applicability) === shared).applicability : { mode: "unspecified" };
    }
    return { ...row, before: null, settled: settled(rule, votes, result) };
  });
  // The rest of the round cannot change its votes, but a new neighbour can add or stop a link: show every such change.
  const asked = new Set(second.map((c) => c.case));
  const plain = (r) => JSON.stringify({ ...r, votes: undefined });
  const sideEffects = whole.filter((r) => !asked.has(r.case) && plain(r) !== plain(before.get(r.case)))
    .map((r) => ({ case: r.case, before: { ...before.get(r.case), votes: undefined }, after: { ...r, votes: undefined } }));
  return { rows, sideEffects: JSON.parse(JSON.stringify(sideEffects)) };
}
