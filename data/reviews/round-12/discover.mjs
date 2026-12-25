// SPDX-License-Identifier: Apache-2.0
// Round 12, discovery: checks the new links a model proposes before the vote, and adds the usable ones to proposals.json.
// Purely mechanical: known ids, new pair, exact quote, dates. Whether a proposal is right is for the vote.
//
//   node data/reviews/round-12/discover.mjs --gii <XML folder> --gii <folder with BEEG> --file <proposals of one model> [--merge]
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { checkQuote, loadLaws } from "../../../scripts/lib/statutes.mjs";
import { dateHints } from "../round-11/build-cases.mjs";
import { readGraph } from "./build-cases.mjs";

const key = (x) => `${x.s}|${x.o}`;

/** Sorts one file into usable proposals and refused ones with the reason. */
export function sift(file, { concepts, triggers }, { proposals, declined }, quoteCheck) {
  assert.ok(file.reviewer && file.provider && Array.isArray(file.candidates), "reviewer, provider and candidates are needed");
  const held = new Set(triggers.map(key)), listed = new Set(proposals.map(key)), out = new Set(declined.map(key));
  const usable = [], refused = [];
  for (const c of file.candidates) {
    const problem = !concepts.has(c.s) || !concepts.has(c.o) ? "unknown concept"
      : c.s === c.o ? "both ends are the same"
      : held.has(key(c)) ? "already in the release"
      : listed.has(key(c)) ? "already on the list"
      : out.has(key(c)) ? "declined before the round"
      : held.has(`${c.o}|${c.s}`) || listed.has(`${c.o}|${c.s}`) ? "the way back is already there"
      : (c.quote ?? "").trim().split(/\s+/).length < 4 ? "quote shorter than four words"
      : !["atemporal", "open_ended", "bounded", "unspecified"].includes(c.applicability?.mode) ? "no period"
      : dateHints(c.applicability, [concepts.get(c.s), concepts.get(c.o)])[0] ?? quoteCheck(c.citation ?? "", c.quote);
    if (problem) refused.push({ s: c.s, o: c.o, problem });
    else {
      listed.add(key(c));
      usable.push({ s: c.s, o: c.o, applicability: c.applicability, citation: c.citation, quote: c.quote.trim(), from: file.reviewer });
    }
  }
  return { usable, refused };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { gii: { type: "string", multiple: true }, file: { type: "string" }, merge: { type: "boolean" } } });
  assert.ok(values.gii?.length && values.file, "--gii <XML folder> --file <proposals of one model>");
  const at = (name) => fileURLToPath(new URL(name, import.meta.url));
  const json = (name) => JSON.parse(readFileSync(at(name), "utf8"));
  const laws = loadLaws(values.gii);
  const list = json("proposals.json");
  const { usable, refused } = sift(JSON.parse(readFileSync(values.file, "utf8")), readGraph(), { ...list, ...json("declined.json") },
    (citation, quote) => { const r = checkQuote(laws, citation, quote); return r.ok ? null : `quote: ${r.reason}`; });
  for (const r of refused) console.log(`refused  ${r.s} → ${r.o}: ${r.problem}`);
  for (const p of usable) console.log(`usable   ${p.s} → ${p.o}`);
  console.log(`${usable.length} usable, ${refused.length} refused`);
  if (values.merge) {
    assert.ok(!json("rule.json").fixedAt, "The round has started: the list stays as it is");
    const order = (a, b) => (key(a) < key(b) ? -1 : 1);
    writeFileSync(at("proposals.json"), JSON.stringify({ ...list, proposals: [...list.proposals, ...usable].sort(order) }, null, 1) + "\n");
    console.log("Added. Now run build-cases.mjs again.");
  }
}
