#!/usr/bin/env node
// Prints the statute wording for one or more citations, with numbered sentences, from a statute index written by
// `statute-check.mjs --index`. Offline.
//
//   node scripts/statute-lookup.mjs --index statutes.json "§ 31a Abs. 1 SGB II" "§ 24 SGB X"
//   node scripts/statute-lookup.mjs --index statutes.json --search "Kooperationsplan" --law "SGB II"

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { parseNormTitle } from "../packages/core/dist/index.js";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { index: { type: "string" }, search: { type: "string" }, law: { type: "string" } },
});
if (!values.index || (positionals.length === 0 && !values.search)) {
  console.error('Usage: node scripts/statute-lookup.mjs --index <statutes.json> "<citation>" … | --search <words> [--law "SGB II"]');
  process.exit(2);
}
const { texts, sources } = JSON.parse(readFileSync(values.index, "utf8"));

function show(key, absatz, satz) {
  const entry = texts[key];
  if (!entry) return console.log(`${key}: nicht gefunden`);
  console.log(`\n## ${key}${entry.title ? ` – ${entry.title}` : ""}${entry.repealed ? " (weggefallen)" : ""}  [${sources[entry.slug]?.url ?? entry.slug}__${key.split(" § ")[1]}.html]`);
  for (const a of entry.absaetze) {
    if (absatz && a.number !== absatz) continue;
    a.sentences.forEach((s, i) => {
      if (satz && String(i + 1) !== satz) return;
      console.log(`${a.number ? `Abs. ${a.number} ` : ""}Satz ${i + 1}: ${s}`);
    });
  }
}

if (values.search) {
  const words = values.search.toLowerCase().split(/\s+/);
  let hits = 0;
  for (const [key, entry] of Object.entries(texts)) {
    if (values.law && !key.startsWith(`${values.law} §`)) continue;
    for (const a of entry.absaetze) {
      a.sentences.forEach((s, i) => {
        if (hits < 60 && words.every((w) => s.toLowerCase().includes(w))) {
          hits += 1;
          console.log(`${key}${a.number ? ` Abs. ${a.number}` : ""} Satz ${i + 1}: ${s.slice(0, 300)}`);
        }
      });
    }
  }
  if (hits === 0) console.log("Keine Treffer.");
}
for (const citation of positionals) {
  const addresses = parseNormTitle(citation.replace(/\s*\(.*\)\s*$/, ""));
  if (addresses.length === 0) console.log(`${citation}: nicht lesbar`);
  for (const a of addresses) show(`${a.law} § ${a.paragraph}`, a.absatz, a.satz);
}
