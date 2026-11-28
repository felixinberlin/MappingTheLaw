#!/usr/bin/env node
// Extracts the review package "Mitwirkung" (§§ 60–67 SGB I) from a local
// checkout of the maintainer's knowledge repository into a small, public JSON
// snapshot for the demo.
//
//   node scripts/sample-from-knowledge.mjs --knowledge ../knowledge \
//     --out apps/demo/src/sample/mitwirkung.json
//
// The path is an argument on purpose: Mapping the Law never imports from a
// sibling repository. The output is deterministic (sorted, no clock), so
// running the script twice yields the same file.
//
// Only these fields are published: concept labels and the project's own
// definitions, relation type and validity, governed_by links to the package's
// paragraphs, counted model answers, the
// maintainer's curation flag, and statute references with their check date.
// No model texts, no quotes, no trust-ledger records.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    knowledge: { type: "string" },
    out: { type: "string", default: "apps/demo/src/sample/mitwirkung.json" },
  },
});
if (!values.knowledge) {
  console.error("Usage: node scripts/sample-from-knowledge.mjs --knowledge <path> [--out <file>]");
  process.exit(2);
}

const root = resolve(values.knowledge);
const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

const conceptsFile = readJson("content/semantic/graph/concepts.json");
const relationsFile = readJson("content/semantic/graph/relations.json");
const norms = readJson("content/normen.json");
const sourceCommit = execFileSync("git", ["-C", root, "rev-parse", "--short", "HEAD"], {
  encoding: "utf8",
}).trim();

// Paragraphs of the package: §§ 60–67 SGB I, including § 65a.
const PARAGRAPH = /^SGB I § (6[0-7]a?)$/;
const paragraphKeys = Object.keys(conceptsFile.paragraphs)
  .filter((key) => PARAGRAPH.test(key))
  .sort((a, b) => paragraphNumber(a).localeCompare(paragraphNumber(b), "de", { numeric: true }));

function paragraphNumber(key) {
  return PARAGRAPH.exec(key)[1];
}

const conceptIds = new Set(paragraphKeys.flatMap((key) => conceptsFile.paragraphs[key]));
const bare = (id) => id.replace(/^concept:/, "");

const relations = relationsFile.relations
  .filter((rel) => conceptIds.has(bare(rel.s)) && conceptIds.has(bare(rel.o)))
  .map((rel) => ({
    id: rel.id,
    s: bare(rel.s),
    p: rel.p,
    o: bare(rel.o),
    applicability: rel.applicability ?? { mode: "atemporal" },
    modelAssessment: countAnswers(rel.models, relationsFile.reviewers.length, rel.p),
    curation: rel.rank === "reviewed" ? "maintainer" : null,
    expertStatus: "offen",
  }))
  .sort((a, b) => a.id.localeCompare(b.id));

// "anders: <type>" naming the relation's own type is support carried over
// from a neighbouring question between the same concepts (knowledge's
// carryOtherPredicate rule), not a counter-proposal.
function countAnswers(answers, asked, predicate) {
  const counts = { asked, answered: 0, agree: 0, carried: 0, reject: 0, counterProposal: 0 };
  for (const answer of answers) {
    if (answer === null || answer === undefined) continue;
    counts.answered += 1;
    if (answer === "ja") counts.agree += 1;
    else if (answer === "nein") counts.reject += 1;
    else if (answer === `anders: ${predicate}`) counts.carried += 1;
    else if (String(answer).startsWith("anders")) counts.counterProposal += 1;
    else throw new Error(`Unknown model answer: ${answer}`);
  }
  return counts;
}

// governed_by links from these concepts to a paragraph of the package. Their
// object is a norm, not a concept, so they are listed separately.
const NORM_KEY = /^norm:sgb1_(6[0-7]a?)(?:_|$)/;
const normLinks = relationsFile.relations
  .filter((rel) => rel.p === "governed_by" && conceptIds.has(bare(rel.s)) && NORM_KEY.test(rel.o))
  .map((rel) => ({
    id: rel.id,
    concept: bare(rel.s),
    paragraph: NORM_KEY.exec(rel.o)[1],
    applicability: rel.applicability ?? { mode: "atemporal" },
    modelAssessment: countAnswers(rel.models, relationsFile.reviewers.length, rel.p),
    curation: rel.rank === "reviewed" ? "maintainer" : null,
    expertStatus: "offen",
  }))
  .sort((a, b) => a.id.localeCompare(b.id));

const usedConcepts = [...new Set([...relations.flatMap((rel) => [rel.s, rel.o]), ...normLinks.map((l) => l.concept)])].sort();
const concepts = usedConcepts.map((id) => {
  const concept = conceptsFile.concepts[id];
  if (!concept) throw new Error(`Concept missing in knowledge: ${id}`);
  const paragraphs = paragraphKeys
    .filter((key) => conceptsFile.paragraphs[key].includes(id))
    .map(paragraphNumber);
  return { id, label: concept.label, definition: concept.definition ?? null, paragraphs };
});

// One entry per paragraph in the package. Check date and title come from
// knowledge where it has the norm; otherwise only the official link.
const normsOut = paragraphKeys.map((key) => {
  const number = paragraphNumber(key);
  const entry = norms[`sgb1_${number}`];
  return {
    paragraph: number,
    citation: entry?.t ?? `§ ${number} SGB I`,
    title: entry?.n ?? null,
    url: `https://www.gesetze-im-internet.de/sgb_1/__${number}.html`,
    checkedAt: entry?.geprueftAm ?? null,
  };
});

const snapshot = {
  format: "mappingthelaw-sample-v0",
  package: "Mitwirkung 1",
  scope: "§§ 60–67 SGB I",
  knownAt: relationsFile.knownAt,
  source: { repository: "knowledge (private)", commit: sourceCommit },
  note: "Alle Bewertungen stammen aus Modellrunden oder aus der Sichtung durch das Projekt. Fachleute haben diese Verbindungen noch nicht geprüft.",
  concepts,
  norms: normsOut,
  relations,
  normLinks,
};

writeFileSync(resolve(values.out), `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(
  `Wrote ${values.out}: ${relations.length} relations, ${normLinks.length} norm links, ${concepts.length} concepts, ${normsOut.length} norms (knowledge ${sourceCommit}, knownAt ${snapshot.knownAt}).`,
);
