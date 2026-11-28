#!/usr/bin/env node
// Extracts a graph package from a local checkout of the maintainer's
// knowledge repository: by default the small example "Mitwirkung"
// (§§ 60–67 SGB I), with --all the whole graph, or any set of paragraphs.
//
//   node scripts/sample-from-knowledge.mjs --knowledge ../knowledge
//   node scripts/sample-from-knowledge.mjs --knowledge ../knowledge --all --out graph.json
//   node scripts/sample-from-knowledge.mjs --knowledge ../knowledge \
//     --paragraphs '^SGB II § (59|32)$' --package "Meldepflicht" --out melde.json
//
// The path is an argument on purpose: Mapping the Law never imports from a
// sibling repository. The output is deterministic (sorted, no clock), so
// running the script twice yields the same file.
//
// A package is the result of the model rounds, not their record: concept
// labels and the project's own definitions, relation type and validity,
// governed_by links, counted model answers with the resulting value and band,
// the maintainer's curation flag, and statute references with their check
// date. The individual answers of each agent, who proposed a relation, model
// rationales, quotes and trust-ledger records stay private.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    knowledge: { type: "string" },
    out: { type: "string", default: "apps/demo/src/sample/mitwirkung.json" },
    paragraphs: { type: "string", default: "^SGB I § (6[0-7]a?)$" },
    all: { type: "boolean", default: false },
    package: { type: "string" },
    scope: { type: "string" },
  },
});
if (!values.knowledge) {
  console.error("Usage: node scripts/sample-from-knowledge.mjs --knowledge <path> [--all | --paragraphs <regex>] [--package <name>] [--scope <text>] [--out <file>]");
  process.exit(2);
}

