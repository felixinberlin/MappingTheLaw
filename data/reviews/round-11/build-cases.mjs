// SPDX-License-Identifier: Apache-2.0
// Round 11 (`requires`): builds the case files from release 0.6.0, proposals.json and the statute archive, and writes
// their hashes into rule.json. Every hint is mechanical (ids, dates, stored quotes); no opinion about a case is added.
//
//   node data/reviews/round-11/build-cases.mjs --gii <XML folder> --gii <folder with BEEG> [--check]
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { parseNormTitle, releaseRelationId } from "@mappingthelaw/core";
import { checkQuote, loadLaws, unitText } from "../../../scripts/lib/statutes.mjs";
import { longerPath } from "./tally.mjs";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const json = (path) => JSON.parse(readFileSync(here(path), "utf8"));
export const sha = (text) => createHash("sha256").update(text).digest("hex");
const text = (x) => JSON.stringify(x, null, 1) + "\n";

const RELEASE = "../../releases/0.6.0/";
const NEAR = ["close_match", "exact_match"];
const isConcept = (node) => node.startsWith("concept:");
const quoted = (e) => /„[^“]+“/.test(e.note ?? "");

/** Does a link run outside the dates of one end? `atemporal` counts as always, so it outlives an end that has ended. */
export function dateHints({ mode, from, until }, ends) {
  return ends.flatMap(({ label, validity: v }) => {
    if (!v) return [];
    if (v.from && from && from < v.from) return [`The link starts ${from}, "${label}" starts ${v.from}.`];
    if (!v.until || mode === "unspecified") return [];
    return !until || until > v.until ? [`"${label}" ended ${v.until}, the link does not end there.`] : [];
  });
}

