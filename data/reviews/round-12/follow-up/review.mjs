// SPDX-License-Identifier: Apache-2.0
// Second vote of round 12, command line: read a provision, check a vote file, count.
//
//   node data/reviews/round-12/follow-up/review.mjs --gii <XML folder> --gii <folder with BEEG> --text "§ 41a Abs. 3 SGB II"
//   … --vote <vote file>
//   … --count
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { parseNormTitle } from "@mappingthelaw/core";
import { checkQuote, loadLaws, unitText } from "../../../../scripts/lib/statutes.mjs";
import { readVote } from "../tally.mjs";
import { countAgain, readSecondVote } from "./tally.mjs";

const { values } = parseArgs({ options: { gii: { type: "string", multiple: true }, text: { type: "string" }, vote: { type: "string" }, count: { type: "boolean" } } });
assert.ok(values.gii?.length, "--gii <XML folder> [--gii <later folder>]");
const laws = loadLaws(values.gii);
const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const json = (name) => JSON.parse(read(name));
const quoteOk = (citation, fragment) => checkQuote(laws, citation, fragment).ok;
const files = (folder) => readdirSync(new URL(folder, import.meta.url)).filter((f) => f.endsWith(".json")).sort().map((f) => json(folder + f));

if (values.text) {
  for (const address of parseNormTitle(values.text)) console.log(unitText(laws, address)?.text ?? "not found");
} else {
  const second = json("rule.json"), text = read("cases.json");
  assert.ok(second.fixedAt, "rule.json is still a draft: no votes yet");
  assert.equal(createHash("sha256").update(text).digest("hex"), second.casesSha256, "cases.json changed");
  if (values.vote) {
    console.log(`${readSecondVote(JSON.parse(readFileSync(values.vote, "utf8")), text, quoteOk).length} answers, all complete, all quotes found`);
  } else {
    assert.ok(values.count, "--text, --vote or --count");
    const cases = [...json("../cases-a.json"), ...json("../cases-b.json")];
    const firstVotes = ["a", "b"].flatMap((p) => files(`../votes-${p}/`).flatMap((v) => readVote(v, read(`../cases-${p}.json`), quoteOk)));
    const controls = json("../controls.json").controls.map(({ s, o }) => cases.find((c) => c.proposal?.s === s && c.proposal.o === o).case);
    const newVotes = files("votes/").flatMap((v) => readSecondVote(v, text, quoteOk));
    console.log(JSON.stringify(countAgain({ rule: json("../rule.json"), cases, firstVotes, second: JSON.parse(text), newVotes, controls, first: json("../result.json") }), null, 1));
  }
}
