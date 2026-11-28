#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// npm run votes:check: checks the vote store and, only if every file passes,
// prints the expert status of each relation that has votes.
//
// - data/experts/*.json and data/votes/**.json are validated against their
//   schemas, then checked by the core (unknown experts or relations, vote
//   rules, case-data patterns, order)
// - the order of votes comes from the first-parent Git history, never from a
//   field in the file
// - relations come from --relations <file> (default data/relations.json);
//   without relations every vote is reported as unknown_relation
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { parseArgs } from "node:util";
import { checkVoteStore, DRAFT_VOTING_POLICY } from "../packages/core/dist/index.js";
import { createValidators } from "./schema-validator.mjs";
import { readVoteHistory } from "./vote-history.mjs";

const { values } = parseArgs({
  options: { repo: { type: "string", default: "." }, relations: { type: "string" }, ref: { type: "string", default: "HEAD" } },
});
const repo = values.repo;
const validator = createValidators(new URL("../schemas", import.meta.url).pathname);
const isExpert = validator("expert");
const isVote = validator("expert-vote");

function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).sort().flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith(".json") ? [path] : [];
  });
}
const read = (dir) => files(join(repo, dir)).map((path) => ({ path: relative(repo, path), text: readFileSync(path, "utf8") }));

function loadRelations() {
  const path = values.relations ?? join(repo, "data", "relations.json");
  if (!existsSync(path)) return [];
  const value = JSON.parse(readFileSync(path, "utf8"));
  const relations = Array.isArray(value) ? value : value.relations;
  if (!Array.isArray(relations)) throw new Error("Expected a list of relations in " + path);
  return relations;
}

try {
  const voteFiles = read("data/votes");
  const history = voteFiles.length > 0 ? readVoteHistory(repo, values.ref) : new Map();
  const result = checkVoteStore({
    expertFiles: read("data/experts"),
    voteFiles,
    relations: loadRelations(),
    isExpert: (v) => isExpert(v),
    isVote: (v) => isVote(v),
    orderOf: (path) => history.get(path)?.order,
    policy: DRAFT_VOTING_POLICY,
  });
  if (!result.ok) {
    for (const p of result.problems) console.log(`${p.path}: ${p.code}${p.problems ? " (" + p.problems.join(", ") + ")" : ""}`);
    console.log(`${result.problems.length} problem(s); no status computed.`);
    process.exitCode = 1;
  } else {
    let shown = 0;
    for (const [id, tally] of result.tallies) {
      if (tally.counted + tally.hints.length + tally.stale.length + tally.invalid.length === 0) continue;
      shown += 1;
      console.log(`${id}: ${tally.status} (counted ${tally.counted}, hints ${tally.hints.length}, stale ${tally.stale.length})`);
    }
    console.log(`Vote store valid: ${voteFiles.length} vote(s), ${shown} relation(s) with votes.`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
