// SPDX-License-Identifier: Apache-2.0
// Round 12 (`triggers`): builds the case files and the input of the discovery round from release 0.7.0, proposals.json and
// the statute archive, and writes their hashes into rule.json. Every hint is mechanical; no opinion about a case is added.
//
//   node data/reviews/round-12/build-cases.mjs --gii <XML folder> --gii <folder with BEEG> [--check] [--fix <YYYY-MM-DD> --controls <list>]
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { parseNormTitle, releaseRelationId } from "@mappingthelaw/core";
import { checkQuote, loadLaws, unitText } from "../../../scripts/lib/statutes.mjs";
import { dateHints, sha } from "../round-11/build-cases.mjs";
import { longerPath } from "./tally.mjs";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const json = (path) => JSON.parse(readFileSync(here(path), "utf8"));
const text = (x) => JSON.stringify(x, null, 1) + "\n";
const RELEASE = "../../releases/0.7.0/";
const NEAR = ["close_match", "exact_match"];
const quoted = (e) => /„[^“]+“/.test(e.note ?? "");
const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function readGraph() {
  const concepts = new Map(json(RELEASE + "concepts.json").map((c) => [`concept:${c.id}`, c]));
  const norms = new Map(json(RELEASE + "norms.json").map((n) => [`norm:${n.key}`, n]));
  const relations = json(RELEASE + "relations.json");
  const label = (node) => (concepts.get(node) ?? {}).label ?? norms.get(node).fundstelle;
  const governing = (node) => relations.filter((r) => r.s === node && r.p === "governed_by").map((r) => label(r.o)).sort();
  return { concepts, relations, label, governing, triggers: relations.filter((r) => r.p === "triggers") };
}

export function buildCases(laws) {
  const { concepts, relations, label, governing, triggers } = readGraph();
  const assessments = new Map(json(RELEASE + "model-assessments.json").map((a) => [a.relationId, a]));
  const statements = new Map(json(RELEASE + "review.json").statements.map((s) => [s.relationId, s]));
  const near = new Set(relations.filter((r) => NEAR.includes(r.p)).flatMap((r) => [`${r.s}|${r.o}`, `${r.o}|${r.s}`]));
  const isNear = (a, b) => near.has(`${a}|${b}`);
  const wider = (node) => relations.filter((r) => r.p === "broader_than" && r.o === node).map((r) => r.s);

  const concept = (node) => {
    const { id, label: name, definition, validity } = concepts.get(node);
    return {
      id, label: name, definition, validity: validity ?? null, norms: governing(node), widerConcepts: wider(node),
      neighbours: relations.filter((r) => r.p !== "governed_by" && (r.s === node || r.o === node))
        .map((r) => (r.s === node ? `→ ${r.p} ${label(r.o)}` : `← ${r.p} ${label(r.s)}`)).sort(),
    };
  };
  const link = (r) => ({
    relationId: r.id, applicability: r.applicability,
    evidence: r.evidence.filter(quoted).map(({ fundstelle, note }) => ({ fundstelle, note })),
    citationsWithoutQuote: r.evidence.filter((e) => !quoted(e)).map((e) => e.fundstelle),
  });
  // The whole Absatz around each citation: "soll", "kann" and the exceptions often stand in the next sentence.
  const statutes = (citations) => {
    const seen = new Map();
    for (const citation of citations) {
      for (const address of parseNormTitle(citation)) {
        const unit = unitText(laws, address);
        assert.ok(unit, `No text for ${citation}`);
        const { law, paragraph, absatz } = address;
        const name = `§ ${paragraph}${unit.level === "paragraph" || !absatz ? "" : ` Abs. ${absatz}`} ${law}`;
        seen.set(name, unit.containingText ?? unit.text);
      }
    }
    return [...seen].map(([fundstelle, wording]) => ({ fundstelle, text: wording }));
  };
  const others = (s, o) => relations.filter((r) => [r.s, r.o].includes(s) && [r.s, r.o].includes(o) && !(r.p === "triggers" && r.s === s))
    .map((r) => ({ statement: `${label(r.s)} ${r.p} ${label(r.o)}`, ...link(r) }));
  const hints = (s, o, applicability, all) => {
    const path = longerPath(all, s, o);
    const twins = all.filter((r) => (r.s !== s || r.o !== o) && (r.s === s || isNear(r.s, s)) && (r.o === o || isNear(r.o, o)));
    const siblings = all.filter((r) => r.s === s && r.o !== o);
    const general = wider(s).filter((g) => all.some((r) => r.s === g && r.o === o));
    const dates = dateHints(applicability, [concepts.get(s), concepts.get(o)]);
    return {
      ...(path ? { longerPath: path.map(label).join(" → ") } : {}),
      ...(twins.length ? { nearIdenticalLinks: twins.map((r) => `${label(r.s)} → ${label(r.o)}`) } : {}),
      ...(general.length ? { widerConceptHasIt: general.map((g) => `${label(g)} → ${label(o)}`) } : {}),
      ...(siblings.length ? { subjectAlsoTriggers: siblings.map((r) => label(r.o)) } : {}),
      ...(dates.length ? { dates } : {}),
    };
  };

  const proposals = json("proposals.json").proposals;

  // Part A: linked concepts stay together, the largest group first.
  const group = new Map();
  const find = (x) => (group.get(x) === x ? x : find(group.get(x)));
  for (const r of triggers) for (const x of [r.s, r.o]) if (!group.has(x)) group.set(x, x);
  for (const r of triggers) group.set(find(r.s), find(r.o));
  const size = (r) => triggers.filter((x) => find(x.s) === find(r.s)).length;
  const sorted = [...triggers].sort((x, y) => size(y) - size(x) || order(find(x.s), find(y.s)) || order(x.s, y.s) || order(x.o, y.o));
  const number = (prefix, i) => `R12-${prefix}${String(i + 1).padStart(2, "0")}`;
  const a = sorted.map((r, i) => {
    const { asked, answered, agree, carried, reject, counterProposal } = assessments.get(r.id);
    const quotes = r.evidence.filter(quoted);
    return {
      case: number("A", i), kind: "check_link", question: "Does this triggers link hold as it is?",
      statement: `${label(r.s)} triggers ${label(r.o)}`, link: link(r),
      earlierVotes: { asked, answered, agree, carried, reject, counterProposal }, earlierNote: statements.get(r.id)?.note ?? null,
      hints: { ...hints(r.s, r.o, r.applicability, triggers), ...(quotes.length ? {} : { quotes: "The release stores no quote for this link." }) },
      otherLinksBetweenThem: others(r.s, r.o), subject: concept(r.s), object: concept(r.o),
      statutes: statutes((quotes.length ? quotes : r.evidence).map((e) => e.fundstelle)),
    };
  });

  // Part B: order by hash, so the position says nothing about a case.
  const b = [...proposals].sort((x, y) => order(sha(x.s + x.o), sha(y.s + y.o))).map((p, i) => {
    const { s, o } = p;
    assert.ok(concepts.has(s) && concepts.has(o), `${s} ${o}`);
    assert.ok(!triggers.some((r) => r.s === s && r.o === o), `${s} ${o} exists`);
    const check = checkQuote(laws, p.citation, p.quote);
    assert.ok(check.ok, `${s} ${o}: ${p.citation}: ${check.reason}`);
    const replaces = relations.filter((r) => r.p === "related_to" && [r.s, r.o].includes(s) && [r.s, r.o].includes(o)).map((r) => r.id);
    return {
      case: number("B", i), kind: "add_link", question: "Should this triggers link be added?",
      statement: `${label(s)} triggers ${label(o)}`,
      proposal: { relationId: releaseRelationId(s, "triggers", o), s, p: "triggers", o, applicability: p.applicability, fundstelle: p.citation, quote: p.quote,
        ...(replaces.length ? { replaces } : {}) },
      hints: hints(s, o, p.applicability, [...triggers, { s, o }]),
      otherLinksBetweenThem: others(s, o), subject: concept(s), object: concept(o), statutes: statutes([p.citation]),
    };
  });
  return { a, b };
}

