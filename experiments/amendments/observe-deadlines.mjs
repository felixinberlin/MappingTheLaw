// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { pins, cases, targetsFor } from "./deadlines.mjs";

const intervention = process.argv[3] === "--intervene";
assert.equal(process.argv.length, intervention || process.argv[3] === "--august" ? 4 : 3, "Supply the folder containing pinned trees 3, 4 and 5");
const sources = pins.map(({ blobs }, i) => {
  const [[name, hash]] = Object.entries(blobs);
  const bytes = readFileSync(join(process.argv[2], String(3 + i), name));
  assert.equal(createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex"), hash);
  if (intervention && i === 2) {
    const shift = /(const bekanntgabe = )shiftWeekendToMonday\(([^;]+)\);/g;
    assert.equal(bytes.toString().match(shift)?.length, 1);
    return "data:text/javascript;base64," + Buffer.from(bytes.toString().replace(shift, "$1$2;")).toString("base64");
  }
  const code = name.endsWith(".ts") ? ts.transpileModule(bytes.toString(), { compilerOptions: {
    module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022,
  } }).outputText : bytes;
  return "data:text/javascript;base64," + Buffer.from(code).toString("base64");
});
const [q, b, f] = await Promise.all(sources.map(src => import(src)));
const adapters = {
  quiet: (datum, land) => q.berechne({ art: "sozial", weg: "post", datum, land, belehrung: "ja" }),
  bescheid: aufgabeZurPost => b.berechneFrist({ aufgabeZurPost }),
  fristen: bescheidDatum => f.berechneWiderspruchsfrist({
    bescheidDatum, perPostInland: true, mitRechtsbehelfsbelehrung: true,
  }),
};
const august = ["2025-08-04", "2026-08-03"].flatMap(monday =>
  Array.from({ length: 5 }, (_, i) => new Date(Date.parse(monday) + i * 86400000).toISOString().slice(0, 10)));
const replication = process.argv.includes("--august");
const results = (replication ? august.map(post => ({post})) : cases).map(row => {
  const values = {};
  for (const key of replication ? ["fristen"] : targetsFor(row)) {
    const { bekanntgabe, fristende } = adapters[key](row.post, row.state);
    values[key] = [bekanntgabe, fristende];
  }
  return { ...row, values };
});
writeFileSync(1, JSON.stringify({ revisions: pins.map(pin => pin.revision), results,
  intervention: intervention ? "service-unshifted" : undefined }, null, 2) + "\n");
