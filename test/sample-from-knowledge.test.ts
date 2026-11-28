// Tests the extraction script against a tiny, synthetic copy of the knowledge
// layout in a temporary Git repository. No real data is read.

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const script = new URL("../scripts/sample-from-knowledge.mjs", import.meta.url).pathname;
let root: string;
let knowledge: string;

const concepts = {
  format: "test",
  knownAt: "2026-11-23",
  paragraphs: {
    "SGB I § 60": ["C_FACTS", "C_DUTY"],
    "SGB I § 66": ["C_REFUSAL", "C_DUTY"],
    "SGB I § 65a": ["C_COSTS"],
    "SGB II § 59": ["C_OUTSIDE"],
  },
  concepts: {
    C_FACTS: { label: "Angabe von Tatsachen", definition: "Synthetische Beschreibung." },
    C_DUTY: { label: "Mitwirkungspflichten", definition: null },
    C_REFUSAL: { label: "Versagung", definition: "Synthetische Beschreibung." },
    C_COSTS: { label: "Aufwendungsersatz", definition: "Synthetische Beschreibung." },
    C_OUTSIDE: { label: "Meldepflicht", definition: "Außerhalb des Pakets." },
  },
};

const relations = {
  knownAt: "2026-11-23",
  reviewers: ["a", "b", "c"],
  relations: [
    { id: "r2", s: "concept:C_DUTY", p: "broader_than", o: "concept:C_FACTS", rank: "reviewed", models: ["ja", "anders: broader_than", null] },
    { id: "r1", s: "concept:C_REFUSAL", p: "requires", o: "concept:C_DUTY", rank: "supported", applicability: { mode: "open_ended", from: "2005-01-01" }, models: ["ja", "anders: triggers", "nein"] },
    { id: "r3", s: "concept:C_DUTY", p: "related_to", o: "concept:C_OUTSIDE", rank: "supported", models: ["ja", "ja", "ja"] },
    { id: "g1", s: "concept:C_REFUSAL", p: "governed_by", o: "norm:sgb1_66", rank: "supported", models: ["ja", "ja", "ja"] },
    { id: "g2", s: "concept:C_COSTS", p: "governed_by", o: "norm:sgb1_65a", rank: "reviewed", models: ["ja", null, null] },
    { id: "g3", s: "concept:C_DUTY", p: "governed_by", o: "norm:sgb2_59", rank: "supported", models: ["ja", "ja", "ja"] },
  ],
};

const norms = {
  sgb1_60: { t: "§ 60 Abs. 1 SGB I", n: "Angabe von Tatsachen", geprueftAm: "2026-11-22" },
  sgb1_66: { t: "§ 66 Abs. 1, 3 SGB I", n: "Fehlende Mitwirkung", geprueftAm: "2026-10-16" },
};

function writeJson(path: string, value: unknown) {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, JSON.stringify(value));
}

function run(args: string[]) {
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

function extract(out: string) {
  const result = run(["--knowledge", knowledge, "--out", out]);
  expect(result.status, result.stderr).toBe(0);
  return JSON.parse(readFileSync(out, "utf8"));
}

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "mtl-extract-"));
  knowledge = join(root, "knowledge");
  writeJson(join(knowledge, "content/semantic/graph/concepts.json"), concepts);
  writeJson(join(knowledge, "content/semantic/graph/relations.json"), relations);
  writeJson(join(knowledge, "content/normen.json"), norms);
  const git = (...args: string[]) => execFileSync("git", ["-C", knowledge, ...args], { stdio: "ignore" });
  git("init", "-q");
  git("add", ".");
  git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-q", "-m", "fixture");
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("sample-from-knowledge", () => {
  it("fails with a usage message without --knowledge", () => {
    const result = run([]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Usage");
  });

  it("keeps only relations with both ends in §§ 60–67 SGB I, sorted by id", () => {
    const sample = extract(join(root, "a.json"));
    expect(sample.relations.map((r: { id: string }) => r.id)).toEqual(["r1", "r2"]);
    expect(sample.relations[0]).toMatchObject({ s: "C_REFUSAL", p: "requires", o: "C_DUTY", expertStatus: "offen" });
  });

  it("counts model answers and marks curation without turning it into expert review", () => {
    const sample = extract(join(root, "b.json"));
    const [r1, r2] = sample.relations;
    expect(r1.modelAssessment).toEqual({ asked: 3, answered: 3, agree: 1, carried: 0, reject: 1, counterProposal: 1 });
    expect(r1.curation).toBeNull();
    // "anders: broader_than" on a broader_than relation is carried-over support, not a counter-proposal.
    expect(r2.modelAssessment).toEqual({ asked: 3, answered: 2, agree: 1, carried: 1, reject: 0, counterProposal: 0 });
    expect(r2.curation).toBe("maintainer");
    expect(r2.applicability).toEqual({ mode: "atemporal" });
  });

  it("lists governed_by links to the package's paragraphs only, including § 65a", () => {
    const sample = extract(join(root, "c.json"));
    expect(sample.normLinks.map((l: { id: string; paragraph: string }) => [l.id, l.paragraph])).toEqual([
      ["g1", "66"],
      ["g2", "65a"],
    ]);
  });

  it("includes concepts that take part in a relation or a norm link, and no others", () => {
    const sample = extract(join(root, "d.json"));
    expect(sample.concepts.map((c: { id: string }) => c.id)).toEqual(["C_COSTS", "C_DUTY", "C_FACTS", "C_REFUSAL"]);
  });

  it("writes one norm per paragraph in numeric order, with official link and known check date", () => {
    const sample = extract(join(root, "e.json"));
    expect(sample.norms.map((n: { paragraph: string }) => n.paragraph)).toEqual(["60", "65a", "66"]);
    expect(sample.norms[1]).toEqual({
      paragraph: "65a",
      citation: "§ 65a SGB I",
      title: null,
      url: "https://www.gesetze-im-internet.de/sgb_1/__65a.html",
      checkedAt: null,
    });
    expect(sample.norms[0].checkedAt).toBe("2026-11-22");
  });

  it("is deterministic and records the source commit, not a path", () => {
    const first = readFileSync(join(root, "a.json"), "utf8");
    extract(join(root, "a2.json"));
    expect(readFileSync(join(root, "a2.json"), "utf8")).toBe(first);
    const sample = JSON.parse(first);
    expect(sample.source.commit).toMatch(/^[0-9a-f]{7,}$/);
    expect(first).not.toContain(root);
  });

  it("refuses unknown model answers instead of guessing", () => {
    const broken = join(root, "broken");
    writeJson(join(broken, "content/semantic/graph/concepts.json"), concepts);
    writeJson(join(broken, "content/semantic/graph/relations.json"), {
      ...relations,
      relations: [{ ...relations.relations[0], models: ["vielleicht", "ja", "ja"] }],
    });
    writeJson(join(broken, "content/normen.json"), norms);
    execFileSync("git", ["-C", broken, "init", "-q"]);
    execFileSync("git", ["-C", broken, "add", "."]);
    execFileSync("git", ["-C", broken, "-c", "user.name=T", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "x"]);
    const result = run(["--knowledge", broken, "--out", join(root, "f.json")]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Unknown model answer");
  });
});
