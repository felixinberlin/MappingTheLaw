#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { renderProvenance } from "@mappingthelaw/prov";
import { readVoteHistory } from "./vote-history.mjs";

const voteFile = "expert-votes.json";
const ledgerFile = "trust-ledger.json";
const digest = (bytes) => "sha256:" + createHash("sha256").update(bytes).digest("hex");
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function parse(bytes, label) {
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new Error("Invalid JSON in " + label + ".");
  }
}

function releaseFile(directory, file) {
  const path = join(directory, file);
  if (!lstatSync(path).isFile()) throw new Error("Expected a regular release file for " + file + ".");
  return readFileSync(path);
}

function readRelease(directory) {
  const manifest = parse(releaseFile(directory, "manifest.json"), "manifest.json");
  if (!object(manifest) || manifest.format !== "mapping-the-law-release-v1" || !object(manifest.files)) {
    throw new Error("Expected a Mapping the Law release manifest.");
  }
  const readList = (file) => {
    if (!Object.hasOwn(manifest.files, file)) throw new Error("Manifest does not list " + file + ".");
    const bytes = releaseFile(directory, file);
    if (digest(bytes) !== manifest.files[file]) throw new Error("Digest mismatch for " + file + ".");
    const value = parse(bytes, file);
    if (!Array.isArray(value)) throw new Error("Expected an array in " + file + ".");
    return value;
  };
  const votes = readList(voteFile);
  if (manifest.counts?.expertVotes !== votes.length) throw new Error("Manifest vote count differs from the release.");
  const ledger = Object.hasOwn(manifest.files, ledgerFile) ? readList(ledgerFile) : [];
  return { votes, ledger };
}

function gitOrigins(repository, revision, votes) {
  const origins = new Map();
  if (votes.length === 0) return origins;
  const byId = new Map();
  for (const [path, entry] of readVoteHistory(repository, revision)) {
    const id = basename(path, ".json");
    if (byId.has(id)) throw new Error("Multiple files share a vote ID in Git.");
    byId.set(id, { path, ...entry });
  }
  const git = (...args) => execFileSync("git", ["-C", repository, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const vote of votes) {
    if (!object(vote)) throw new Error("Expected an expert vote object.");
    const { sequence, ...submitted } = vote;
    const entry = byId.get(submitted.id);
    if (!entry) throw new Error("No tracked source file for a release vote.");
    const original = parse(git("show", entry.introducedIn + ":" + (entry.introducedPath ?? entry.path)), "the vote source in Git");
    if (!isDeepStrictEqual(original, submitted)) throw new Error("Release vote differs from the originally recorded vote.");
    const timestamp = new Date(git("show", "-s", "--format=%cI", entry.introducedIn).trim());
    if (!Number.isFinite(timestamp.getTime())) throw new Error("Invalid Git committer time.");
    origins.set(submitted.id, { commit: entry.introducedIn, time: timestamp.toISOString() });
  }
  return origins;
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      repo: { type: "string", default: "." },
      ref: { type: "string", default: "HEAD" },
    },
  });
  if (positionals.length !== 1) throw new Error("Usage: npm run export:prov -- <release-folder> [--repo <path>] [--ref <revision>]");
  const { votes, ledger } = readRelease(positionals[0]);
  const origins = gitOrigins(values.repo, values.ref, votes);
  process.stdout.write(renderProvenance(votes, ledger, origins));
} catch (error) {
  console.error(error instanceof Error ? error.message : "Could not export provenance.");
  process.exitCode = 1;
}
