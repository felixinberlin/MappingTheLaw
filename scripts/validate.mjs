#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// npm run validate: every schema example must behave as named (*.valid.json
// passes, *.invalid.json fails), and every data file must match its schema:
// data/votes/**.json (expert-vote), data/experts/*.json (expert),
// data/releases/*/manifest.json (release-manifest).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative } from "node:path";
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
for (const path of walk(join(root, "data", "releases")).filter((p) => p.endsWith("/manifest.json"))) {
  check(path, "release-manifest");
  checkRelease(dirname(path));
}

/** A release must match its manifest and be internally consistent. */
function checkRelease(dir) {
  const shown = relative(root, dir);
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  } catch {
    return; // reported by check()
  }
  for (const [name, digest] of Object.entries(manifest.files ?? {})) {
    const file = join(dir, name);
    if (!existsSync(file)) {
      problems.push(`${shown}/${name}: listed in the manifest but missing`);
      continue;
    }
    const actual = `sha256:${createHash("sha256").update(readFileSync(file)).digest("hex")}`;
    if (actual !== digest) problems.push(`${shown}/${name}: checksum differs from the manifest`);
  }
  const list = (name, schema) => {
    const file = join(dir, name);
    if (!existsSync(file)) return [];
    let items;
    try {
      items = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      problems.push(`${shown}/${name}: not valid JSON`);
      return [];
    }
    if (!Array.isArray(items)) {
      problems.push(`${shown}/${name}: expected a list`);
      return [];
    }
    if (schema) {
      const validate = validator(schema);
      items.forEach((item, i) => {
        checked += 1;
        if (!validate(item)) problems.push(...describeErrors(validate.errors).map((e) => `${shown}/${name}[${i}] (${schema}): ${e}`));
      });
    }
    return items;
  };
  const concepts = list("concepts.json", "concept");
  const norms = list("norms.json", "norm");
  const relations = list("relations.json", "relation");
  const assessments = list("model-assessments.json", "model-assessment");
  const experts = list("experts.json", "expert");
  const votes = list("expert-votes.json", "expert-vote");
  const status = list("expert-status.json");
  const counts = manifest.counts ?? {};
  for (const [field, items] of [["concepts", concepts], ["norms", norms], ["relations", relations], ["expertVotes", votes]]) {
    if (counts[field] !== items.length) problems.push(`${shown}: manifest counts ${counts[field]} ${field}, the release has ${items.length}`);
  }
  const conceptIds = new Set(concepts.map((c) => c.id));
  const normKeys = new Set(norms.map((n) => n.key));
  const relationIds = new Set(relations.map((r) => r.id));
  if (relationIds.size !== relations.length) problems.push(`${shown}/relations.json: duplicate relation ids`);
  for (const r of relations) {
    for (const end of [r.s, r.o]) {
      const [kind, id] = [end.slice(0, end.indexOf(":")), end.slice(end.indexOf(":") + 1)];
      if (kind === "concept" && !conceptIds.has(id)) problems.push(`${shown}/relations.json: ${r.id} points to unknown concept ${id}`);
      if (kind === "norm" && !normKeys.has(id)) problems.push(`${shown}/relations.json: ${r.id} points to unknown norm ${id}`);
    }
  }
  for (const a of assessments) if (!relationIds.has(a.relationId)) problems.push(`${shown}/model-assessments.json: unknown relation ${a.relationId}`);
  const expertIds = new Set(experts.map((e) => e.id));
  for (const v of votes) {
    if (!relationIds.has(v.relationId)) problems.push(`${shown}/expert-votes.json: ${v.id} for unknown relation`);
    if (!expertIds.has(v.expertId)) problems.push(`${shown}/expert-votes.json: ${v.id} from unknown expert`);
  }
  const statusIds = new Set(status.map((s) => s.relationId));
  if (statusIds.size !== relationIds.size || [...relationIds].some((id) => !statusIds.has(id))) {
    problems.push(`${shown}/expert-status.json: must list every relation exactly once`);
  }
}

for (const line of problems) console.log(line);
console.log(`Checked ${checked} document(s): ${problems.length === 0 ? "all valid" : `${problems.length} problem(s)`}.`);
process.exitCode = problems.length === 0 ? 0 : 1;
