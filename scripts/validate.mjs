#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// npm run validate: every schema example must behave as named (*.valid.json
// passes, *.invalid.json fails), and every data file must match its schema:
// data/votes/**.json (expert-vote), data/experts/*.json (expert),
// data/releases/*/manifest.json (release-manifest).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { parseArgs } from "node:util";
import { createValidators, describeErrors } from "./schema-validator.mjs";

const { values } = parseArgs({ options: { root: { type: "string", default: "." } } });
const root = values.root;
const validator = createValidators(join(root, "schemas"));
const problems = [];
let checked = 0;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).sort().flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function check(path, schema, shouldPass = true) {
  checked += 1;
  const shown = relative(root, path);
  let document;
  try {
    document = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    problems.push(`${shown}: not valid JSON`);
    return;
  }
  const validate = validator(schema);
  const ok = validate(document);
  if (shouldPass && !ok) problems.push(...describeErrors(validate.errors).map((e) => `${shown} (${schema}): ${e}`));
  if (!shouldPass && ok) problems.push(`${shown} (${schema}): expected to be invalid, but passes`);
}

for (const path of walk(join(root, "schemas", "examples")).filter((p) => p.endsWith(".json"))) {
  const name = path.split("/").pop();
  const match = /^(.+)\.(valid|invalid)\.json$/.exec(name);
  if (!match) {
    problems.push(`${relative(root, path)}: example must be named <schema>.valid.json or <schema>.invalid.json`);
    continue;
  }
  check(path, match[1], match[2] === "valid");
}
for (const path of walk(join(root, "data", "votes")).filter((p) => p.endsWith(".json"))) check(path, "expert-vote");
for (const path of walk(join(root, "data", "experts")).filter((p) => p.endsWith(".json"))) check(path, "expert");
for (const path of walk(join(root, "data", "releases")).filter((p) => p.endsWith("/manifest.json"))) check(path, "release-manifest");

for (const line of problems) console.log(line);
console.log(`Checked ${checked} file(s): ${problems.length === 0 ? "all valid" : `${problems.length} problem(s)`}.`);
process.exitCode = problems.length === 0 ? 0 : 1;
