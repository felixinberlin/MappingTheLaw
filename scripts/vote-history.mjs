// SPDX-License-Identifier: Apache-2.0
import { execFileSync } from "node:child_process";

const voteDirectory = "data/votes";
const votePath = (path) => path.startsWith(voteDirectory + "/") && path.endsWith(".json");
const splitPaths = (output) => output.split("\0").filter(Boolean);

/** A vote is identified by its ID (the file name), not by its folder. */
const voteIdOf = (path) => path.slice(path.lastIndexOf("/") + 1, -".json".length);

/**
 * Index currently present vote files at a pinned commit.
 *
 * Order follows entry onto the first-parent history; paths added in one
 * commit are ordered lexically. A vote keeps its order when its file moves
 * within one commit (identity is the vote ID), so housekeeping in Git can
 * never make an older vote the latest one. A vote deleted in one commit is
 * withdrawn; a later re-add is a new submission with a new order. Two current files with the same vote ID are
 * refused. For policy checks, each entry also names the commit and path that
 * introduced the vote and the commit that last changed its content.
 */
export function readVoteHistory(repository, revision = "HEAD") {
  const git = (...args) => execFileSync("git", ["-C", repository, ...args], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const blob = (commit, path) => git("rev-parse", "--verify", "--quiet", commit + ":" + path).trim();
  const tip = git("rev-parse", "--verify", "--end-of-options", revision + "^{commit}").trim();
  const commits = git("rev-list", "--first-parent", "--full-history", "--reverse", tip, "--", voteDirectory)
    .trim().split("\n").filter(Boolean);
  /** vote ID → entry; `path` is the current path (null only between a delete and an add in one commit). */
  const votes = new Map();
  let previous;
  let order = 0;

  for (const commit of commits) {
    const changes = previous
      ? diffPaths(git("diff", "--name-status", "-z", "--no-renames", previous, commit, "--", voteDirectory))
      : splitPaths(git("ls-tree", "-r", "--name-only", "-z", commit, "--", voteDirectory))
        .map((path) => ({ status: "A", path }));
    changes.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    const relevant = changes.filter(({ path }) => votePath(path));

    // Deletions first, so a move within one commit (delete + add) keeps the vote's identity.
    const removedHere = new Map();
    for (const { status, path } of relevant) {
      if (status !== "D") continue;
      const entry = votes.get(voteIdOf(path));
      if (entry && entry.path === path) {
        removedHere.set(entry.id, { path, blob: blob(previous, path) });
        entry.path = null;
      }
    }
    for (const { status, path } of relevant) {
      if (status === "D") continue;
      const id = voteIdOf(path);
      const entry = votes.get(id);
      if (!entry) {
        votes.set(id, { id, order: ++order, introducedIn: commit, introducedPath: path, lastChangedCommit: commit, path });
        continue;
      }
      if (entry.path !== null && entry.path !== path) {
        throw new Error("Two vote files carry the same vote ID: " + id + ".");
      }
      const moved = removedHere.get(id);
      const sameContent = moved !== undefined && moved.blob === blob(commit, path);
      if (!sameContent) entry.lastChangedCommit = commit;
      entry.path = path;
    }
    // A vote deleted without being re-added in the same commit is withdrawn;
    // if its file comes back later, it is a new submission with a new order.
    for (const id of removedHere.keys()) if (votes.get(id)?.path === null) votes.delete(id);
    previous = commit;
  }

  const history = new Map();
  for (const entry of [...votes.values()].filter((e) => e.path !== null).sort((a, b) => a.order - b.order)) {
    history.set(entry.path, {
      order: entry.order,
      introducedIn: entry.introducedIn,
      introducedPath: entry.introducedPath,
      lastChangedCommit: entry.lastChangedCommit,
    });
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
