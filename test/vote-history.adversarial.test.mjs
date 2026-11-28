// SPDX-License-Identifier: Apache-2.0
// Attempts to break the vote order: housekeeping in Git must never change
// which vote of an expert counts as the latest.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readVoteHistory } from "../scripts/vote-history.mjs";

let dir;
let clock = 0;
const git = (...args) =>
  execFileSync("git", ["-C", dir, ...args], {
    encoding: "utf8",
    env: { ...process.env, GIT_AUTHOR_DATE: `2026-11-28T10:00:${String(clock).padStart(2, "0")}Z`, GIT_COMMITTER_DATE: `2026-11-28T10:00:${String(clock).padStart(2, "0")}Z` },
  }).trim();
const write = (path, value) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), JSON.stringify(value));
};
const commit = (message) => {
  clock += 1;
  git("add", "-A");
  git("commit", "-qm", message);
};
const orderOf = (history) => Object.fromEntries([...history].map(([path, entry]) => [path.split("/").pop(), entry.order]));

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mtl-vote-adv-"));
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("vote order survives housekeeping", () => {
  it("keeps the order when an older vote file is moved to another folder", () => {
    write("data/votes/vote-old.json", { id: "vote-old", choice: "zustimmen" });
    commit("data: first vote");
    write("data/votes/vote-new.json", { id: "vote-new", choice: "ablehnen" });
    commit("data: newer vote");
    mkdirSync(join(dir, "data/votes/2026"), { recursive: true });
    renameSync(join(dir, "data/votes/vote-old.json"), join(dir, "data/votes/2026/vote-old.json"));
    commit("chore: sort votes by year");
    const order = orderOf(readVoteHistory(dir));
    expect(order["vote-old.json"]).toBeLessThan(order["vote-new.json"]);
  });

  it("keeps the order when all vote files move at once", () => {
    write("data/votes/vote-a.json", { id: "vote-a" });
    commit("data: a");
    write("data/votes/vote-b.json", { id: "vote-b" });
    commit("data: b");
    mkdirSync(join(dir, "data/votes/archive"), { recursive: true });
    renameSync(join(dir, "data/votes/vote-b.json"), join(dir, "data/votes/archive/vote-b.json"));
    renameSync(join(dir, "data/votes/vote-a.json"), join(dir, "data/votes/archive/vote-a.json"));
    commit("chore: archive");
    const order = orderOf(readVoteHistory(dir));
    expect(order["vote-a.json"]).toBeLessThan(order["vote-b.json"]);
  });

  it("refuses two files that carry the same vote ID", () => {
    write("data/votes/2025/vote-x.json", { id: "vote-x" });
    write("data/votes/2026/vote-x.json", { id: "vote-x" });
    commit("data: duplicate");
    expect(() => readVoteHistory(dir)).toThrow(/same vote ID/);
  });
});

describe("moves and the export", () => {
  it("names the original path, keeps the last content change, and counts an edited move as a change", () => {
    write("data/votes/vote-m.json", { id: "vote-m", choice: "zustimmen" });
    commit("data: vote");
    const introduced = git("rev-parse", "HEAD");
    mkdirSync(join(dir, "data/votes/2026"), { recursive: true });
    renameSync(join(dir, "data/votes/vote-m.json"), join(dir, "data/votes/2026/vote-m.json"));
    commit("chore: move");
    let entry = readVoteHistory(dir).get("data/votes/2026/vote-m.json");
    expect(entry).toMatchObject({ order: 1, introducedIn: introduced, introducedPath: "data/votes/vote-m.json", lastChangedCommit: introduced });
    write("data/votes/2026/vote-m.json", { id: "vote-m", choice: "ablehnen" });
    commit("data: edit");
    entry = readVoteHistory(dir).get("data/votes/2026/vote-m.json");
    expect(entry.lastChangedCommit).toBe(git("rev-parse", "HEAD"));
  });
});
