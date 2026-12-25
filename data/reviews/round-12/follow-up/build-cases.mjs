// SPDX-License-Identifier: Apache-2.0
// Second vote of round 12: takes the listed cases over from cases-a.json and cases-b.json word for word, adds further paragraphs
// of the same laws and one new case, and writes the hash into rule.json. No opinion and no result is added.
//
//   node data/reviews/round-12/follow-up/build-cases.mjs --gii <XML folder> --gii <folder with BEEG> [--check] [--fix <YYYY-MM-DD>]
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { parseNormTitle, releaseRelationId } from "@mappingthelaw/core";
import { checkQuote, loadLaws, unitText } from "../../../../scripts/lib/statutes.mjs";
import { sha } from "../../round-11/build-cases.mjs";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const json = (name) => JSON.parse(readFileSync(here(name), "utf8"));

export function buildSecond(laws, rule) {
  const cases = new Map([...json("../cases-a.json"), ...json("../cases-b.json")].map((c) => [c.case, c]));
  const read = (citation) => {
    const units = parseNormTitle(citation).map((address) => unitText(laws, address));
    assert.ok(units.length && units.every(Boolean), `No text for ${citation}`);
    return { fundstelle: citation, text: units.map((u) => u.containingText ?? u.text).join("\n") };
  };
  const listed = rule.cases.map((id) => {
    assert.ok(cases.has(id), id);
    const same = rule.readTogether.find((g) => g.includes(id))?.filter((x) => x !== id);
    return { ...cases.get(id), ...(rule.alsoRead[id] ? { alsoRead: rule.alsoRead[id].map(read) } : {}), ...(same ? { readTogether: same } : {}) };
  });
  const { case: id, s, p, o, applicability, citation, quote } = rule.newCase;
  const check = checkQuote(laws, citation, quote);
  assert.ok(check.ok, `${id}: ${check.reason}`);
  const release = json("../../../releases/0.7.0/relations.json");
  assert.ok(!release.some((r) => r.s === s && r.p === p && r.o === o), `${id} exists`);
  const twin = [...cases.values()].find((c) => `concept:${c.subject.id}` === s && `concept:${c.object.id}` === o);
  // The old triggers link between the two is left out: it was already decided on.
  const bare = (c, label) => ({ ...c, neighbours: c.neighbours.filter((n) => n !== `→ triggers ${label}` && n !== `← triggers ${label}`) });
  const fresh = {
    case: id, kind: "add_link", question: `Should this ${p} link be added?`, statement: `${twin.subject.label} ${p} ${twin.object.label}`,
    proposal: { relationId: releaseRelationId(s, p, o), s, p, o, applicability, fundstelle: citation, quote },
    subject: bare(twin.subject, twin.object.label), object: bare(twin.object, twin.subject.label), statutes: [read("§ 41a Abs. 1 SGB II"), read("§ 41a Abs. 2 SGB II")],
  };
  return [...listed, fresh];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { gii: { type: "string", multiple: true }, check: { type: "boolean" }, fix: { type: "string" } } });
  assert.ok(values.gii?.length, "node build-cases.mjs --gii <XML folder> [--gii <later folder>] [--check] [--fix <date>]");
  const rule = json("rule.json");
  const content = JSON.stringify(buildSecond(loadLaws(values.gii), rule), null, 1) + "\n";
  if (values.check) {
    assert.equal(readFileSync(here("cases.json"), "utf8"), content, "cases.json differs");
    assert.equal(rule.casesSha256, sha(content));
  } else {
    assert.ok(!rule.fixedAt && !existsSync(here("votes")), "The vote has started: cases and rule stay as they are");
    if (values.fix) assert.match(values.fix, /^\d{4}-\d{2}-\d{2}$/);
    writeFileSync(here("cases.json"), content);
    writeFileSync(here("rule.json"), JSON.stringify({ ...rule, casesSha256: sha(content), ...(values.fix ? { status: "fixed: cases and rule no longer change", fixedAt: values.fix } : {}) }, null, 2) + "\n");
  }
  console.log(`${JSON.parse(content).length} cases`, sha(content));
}
