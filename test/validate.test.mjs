// SPDX-License-Identifier: Apache-2.0
// Tests npm run validate and npm run votes:check on temporary copies with
// synthetic data only.

import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { relationDigest } from "../packages/core/src/index.js";

const repoRoot = new URL("../", import.meta.url).pathname;
const validateScript = join(repoRoot, "scripts/validate.mjs");
const votesScript = join(repoRoot, "scripts/votes-check.mjs");
const example = (name) => JSON.parse(readFileSync(join(repoRoot, "schemas/examples", name), "utf8"));

let dir;
const write = (path, value) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`);
};
const run = (script, args = []) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mtl-validate-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("npm run validate", () => {
  beforeEach(() => cpSync(join(repoRoot, "schemas"), join(dir, "schemas"), { recursive: true }));

  it("accepts the repository's own examples", () => {
    const result = run(validateScript, ["--root", dir]);
    expect(result.status, result.stdout).toBe(0);
    expect(result.stdout).toContain("all valid");
  });

  it("rejects a vote file that breaks the schema and names path and field, not the value", () => {
    write("data/votes/2026/vote-x.json", { ...example("expert-vote.valid.json"), choice: "vielleicht" });
    const result = run(validateScript, ["--root", dir]);
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(/data\/votes\/2026\/vote-x\.json \(expert-vote\): \/choice/);
    expect(result.stdout).not.toContain("vielleicht");
  });

  it("rejects an objection without citation (schema rule)", () => {
    const { citation: _citation, ...vote } = example("expert-vote.valid.json");
    write("data/votes/vote-y.json", vote);
    expect(run(validateScript, ["--root", dir]).status).toBe(1);
  });

  it("rejects an invalid example that passes, and a badly named example", () => {
    write("schemas/examples/expert.invalid.json", example("expert.valid.json"));
    write("schemas/examples/expert.json", example("expert.valid.json"));
    const result = run(validateScript, ["--root", dir]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("expected to be invalid, but passes");
    expect(result.stdout).toContain("must be named");
  });

  it("reports a file that is not JSON", () => {
    write("data/experts/exp-0001.json", "{ not json");
    expect(run(validateScript, ["--root", dir]).stdout).toContain("not valid JSON");
  });
});

describe("npm run votes:check", () => {
  const relation = {
    id: "rel:sha256:" + "a".repeat(64),
    s: "DEC_REFUSAL_SGBI_66",
    p: "requires",
    o: "CONCEPT_HINWEIS",
    applicability: { mode: "atemporal" },
    evidence: [{ fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23" }],
  };
  const vote = (id, expertId, extra = {}) => ({
    id,
    relationId: relation.id,
    relationDigest: relationDigest(relation),
    expertId,
    choice: "zustimmen",
    statement: "allgemeine-einschaetzung-v1",
    ...extra,
  });
  const git = (...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();
  const commit = (message) => {
    git("add", "-A");
    git("commit", "-qm", message);
  };
  const check = () => run(votesScript, ["--repo", dir, "--relations", join(dir, "relations.json")]);

  beforeAll(() => {
    execFileSync("npm", ["run", "build", "-w", "@mappingthelaw/core", "--silent"], { cwd: repoRoot, stdio: "ignore" });
  });

  beforeEach(() => {
    git("init", "-q", "-b", "main");
    git("config", "user.name", "Test");
    git("config", "user.email", "test@example.invalid");
    write("relations.json", [relation]);
    for (const [id, role] of [["exp-0001", "sozialberatung"], ["exp-0002", "anwaltschaft"], ["exp-0003", "wissenschaft"]]) {
      write(`data/experts/${id}.json`, { ...example("expert.valid.json"), id, role });
    }
  });

  it("computes the expert status from Git-ordered votes: three roles agree → fachlich_bestaetigt", () => {
    write("data/votes/2026/vote-1.json", vote("vote-1", "exp-0001"));
    commit("data: vote 1");
    write("data/votes/2026/vote-2.json", vote("vote-2", "exp-0002"));
    write("data/votes/2026/vote-3.json", vote("vote-3", "exp-0003"));
    commit("data: votes 2 and 3");
    const result = check();
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain(`${relation.id}: fachlich_bestaetigt (counted 3`);
  });

  it("refuses to compute any status while one vote file is wrong", () => {
    write("data/votes/2026/vote-1.json", vote("vote-1", "exp-0001"));
    write("data/votes/2026/vote-2.json", vote("vote-2", "exp-9999"));
    commit("data: votes");
    const result = check();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("data/votes/2026/vote-2.json: unknown_expert");
    expect(result.stdout).toContain("no status computed");
  });

  it("reports a vote file that Git does not know yet (no trusted order)", () => {
    write("data/votes/2026/vote-1.json", vote("vote-1", "exp-0001"));
    commit("data: vote 1");
    write("data/votes/2026/vote-2.json", vote("vote-2", "exp-0002"));
    const result = check();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("data/votes/2026/vote-2.json: missing_order");
  });

  it("reports suspected case data in a comment", () => {
    write("data/votes/2026/vote-1.json", vote("vote-1", "exp-0001", { comment: "Wohnt in der Musterstraße 12." }));
    commit("data: vote");
    expect(check().stdout).toContain("vote_invalid (case_data_suspected)");
  });

  it("passes an empty store", () => {
    const result = check();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("0 vote(s)");
  });
});
