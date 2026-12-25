// SPDX-License-Identifier: Apache-2.0
// Round 12, command line. Offline.
//
//   node data/reviews/round-12/review.mjs --gii <XML folder> --gii <folder with BEEG> --text "§ 41a Abs. 3 SGB II"
//   node data/reviews/round-12/review.mjs --gii … --part a --vote <vote file>          checks one vote file
//   node data/reviews/round-12/review.mjs --gii … --count --controls <controls.json>   counts all votes, writes nothing
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { parseNormTitle } from "@mappingthelaw/core";
import { checkQuote, loadLaws, unitText } from "../../../scripts/lib/statutes.mjs";
import { readVote, tally } from "./tally.mjs";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const { values } = parseArgs({ options: {
  gii: { type: "string", multiple: true }, text: { type: "string" }, part: { type: "string" }, vote: { type: "string" },
  count: { type: "boolean" }, controls: { type: "string" },
} });
assert.ok(values.gii?.length, "--gii <XML folder> is missing");
const laws = loadLaws(values.gii);
const quoteOk = (fundstelle, fragment) => checkQuote(laws, fundstelle ?? "", fragment).ok;

if (values.text) {
  for (const address of parseNormTitle(values.text)) console.log(unitText(laws, address)?.text ?? "not found");
} else if (values.vote) {
  assert.ok(["a", "b"].includes(values.part), "--part a or b");
  assert.ok(JSON.parse(read("rule.json")).fixedAt, "rule.json is still a draft: no votes yet");
  const answers = readVote(JSON.parse(readFileSync(values.vote, "utf8")), read(`cases-${values.part}.json`), quoteOk);
  console.log(`${answers.length} answers, all complete, all quotes found`);
} else {
  assert.ok(values.count && values.controls, "--text, --vote or --count with --controls");
  const rule = JSON.parse(read("rule.json"));
  assert.ok(rule.fixedAt, "rule.json is still a draft");
  const listText = readFileSync(values.controls, "utf8");
  assert.equal(createHash("sha256").update(listText).digest("hex"), rule.controlsSha256, "other list of controls");
  const cases = [], votes = [];
  for (const part of ["a", "b"]) {
    const text = read(`cases-${part}.json`);
    assert.equal(createHash("sha256").update(text).digest("hex"), rule.casesSha256[part], `cases-${part}.json changed`);
    cases.push(...JSON.parse(text));
    const folder = new URL(`votes-${part}/`, import.meta.url);
    for (const file of readdirSync(folder).filter((f) => f.endsWith(".json")).sort()) {
      votes.push(...readVote(JSON.parse(readFileSync(new URL(file, folder), "utf8")), text, quoteOk));
    }
  }
  const controls = JSON.parse(listText).controls.map(({ s, o }) => {
    const found = cases.find((c) => c.kind === "add_link" && c.proposal.s === s && c.proposal.o === o);
    assert.ok(found, `${s} ${o} is no case`);
    return found.case;
  });
  console.log(JSON.stringify(tally({ rule, cases, votes, controls }), null, 1));
}
