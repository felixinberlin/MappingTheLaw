// SPDX-License-Identifier: Apache-2.0
// Windows and macOS usually ignore upper and lower case. With View.tsx and
// view.ts in one folder, "./view.js" could load either of them there.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const clashes = (files) => {
  const groups = new Map();
  for (const file of files) {
    const module = file.replace(/(?:\.d)?\.(?:[cm]?[jt]s|[jt]sx)$/, "");
    groups.set(module.toLowerCase(), (groups.get(module.toLowerCase()) ?? new Set()).add(module));
  }
  return [...groups.values()].filter((names) => names.size > 1).map((names) => [...names].sort());
};

it("has no file names that differ only by upper and lower case", () => {
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: fileURLToPath(new URL("../", import.meta.url)), encoding: "utf8" });
  expect(clashes(files.split("\n").filter(Boolean))).toEqual([]);
});

it("would notice them, also with different endings", () => {
  expect(clashes(["a/View.tsx", "a/view.ts", "b/view.ts", "a/Other.css", "a/other.css"])).toEqual([["a/View", "a/view"], ["a/Other.css", "a/other.css"]]);
});
