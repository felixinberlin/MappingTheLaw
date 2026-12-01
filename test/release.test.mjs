// SPDX-License-Identifier: Apache-2.0
// Builds a release from the small example package and checks it with
// npm run validate, including tampered copies.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const repoRoot = new URL("../", import.meta.url).pathname;
const example = join(repoRoot, "apps/demo/src/sample/mitwirkung.json");
let root;
const releaseDir = () => join(root, "data/releases/0.1.0");
const build = (out) =>
  spawnSync(process.execPath, [join(repoRoot, "scripts/build-release.mjs"), "--package", example, "--release", "0.1.0", "--domain", "sgb1-mitwirkung", "--out", out], { encoding: "utf8" });
const validate = () => spawnSync(process.execPath, [join(repoRoot, "scripts/validate.mjs"), "--root", root], { encoding: "utf8" });
const read = (name) => JSON.parse(readFileSync(join(releaseDir(), name), "utf8"));

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "mtl-release-"));
  cpSync(join(repoRoot, "schemas"), join(root, "schemas"), { recursive: true });
  const result = build(releaseDir());
  if (result.status !== 0) throw new Error(result.stderr);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("build-release", () => {
  it("writes a release that passes every schema, checksum and reference check", () => {
    const result = validate();
    expect(result.status, result.stdout).toBe(0);
  });

  it("is byte-identical when built twice", () => {
    const again = join(root, "again");
    build(again);
    expect(readFileSync(join(again, "manifest.json"), "utf8")).toBe(readFileSync(join(releaseDir(), "manifest.json"), "utf8"));
  });

  it("gives every relation a content-based id and keeps the knowledge id", () => {
    for (const r of read("relations.json")) {
      expect(r.id).toMatch(/^rel:sha256:[0-9a-f]{64}$/);
      expect(r.legacyId).toBeTruthy();
    }
  });

  it("derives an open expert status for every relation, with the relation digest", () => {
    const status = read("expert-status.json");
    expect(status).toHaveLength(read("relations.json").length);
    expect(new Set(status.map((s) => s.status))).toEqual(new Set(["offen"]));
    expect(status.every((s) => /^sha256:[0-9a-f]{64}$/.test(s.relationDigest))).toBe(true);
  });

  it("marks every citation as pending and contains no agent names or model texts", () => {
    expect(new Set(read("relations.json").map((r) => r.evidenceStatus))).toEqual(new Set(["ausstehend"]));
    const all = ["relations.json", "model-assessments.json", "concepts.json", "norms.json"].map((n) => readFileSync(join(releaseDir(), n), "utf8")).join("");
    expect(all).not.toMatch(/claude-agent|codex-agent|gemini-agent|proposedBy|rationale|evidenceExcerpt/);
  });

  it("points governed_by links to the exact norm and lists that norm", () => {
    const norms = new Set(read("norms.json").map((n) => n.key));
    for (const r of read("relations.json").filter((x) => x.p === "governed_by")) expect(norms.has(r.o.slice("norm:".length))).toBe(true);
  });
});

describe("build-release protects the output folder", () => {
  it("replaces an empty folder and an earlier release", () => {
    const out = join(root, "replace");
    mkdirSync(out);
    expect(build(out).status).toBe(0);
    expect(build(out).status).toBe(0);
    expect(existsSync(join(out, "manifest.json"))).toBe(true);
  });

  it.each([
    ["a folder with other files", (out) => {
      mkdirSync(out);
      writeFileSync(join(out, "keep.txt"), "keep");
    }, "keep.txt"],
    ["a release with an added file", (out) => {
      cpSync(releaseDir(), out, { recursive: true });
      writeFileSync(join(out, "keep.txt"), "keep");
    }, "keep.txt"],
    ["a release with an added folder", (out) => {
      cpSync(releaseDir(), out, { recursive: true });
      mkdirSync(join(out, "notes"));
      writeFileSync(join(out, "notes/keep.txt"), "keep");
    }, "notes/keep.txt"],
    ["a folder with another manifest", (out) => {
      mkdirSync(out);
      writeFileSync(join(out, "manifest.json"), JSON.stringify({ format: "other", files: {} }));
    }, "manifest.json"],
    ["a release manifest without a file list", (out) => {
      mkdirSync(out);
      writeFileSync(join(out, "manifest.json"), JSON.stringify({ format: "mapping-the-law-release-v1" }));
      writeFileSync(join(out, "keep.txt"), "keep");
    }, "keep.txt"],
    ["a link to a release", (out) => symlinkSync(releaseDir(), out), "manifest.json"],
  ])("refuses %s and deletes nothing", (name, prepare, kept) => {
    const out = join(root, name.replaceAll(" ", "-"));
    prepare(out);
    const before = readFileSync(join(out, kept), "utf8");
    const result = build(out);
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/Refusing to replace --out/);
    expect(readFileSync(join(out, kept), "utf8")).toBe(before);
  });
});

describe("validate refuses a damaged release", () => {
  it.each([
    ["a changed file", (dir) => writeFileSync(join(dir, "CHANGELOG.md"), "geändert\n"), /checksum differs/],
    ["a relation to a missing concept", (dir) => {
      const relations = JSON.parse(readFileSync(join(dir, "relations.json"), "utf8"));
      relations[0].s = "concept:GONE";
      writeFileSync(join(dir, "relations.json"), `${JSON.stringify(relations, null, 2)}\n`);
    }, /unknown concept GONE/],
    ["a claimed checked citation", (dir) => {
      const relations = JSON.parse(readFileSync(join(dir, "relations.json"), "utf8"));
      relations[0].evidenceStatus = "geprueft";
      writeFileSync(join(dir, "relations.json"), `${JSON.stringify(relations, null, 2)}\n`);
    }, /relations\.json\[0\] \(relation\)/],
  ])("refuses %s", (_, damage, message) => {
    const copy = mkdtempSync(join(tmpdir(), "mtl-release-bad-"));
    cpSync(join(root, "schemas"), join(copy, "schemas"), { recursive: true });
    cpSync(releaseDir(), join(copy, "data/releases/0.1.0"), { recursive: true });
    damage(join(copy, "data/releases/0.1.0"));
    const result = spawnSync(process.execPath, [join(repoRoot, "scripts/validate.mjs"), "--root", copy], { encoding: "utf8" });
    rmSync(copy, { recursive: true, force: true });
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(message);
  });
});
