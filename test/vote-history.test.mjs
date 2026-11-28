// SPDX-License-Identifier: Apache-2.0
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readVoteHistory } from "../scripts/vote-history.mjs";

let directory;
const votePath = (name) => "data/votes/2026/vote-" + name + ".json";
const git = (args, env) => execFileSync("git", ["-C", directory, ...args], {
  encoding: "utf8",
  env: { ...process.env, ...env },
}).trim();

function write(path, text = "{}\n") {
  const file = join(directory, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

function commit(message, date = "2026-11-28T10:00:00Z") {
  git(["add", "-A"]);
  git(["commit", "-qm", message], { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  return git(["rev-parse", "HEAD"]);
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "mtl-vote-history-"));
  git(["init", "-q", "-b", "main"]);
  git(["config", "user.name", "Test"]);
  git(["config", "user.email", "test@example.invalid"]);
});

afterEach(() => rmSync(directory, { force: true, recursive: true }));

describe("first-parent vote file history", () => {
  it("orders merge additions by entry onto the first-parent branch and ignores clocks", () => {
    const z = votePath("z");
    const a = votePath("a");
    const b = votePath("b");
    write("README.md");
    commit("root");
    git(["switch", "-qc", "review"]);
    write(b);
    const earlierSideCommit = commit("add vote b", "2026-11-22T10:00:00Z");
    write(a);
    commit("add vote a", "2026-11-23T10:00:00Z");
    git(["switch", "-q", "main"]);
    write(z);
    const first = commit("add vote z", "2026-11-29T10:00:00Z");
    git(["merge", "-q", "--no-ff", "-m", "record review", "review"],
      { GIT_AUTHOR_DATE: "2026-11-24T10:00:00Z", GIT_COMMITTER_DATE: "2026-11-24T10:00:00Z" });
    const merge = git(["rev-parse", "HEAD"]);
    const history = readVoteHistory(directory);
    expect([...history.entries()]).toEqual([
      [z, { order: 1, introducedIn: first, introducedPath: z, lastChangedCommit: first }],
      [a, { order: 2, introducedIn: merge, introducedPath: a, lastChangedCommit: merge }],
      [b, { order: 3, introducedIn: merge, introducedPath: b, lastChangedCommit: merge }],
    ]);
    expect(readVoteHistory(directory, first).has(b)).toBe(false);
    expect(readVoteHistory(directory, earlierSideCommit).get(b)?.order).toBe(1);
  });

  it("preserves introduction order through edits and drops deleted files", () => {
    const a = votePath("a");
    const b = votePath("b");
    write(a);
    write("data/votes/README.md");
    const first = commit("root with a vote");
    write(b);
    const second = commit("add another vote");
    write(a, '{"changed":true}\n');
    const edit = commit("edit the first file");
    expect(readVoteHistory(directory).get(a)).toEqual({ order: 1, introducedIn: first, introducedPath: a, lastChangedCommit: edit });
    rmSync(join(directory, a));
    commit("remove the first file");
    write(a);
    const reintroduced = commit("add the first path again");
    write(votePath("untracked"));
    expect([...readVoteHistory(directory)]).toEqual([
      [b, { order: 2, introducedIn: second, introducedPath: b, lastChangedCommit: second }],
      [a, { order: 3, introducedIn: reintroduced, introducedPath: a, lastChangedCommit: reintroduced }],
    ]);
  });
});
