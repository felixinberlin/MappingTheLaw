// SPDX-License-Identifier: Apache-2.0
import { execFileSync } from "node:child_process";

const voteDirectory = "data/votes";
const votePath = (path) => path.startsWith(voteDirectory + "/") && path.endsWith(".json");
const splitPaths = (output) => output.split("\0").filter(Boolean);

/**
 * Index currently present vote files at a pinned commit.
 * Order follows entry onto the first-parent history. Paths added in one
 * commit are ordered lexically. For policy checks, also retain the commit
 * that most recently changed each current file.
 */
export function readVoteHistory(repository, revision = "HEAD") {
  const git = (...args) => execFileSync("git", ["-C", repository, ...args], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const tip = git("rev-parse", "--verify", "--end-of-options", revision + "^{commit}").trim();
  const commits = git("rev-list", "--first-parent", "--full-history", "--reverse", tip, "--", voteDirectory)
    .trim().split("\n").filter(Boolean);
  const history = new Map();
  let previous;
  let order = 0;

  for (const commit of commits) {
    const changes = previous
      ? diffPaths(git("diff", "--name-status", "-z", "--no-renames", previous, commit, "--", voteDirectory))
      : splitPaths(git("ls-tree", "-r", "--name-only", "-z", commit, "--", voteDirectory))
        .map((path) => ({ status: "A", path }));
    previous = commit;
    changes.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

    for (const { status, path } of changes) {
      if (!votePath(path)) continue;
      if (status === "D") {
        history.delete(path);
        continue;
      }
      const existing = history.get(path);
      if (existing) existing.lastChangedCommit = commit;
      else history.set(path, { order: ++order, introducedIn: commit, lastChangedCommit: commit });
    }
  }
  return history;
}

function diffPaths(output) {
  const entries = splitPaths(output);
  const changes = [];
  for (let i = 0; i < entries.length; i += 2) {
    const [status, path] = [entries[i], entries[i + 1]];
    if (!path || !["A", "M", "D", "T"].includes(status)) {
      throw new Error("Unexpected entry in the vote history diff.");
    }
    changes.push({ status, path });
  }
  return changes;
}
