// SPDX-License-Identifier: Apache-2.0
// Resolves the core citations against an already saved SGB II XML and checks
// wording that is material to the draft. No acquisition and no status writes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolveNormsFromLegalDocMl } from "@mappingthelaw/eli";
import { parseLegalDocMl } from "@mappingthelaw/legaldocml";
import { reviewGraph } from "../data/reviews/brennholz/graph.ts";

const source = process.argv[2];
if (!source) throw new Error("Provide an already saved LegalDocML.de XML of SGB II.");
const xml = readFileSync(source);
const document = parseLegalDocMl(xml.toString("utf8"));
const expected = new Map([
  ["sgb2_21_6", ["art-z21_abs-z6", "unabweisbarer, besonderer Bedarf", "Darlehen nach § 24 Absatz 1"]],
  ["sgb2_22_1s1", ["art-z22_abs-z1", "tatsächlichen Aufwendungen", "soweit diese angemessen sind"]],
  ["sgb2_37_2s3s4", ["art-z37_abs-z2", "Heizmitteln", "31. Dezember 2023"]],
]);
const selected = reviewGraph().norms.filter(n => expected.has(n.key));
const elements = new Map(document.articles.flatMap(a => a.paragraphs).map(p => [p.eId, p.text]));
assert.equal(selected.length, expected.size);
for (const row of resolveNormsFromLegalDocMl(selected, document).results) {
  const [id, ...phrases] = expected.get(row.key)!;
  assert.equal(row.elementId, id, `${row.key}: ${row.status}`);
  assert.ok(elements.has(id));
  const element = elements.get(id)!.replace(/\s+/gu, " ");
  for (const phrase of phrases) assert.ok(element.includes(phrase), `${row.key}: missing wording ${phrase}`);
  console.log(`${row.key} → ${id} (${row.status})`);
}
console.log(`XML SHA-256 ${createHash("sha256").update(xml).digest("hex")}`);
