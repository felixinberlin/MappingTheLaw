#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// npm run validate: every schema example must behave as named (*.valid.json
// passes, *.invalid.json fails), and every data file must match its schema:
// data/votes/**.json (expert-vote), data/experts/*.json (expert),
// data/releases/*/manifest.json (release-manifest), data/links/*.json (fim-links).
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
for (const path of walk(join(root, "data", "links")).filter((p) => p.endsWith(".json"))) {
  check(path, "fim-links");
  checkFimLinks(path);
}
for (const path of walk(join(root, "data", "releases")).filter((p) => p.endsWith("/manifest.json"))) {
  check(path, "release-manifest");
  checkRelease(dirname(path));
}

/** Links must point to norms of their release and agree with their own counts. */
function checkFimLinks(path) {
  const shown = relative(root, path);
  let file;
  let norms;
  try {
    file = JSON.parse(readFileSync(path, "utf8"));
    norms = new Set(JSON.parse(readFileSync(join(root, "data", "releases", file.release, "norms.json"), "utf8")).map((n) => n.key));
  } catch {
    problems.push(`${shown}: the file or the norms of its release cannot be read`);
    return;
  }
  const links = Array.isArray(file.links) ? file.links : [];
  const linked = new Set(links.flatMap((l) => l.norms ?? []).map((n) => n.normKey));
  for (const key of linked) if (!norms.has(key)) problems.push(`${shown}: unknown norm ${key}`);
  for (const l of links) if (!String(l.url).endsWith(`/${l.key}`)) problems.push(`${shown}: the address of ${l.key} belongs to another service`);
  if (new Set(links.map((l) => l.key)).size !== links.length) problems.push(`${shown}: duplicate services`);
  if (file.counts?.linkedServices !== links.length || file.counts?.linkedNorms !== linked.size) problems.push(`${shown}: counts differ from the links`);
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
  checkEliMarkers(dir, shown, manifest, norms);
  const statusIds = new Set(status.map((s) => s.relationId));
  if (statusIds.size !== relationIds.size || [...relationIds].some((id) => !statusIds.has(id))) {
    problems.push(`${shown}/expert-status.json: must list every relation exactly once`);
  }
}

for (const line of problems) console.log(line);
console.log(`Checked ${checked} document(s): ${problems.length === 0 ? "all valid" : `${problems.length} problem(s)`}.`);
process.exitCode = problems.length === 0 ? 0 : 1;

/** Optional ELI markers: listed in the manifest, valid, for this release, and exactly one marker per norm. */
function checkEliMarkers(dir, shown, manifest, norms) {
  const name = "eli-markers.json";
  const file = join(dir, name);
  if (!existsSync(file)) return;
  if (!Object.hasOwn(manifest.files ?? {}, name)) problems.push(`${shown}/${name}: not listed in the manifest`);
  let markers;
  try {
    markers = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    problems.push(`${shown}/${name}: not valid JSON`);
    return;
  }
  checked += 1;
  const validate = validator("eli-markers");
  if (!validate(markers)) {
    problems.push(...describeErrors(validate.errors).map((e) => `${shown}/${name} (eli-markers): ${e}`));
    return;
  }
  if (markers.release !== manifest.release) problems.push(`${shown}/${name}: markers of release ${markers.release}, not ${manifest.release}`);
  const fundstelle = new Map(norms.map((n) => [n.key, n.fundstelle]));
  const keys = markers.markers.map((m) => m.key);
  if (new Set(keys).size !== keys.length) problems.push(`${shown}/${name}: duplicate norm keys`);
  for (const m of markers.markers) {
    if (!fundstelle.has(m.key)) problems.push(`${shown}/${name}: unknown norm ${m.key}`);
    else if (fundstelle.get(m.key) !== m.fundstelle) problems.push(`${shown}/${name}: ${m.key} has another citation than norms.json`);
  }
  if (keys.length !== fundstelle.size) problems.push(`${shown}/${name}: ${keys.length} markers for ${fundstelle.size} norms`);
  const sources = new Map(markers.sources.map((s) => [s.sha256, s]));
  for (const m of markers.markers) {
    if (!m.sourceSha256) continue;
    const source = sources.get(m.sourceSha256);
    if (!source) problems.push(`${shown}/${name}: ${m.key} names a file not listed in sources`);
    else if (source.expressionEli !== m.expressionEli) problems.push(`${shown}/${name}: ${m.key} names another version than its file`);
    if (m.elementId !== m.articleElementId && !m.elementId.startsWith(`${m.articleElementId}_`)) {
      problems.push(`${shown}/${name}: ${m.key} names an element outside its article`);
    }
    if ((m.matchedGranularity === "paragraph") !== (m.elementId === m.articleElementId)) {
      problems.push(`${shown}/${name}: ${m.key} has a granularity that does not fit its element`);
    }
  }
  const count = (test) => markers.markers.filter(test).length;
  const expected = {
    norms: markers.markers.length,
    exactParagraph: count((m) => m.status === "exact_paragraph"),
    exactAbsatz: count((m) => m.status === "exact_absatz"),
    coarserMatch: count((m) => m.status === "coarser_match"),
    ambiguous: count((m) => m.status === "ambiguous"),
    unresolved: count((m) => m.status === "unresolved"),
    quoteFound: count((m) => m.quote === "found"),
    quoteNotFound: count((m) => m.quote === "not_found"),
    quoteNotChecked: count((m) => m.quote === "not_checked"),
  };
  for (const [field, value] of Object.entries(expected)) {
    if (markers.summary[field] !== value) problems.push(`${shown}/${name}: summary.${field} is ${markers.summary[field]}, the markers give ${value}`);
  }
}