export function buildCases(laws) {
  const concepts = new Map(json(RELEASE + "concepts.json").map((c) => [`concept:${c.id}`, c]));
  const norms = new Map(json(RELEASE + "norms.json").map((n) => [`norm:${n.key}`, n]));
  const relations = json(RELEASE + "relations.json");
  const assessments = new Map(json(RELEASE + "model-assessments.json").map((a) => [a.relationId, a]));
  const review = json(RELEASE + "review.json");
  const statements = new Map(review.statements.map((s) => [s.relationId, s]));
  const reworded = new Set(review.corrections.definitions.map((d) => d.conceptId));
  const openDefinitions = new Map(review.roundTen.entries
    .filter((e) => e.kind === "definition" && e.result === "keep" && e.corrections > 0 && !reworded.has(e.concept))
    .map((e) => [e.concept, e.case]));
  const requires = relations.filter((r) => r.p === "requires");
  const label = (node) => (concepts.get(node) ?? {}).label ?? norms.get(node).fundstelle;
  const near = new Set(relations.filter((r) => NEAR.includes(r.p)).flatMap((r) => [`${r.s}|${r.o}`, `${r.o}|${r.s}`]));
  const isNear = (a, b) => near.has(`${a}|${b}`);

  const concept = (node) => {
    const { id, label: name, definition, validity } = concepts.get(node);
    const note = openDefinitions.has(id) ? `Better wording still open (${openDefinitions.get(id)}).`
      : reworded.has(id) ? "Reworded before publication of 0.6.0, without a vote." : undefined;
    return {
      id, label: name, definition, validity: validity ?? null, ...(note ? { definitionNote: note } : {}),
      norms: relations.filter((r) => r.s === node && r.p === "governed_by").map((r) => label(r.o)).sort(),
      neighbours: relations.filter((r) => r.p !== "governed_by" && (r.s === node || r.o === node))
        .map((r) => (r.s === node ? `→ ${r.p} ${label(r.o)}` : `← ${r.p} ${label(r.s)}`)).sort(),
    };
  };
  const link = (r) => ({
    relationId: r.id, applicability: r.applicability,
    evidence: r.evidence.filter(quoted).map(({ fundstelle, note }) => ({ fundstelle, note })),
    citationsWithoutQuote: r.evidence.filter((e) => !quoted(e)).map((e) => e.fundstelle),
  });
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
  const others = (s, o) => relations.filter((r) => [r.s, r.o].includes(s) && [r.s, r.o].includes(o) && !(r.p === "requires" && r.s === s))
    .map((r) => ({ statement: `${label(r.s)} ${r.p} ${label(r.o)}`, ...link(r) }));
  const hints = (s, o, applicability, all) => {
    const path = longerPath(all, s, o);
    const twins = all.filter((r) => (r.s !== s || r.o !== o) && (r.s === s || isNear(r.s, s)) && (r.o === o || isNear(r.o, o)));
    const siblings = all.filter((r) => r.s === s && r.o !== o);
    const dates = dateHints(applicability, [concepts.get(s), concepts.get(o)]);
    return {
      ...(path ? { longerPath: path.map(label).join(" → ") } : {}),
      ...(twins.length ? { nearIdenticalLinks: twins.map((r) => `${label(r.s)} → ${label(r.o)}`) } : {}),
      ...(siblings.length ? { subjectAlsoRequires: siblings.map((r) => label(r.o)) } : {}),
      ...(dates.length ? { dates } : {}),
    };
  };

  // Part A: linked concepts stay together, the largest group first.
  const group = new Map();
  const find = (x) => (group.get(x) === x ? x : find(group.get(x)));
  for (const r of requires) for (const x of [r.s, r.o]) if (!group.has(x)) group.set(x, x);
  for (const r of requires) group.set(find(r.s), find(r.o));
  const size = (r) => requires.filter((x) => find(x.s) === find(r.s)).length;
  const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const sorted = [...requires].sort((x, y) => size(y) - size(x) || order(find(x.s), find(y.s)) || order(x.s, y.s) || order(x.o, y.o));
  const number = (prefix, i) => `R11-${prefix}${String(i + 1).padStart(2, "0")}`;
  const a = sorted.map((r, i) => {
    const { asked, answered, agree, carried, reject, counterProposal } = assessments.get(r.id);
    const quotes = r.evidence.filter(quoted);
    return {
      case: number("A", i), kind: "check_link", question: "Does this requires link hold as it is?",
      statement: `${label(r.s)} requires ${label(r.o)}`, link: link(r),
      earlierVotes: { asked, answered, agree, carried, reject, counterProposal }, earlierNote: statements.get(r.id)?.note ?? null,
      hints: { ...hints(r.s, r.o, r.applicability, requires), ...(quotes.length ? {} : { quotes: "The release stores no quote for this link." }) },
      otherLinksBetweenThem: others(r.s, r.o), subject: concept(r.s), object: concept(r.o),
      statutes: statutes((quotes.length ? quotes : r.evidence).map((e) => e.fundstelle)),
    };
  });

  // Part B: order by hash, so the position says nothing about a case.
  const proposals = json("proposals.json").proposals;
  const b = [...proposals].sort((x, y) => order(sha(x.s + x.o), sha(y.s + y.o))).map((p, i) => {
    const [s, o] = [p.s, p.o];
    assert.ok(concepts.has(s) && concepts.has(o), `${s} ${o}`);
    assert.ok(!requires.some((r) => r.s === s && r.o === o), `${s} ${o} exists`);
    const check = checkQuote(laws, p.citation, p.quote);
    assert.ok(check.ok, `${p.citation}: ${check.reason}`);
    const replaces = relations.filter((r) => r.p === "related_to" && [r.s, r.o].includes(s) && [r.s, r.o].includes(o)).map((r) => r.id);
    return {
      case: number("B", i), kind: "add_link", question: "Should this requires link be added?",
      statement: `${label(s)} requires ${label(o)}`,
      proposal: { relationId: releaseRelationId(s, "requires", o), s, p: "requires", o, applicability: p.applicability, fundstelle: p.citation, quote: p.quote,
        ...(replaces.length ? { replaces } : {}) },
      hints: hints(s, o, p.applicability, [...requires, { s, o }]),
      otherLinksBetweenThem: others(s, o), subject: concept(s), object: concept(o), statutes: statutes([p.citation]),
    };
  });
  assert.ok([...a, ...b].every((c) => isConcept(`concept:${c.subject.id}`)));
  return { a, b };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { gii: { type: "string", multiple: true }, check: { type: "boolean" } } });
  assert.ok(values.gii?.length, "node build-cases.mjs --gii <XML folder> [--gii <later folder>] [--check]");
  const built = buildCases(loadLaws(values.gii));
  const rule = json("rule.json");
  const files = { "cases-a.json": text(built.a), "cases-b.json": text(built.b) };
  const hashes = { a: sha(files["cases-a.json"]), b: sha(files["cases-b.json"]) };
  if (values.check) {
    for (const [name, content] of Object.entries(files)) assert.equal(readFileSync(here(name), "utf8"), content, `${name} differs`);
    assert.deepEqual(rule.casesSha256, hashes);
  } else {
    assert.ok(!rule.fixedAt && !existsSync(here("votes-a")) && !existsSync(here("votes-b")), "The round has started: cases and rule stay as they are");
    for (const [name, content] of Object.entries(files)) writeFileSync(here(name), content);
    writeFileSync(here("rule.json"), JSON.stringify({ ...rule, casesSha256: hashes }, null, 2) + "\n");
  }
  console.log(`${built.a.length} + ${built.b.length} cases`, hashes);
}