const root = resolve(values.knowledge);
const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const conceptsFile = readJson("content/semantic/graph/concepts.json");
const relationsFile = readJson("content/semantic/graph/relations.json");
const norms = readJson("content/normen.json");
const sourceCommit = execFileSync("git", ["-C", root, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
const asked = relationsFile.reviewers.length;
const bands = relationsFile.profile?.bands ?? {};

// --- Laws: paragraph keys ("SGB II § 59") ↔ norm keys ("sgb2_59") and official links.
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
const LAWS = { sgg: "SGG", bgb: "BGB", estg: "EStG", asylblg: "AsylbLG", asylg: "AsylG", grusigv: "GrusiGV", ao: "AO", gewo: "GewO", ustg: "UStG" };
const URL_SLUG = { SGG: "sgg", BGB: "bgb", EStG: "estg", AsylbLG: "asylblg", AO: "ao_1977", GewO: "gewo", UStG: "ustg_1980" };
const sgbNumber = (law) => {
  const match = /^SGB ([IVX]+)$/.exec(law ?? "");
  return match ? ROMAN.indexOf(match[1]) : -1;
};
const lawOfPrefix = (prefix) => (/^sgb\d+$/.test(prefix) ? `SGB ${ROMAN[Number(prefix.slice(3))]}` : LAWS[prefix]);
const NORM_KEY = /^(sgb\d+|[a-z]+?)_?(\d+[a-z]?)(?:_.*|\d.*)?$/;
/** "norm:sgb2_11b_2" → "SGB II § 11b"; undefined when the law is unknown. */
function paragraphOfNormKey(target) {
  const match = NORM_KEY.exec(target.replace(/^norm:/, ""));
  const law = match && lawOfPrefix(match[1]);
  return law ? `${law} § ${match[2]}` : undefined;
}
const PARAGRAPH_KEY = /^(.+?) § (\d+[a-z]?)$/;
function officialUrl(law, number) {
  const n = sgbNumber(law);
  const slug = n > 0 ? `sgb_${n}` : URL_SLUG[law];
  return slug ? `https://www.gesetze-im-internet.de/${slug}/__${number}.html` : null;
}
function normEntry(law, number) {
  const n = sgbNumber(law);
  const prefix = n > 0 ? `sgb${n}` : Object.entries(LAWS).find(([, name]) => name === law)?.[0];
  return prefix ? norms[`${prefix}_${number}`] ?? norms[`${prefix}${number}`] : undefined;
}

// --- Scope.
const scope = values.all ? null : new RegExp(values.paragraphs);
const byNumber = (a, b) => a.localeCompare(b, "de", { numeric: true });
const paragraphKeys = Object.keys(conceptsFile.paragraphs).filter((key) => scope === null || scope.test(key)).sort(byNumber);
const bare = (id) => id.replace(/^concept:/, "");
const conceptIds = values.all
  ? new Set(Object.keys(conceptsFile.concepts))
  : new Set(paragraphKeys.flatMap((key) => conceptsFile.paragraphs[key]));

// --- Result of the model rounds per relation: counts, value, band.
// "anders: <type>" naming the relation's own type is support carried over
// from a neighbouring question between the same concepts (knowledge's
// carryOtherPredicate rule), not a counter-proposal.
function assess(rel) {
  const counts = { asked, answered: 0, agree: 0, carried: 0, reject: 0, counterProposal: 0 };
  for (const answer of rel.models) {
    if (answer === null || answer === undefined) continue;
    counts.answered += 1;
    if (answer === "ja") counts.agree += 1;
    else if (answer === "nein") counts.reject += 1;
    else if (answer === `anders: ${rel.p}`) counts.carried += 1;
    else if (String(answer).startsWith("anders")) counts.counterProposal += 1;
    else throw new Error(`Unknown model answer: ${answer}`);
  }
  const score = typeof rel.t === "number" ? rel.t : null;
  // Band names as in schemas/model-assessment.schema.json; knowledge calls the top band "verified".
  const band = score === null ? "model_none"
    : score >= (bands.verified ?? Infinity) ? "model_high"
      : score >= (bands.supported ?? Infinity) ? "model_supported"
        : score >= (bands.uncertain ?? Infinity) ? "model_uncertain" : "model_rejected";
  return { ...counts, score, band };
}
const common = (rel) => ({
  applicability: rel.applicability ?? { mode: "atemporal" },
  modelAssessment: assess(rel),
  curation: rel.rank === "reviewed" ? "maintainer" : null,
  expertStatus: "offen",
});

const relations = relationsFile.relations
  .filter((rel) => rel.p !== "governed_by" && conceptIds.has(bare(rel.s)) && conceptIds.has(bare(rel.o)))
  .map((rel) => ({ id: rel.id, s: bare(rel.s), p: rel.p, o: bare(rel.o), ...common(rel) }))
  .sort((a, b) => a.id.localeCompare(b.id));

// governed_by links from these concepts to a norm of the package (all norms with --all).
const scopedKeys = new Set(paragraphKeys);
const normLinks = relationsFile.relations
  .filter((rel) => rel.p === "governed_by" && conceptIds.has(bare(rel.s)))
  .map((rel) => ({ rel, paragraph: paragraphOfNormKey(rel.o) }))
  .filter(({ paragraph }) => paragraph !== undefined && (values.all || scopedKeys.has(paragraph)))
  .map(({ rel, paragraph }) => ({ id: rel.id, concept: bare(rel.s), paragraph, ...common(rel) }))
  .sort((a, b) => a.id.localeCompare(b.id));

const normKeys = [...new Set([...paragraphKeys, ...normLinks.map((l) => l.paragraph)])].sort(byNumber);
const usedConcepts = [...new Set([...relations.flatMap((r) => [r.s, r.o]), ...normLinks.map((l) => l.concept)])].sort();
const concepts = usedConcepts.map((id) => {
  const concept = conceptsFile.concepts[id];
  if (!concept) throw new Error(`Concept missing in knowledge: ${id}`);
  const paragraphs = normKeys.filter((key) => (conceptsFile.paragraphs[key] ?? []).includes(id));
  return { id, label: concept.label, definition: concept.definition ?? null, paragraphs };
});

const normsOut = normKeys.map((key) => {
  const [, law, number] = PARAGRAPH_KEY.exec(key) ?? [];
  const entry = law ? normEntry(law, number) : undefined;
  const label = law ? `§ ${number} ${law}` : key;
  return {
    paragraph: key,
    label,
    citation: entry?.t ?? label,
    title: entry?.n ?? null,
    url: entry?.u ?? (law ? officialUrl(law, number) : null),
    checkedAt: entry?.geprueftAm ?? null,
  };
});

const snapshot = {
  format: "mappingthelaw-sample-v0",
  package: values.package ?? (values.all ? "Gesamter Graph" : "Mitwirkung 1"),
  scope: values.scope ?? (values.all ? `${normKeys.length} Paragraphen` : "§§ 60–67 SGB I"),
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