/** What the discovery round reads: every concept with its provisions and the triggers links it already has. */
export function discoveryInput() {
  const { concepts, label, governing, triggers } = readGraph();
  return [...concepts].map(([node, { label: name, definition, validity }]) => ({
    id: node, label: name, definition, validity: validity ?? null, norms: governing(node),
    triggers: triggers.filter((r) => r.s === node).map((r) => `${label(r.o)} (${r.o})`),
  })).sort((x, y) => order(x.norms[0] ?? "~", y.norms[0] ?? "~") || order(x.id, y.id));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { gii: { type: "string", multiple: true }, check: { type: "boolean" }, fix: { type: "string" }, controls: { type: "string" } } });
  assert.ok(values.gii?.length, "node build-cases.mjs --gii <XML folder> [--gii <later folder>] [--check] [--fix <date> --controls <list>]");
  const built = buildCases(loadLaws(values.gii));
  const rule = json("rule.json");
  const files = { "cases-a.json": text(built.a), "cases-b.json": text(built.b), "discovery.json": text(discoveryInput()) };
  const hashes = { a: sha(files["cases-a.json"]), b: sha(files["cases-b.json"]) };
  if (values.check) {
    for (const [name, content] of Object.entries(files)) assert.equal(readFileSync(here(name), "utf8"), content, `${name} differs`);
    assert.deepEqual(rule.casesSha256, hashes);
  } else {
    assert.ok(!rule.fixedAt && !existsSync(here("votes-a")) && !existsSync(here("votes-b")), "The round has started: cases and rule stay as they are");
    const next = { ...rule, casesSha256: hashes };
    if (values.fix) {
      assert.match(values.fix, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(values.controls, "--controls is missing");
      const open = rule.modelling.rules.filter((r) => !r.decidedAt);
      assert.equal(open.length, 0, `Not decided yet: ${open.map((r) => r.id).join(", ")}`);
      Object.assign(next, { status: "fixed: cases and rule no longer change", fixedAt: values.fix, controlsSha256: sha(readFileSync(values.controls, "utf8")) });
    }
    for (const [name, content] of Object.entries(files)) writeFileSync(here(name), content);
    writeFileSync(here("rule.json"), JSON.stringify(next, null, 2) + "\n");
  }
  console.log(`${built.a.length} + ${built.b.length} cases`, hashes);
}
