#!/usr/bin/env node
// Checks every norm and every cited source of a release (or graph) against the statute texts of
// gesetze-im-internet.de, read offline from a folder of downloaded xml.zip archives (one folder per law,
// as on the site: sgb_2/, sgg/ …, each with its extracted XML). Network access is not needed.
//
//   node scripts/statute-check.mjs --gii ~/Jobcenter-research/gii/2026-12-02 --release data/releases/0.1.0
//   node scripts/statute-check.mjs --gii <dir> --release <dir> --index statutes.json   # also write the texts
// Repeat --gii for laws that were saved on another day.
//
// Reports, per citation, whether the paragraph, Absatz and Satz exist and whether the provision is repealed.
// Exit code 1 when a citation cannot be found.

import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadLaws, resolveCitation } from "./lib/statutes.mjs";

const { values } = parseArgs({
  options: {
    gii: { type: "string", multiple: true },
    release: { type: "string" },
    index: { type: "string" },
    quiet: { type: "boolean", default: false },
  },
});
if (!values.gii || !values.release) {
  console.error("Usage: node scripts/statute-check.mjs --gii <folder of downloaded laws> [--gii <another folder>] --release <release folder> [--index <out.json>] [--quiet]");
  process.exit(2);
}

const laws = loadLaws(values.gii.map((dir) => resolve(dir)));
const dir = resolve(values.release);
const norms = JSON.parse(readFileSync(join(dir, "norms.json"), "utf8"));
const relations = JSON.parse(readFileSync(join(dir, "relations.json"), "utf8"));

const results = [];
for (const n of norms) for (const r of resolveCitation(laws, n.fundstelle)) results.push({ where: `norm ${n.key}`, ...r });
const citations = new Map();
for (const rel of relations) {
  for (const e of rel.evidence) citations.set(e.fundstelle, [...(citations.get(e.fundstelle) ?? []), rel.id]);
}
for (const [fundstelle, ids] of [...citations].sort()) {
  const clean = fundstelle.replace(/\s*\(.*\)\s*$/, "");
  for (const r of resolveCitation(laws, clean)) results.push({ where: `evidence of ${ids.length} relation(s)`, ...r });
}

const count = {};
for (const r of results) count[r.status] = (count[r.status] ?? 0) + 1;
if (!values.quiet) {
  for (const r of results.filter((x) => x.status !== "ok")) {
    console.log(`${r.status.padEnd(17)} ${r.citation}  (${r.where})${r.sentences ? ` – has ${r.sentences} sentences` : ""}`);
  }
}
console.log(`Checked ${results.length} addresses against ${new Set([...laws.values()].map((l) => l.source.slug)).size} laws:`, count);

if (values.index) {
  const sources = Object.fromEntries([...new Map([...laws.values()].map((l) => [l.source.slug, l.source]))]);
  const texts = {};
  for (const [name, { law, source }] of laws) {
    if (name !== (source.officialAbbreviation ?? name) && !/^SGB [IVX]+$/.test(name)) continue;
    for (const norm of law.norms) {
      if (!norm.number) continue;
      texts[`${name} § ${norm.number}`] = {
        slug: source.slug,
        title: norm.title,
        repealed: norm.repealed,
        absaetze: norm.absaetze.map((a) => ({ number: a.number, sentences: a.sentences })),
      };
    }
  }
  writeFileSync(resolve(values.index), `${JSON.stringify({ retrieved: values.gii[0].match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null, sources, texts }, null, 1)}\n`);
  console.log(`Wrote ${Object.keys(texts).length} provisions to ${values.index}`);
}
process.exitCode = results.some((r) => r.status !== "ok" && r.status !== "repealed") ? 1 : 0;
