// Repository-wide guards for a public repository: nothing may depend on a
// sibling checkout, leak a private path, add an unexpected binary, or start
// GitHub Actions automatically (minutes are limited).

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = new URL("../", import.meta.url).pathname;
const tracked = execFileSync("git", ["-C", root, "ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const read = (file: string) => readFileSync(join(root, file), "utf8");

const CODE = /\.(ts|tsx|mjs|js|json)$/;
const BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|docx?|xlsx?)$/i;
/** Binaries allowed on the integration branch; they never reach main. */
const ALLOWED_BINARIES = /^docs\/design\/concept-[a-z-]+\.png$/;
/** Files that may name local paths: guides for working in the maintainer's workspace. */
const MAY_NAME_PATHS = /^(AGENTS\.md|CLAUDE\.md|docs\/[^/]+\.md|test\/boundary\.test\.ts)$/;

describe("repository boundary", () => {
  it("imports nothing from outside the repository", () => {
    const problems: string[] = [];
    for (const file of tracked.filter((f) => /\.(ts|tsx|mjs|js)$/.test(f))) {
      for (const match of read(file).matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
        const spec = match[1]!;
        if (!spec.startsWith(".")) continue;
        const target = normalize(join(dirname(file), spec));
        if (relative(".", target).startsWith("..")) problems.push(`${file}: ${spec}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("depends on no sibling package and no file: link", () => {
    for (const file of tracked.filter((f) => f.endsWith("package.json"))) {
      const pkg = JSON.parse(read(file)) as Record<string, Record<string, string> | undefined>;
      const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
      for (const [name, version] of Object.entries(deps)) {
        expect(name.startsWith("@felixinberlin/"), `${file}: ${name}`).toBe(false);
        expect(version.startsWith("file:"), `${file}: ${name}@${version}`).toBe(false);
      }
    }
  });

  it("names no local home path outside the workspace guides", () => {
    const problems = tracked
      .filter((f) => !MAY_NAME_PATHS.test(f) && (CODE.test(f) || f.endsWith(".md") || f.endsWith(".html")))
      .filter((f) => /\/home\/[a-z]|\/mnt\/[a-z]\/|[A-Z]:\\\\Users/.test(read(f)));
    expect(problems).toEqual([]);
  });

  it("contains no e-mail address except noreply addresses and test placeholders", () => {
    const allowed = /noreply@anthropic\.com|users\.noreply\.github\.com|@example\.invalid/;
    const problems: string[] = [];
    for (const file of tracked.filter((f) => !BINARY.test(f) && f !== "package-lock.json" && f !== "CODE_OF_CONDUCT.md")) {
      for (const match of read(file).matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[a-z]{2,}/g)) {
        if (!allowed.test(match[0])) problems.push(`${file}: ${match[0]}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("adds no binary file except the allowed concept images", () => {
    expect(tracked.filter((f) => BINARY.test(f) && !ALLOWED_BINARIES.test(f))).toEqual([]);
  });

  it("starts GitHub Actions only by hand", () => {
    for (const file of tracked.filter((f) => /^\.github\/workflows\/.+\.ya?ml$/.test(f))) {
      const text = read(file);
      expect(text, file).toMatch(/workflow_dispatch/);
      expect(text, file).not.toMatch(/^\s*(push|pull_request|pull_request_target|schedule)\s*:/m);
    }
  });
});
