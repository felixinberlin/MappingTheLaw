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
  reviewers: ["alpha-agent", "beta-agent", "gamma-agent"],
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
    expect(r1.modelAssessment).toEqual({ asked: 3, answered: 3, agree: 1, carried: 0, reject: 1, counterProposal: 1, score: null, band: "model_none" });
    expect(r1.curation).toBeNull();
    // "anders: broader_than" on a broader_than relation is carried-over support, not a counter-proposal.
    expect(r2.modelAssessment).toEqual({ asked: 3, answered: 2, agree: 1, carried: 1, reject: 0, counterProposal: 0, score: null, band: "model_none" });
    expect(r2.curation).toBe("maintainer");
    expect(r2.applicability).toEqual({ mode: "atemporal" });
  });

  it("lists governed_by links to the package's paragraphs only, including § 65a", () => {
    const sample = extract(join(root, "c.json"));
    expect(sample.normLinks.map((l: { id: string; paragraph: string }) => [l.id, l.paragraph])).toEqual([
      ["g1", "SGB I § 66"],
      ["g2", "SGB I § 65a"],
    ]);
  });

  it("includes concepts that take part in a relation or a norm link, and no others", () => {
    const sample = extract(join(root, "d.json"));
    expect(sample.concepts.map((c: { id: string }) => c.id)).toEqual(["C_COSTS", "C_DUTY", "C_FACTS", "C_REFUSAL"]);
  });

  it("writes one norm per paragraph in numeric order, with official link and known check date", () => {
    const sample = extract(join(root, "e.json"));
    expect(sample.norms.map((n: { paragraph: string }) => n.paragraph)).toEqual(["SGB I § 60", "SGB I § 65a", "SGB I § 66"]);
    expect(sample.norms[1]).toEqual({
      paragraph: "SGB I § 65a",
      label: "§ 65a SGB I",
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

  it("keeps each agent's answers private: only counts, value and band are written", () => {
    extract(join(root, "p.json"));
    const text = readFileSync(join(root, "p.json"), "utf8");
    for (const agent of relations.reviewers) expect(text).not.toContain(agent);
    expect(text).not.toContain("anders: triggers");
    expect(text).not.toContain("proposedBy");
  });

  it("exports the whole graph with --all, including links to norms of other laws", () => {
    const result = run(["--knowledge", knowledge, "--all", "--out", join(root, "all.json")]);
    expect(result.status, result.stderr).toBe(0);
    const sample = JSON.parse(readFileSync(join(root, "all.json"), "utf8"));
    expect(sample.relations.map((r: { id: string }) => r.id).sort()).toEqual(["r1", "r2", "r3"]);
    expect(sample.normLinks.map((l: { paragraph: string }) => l.paragraph).sort()).toEqual(["SGB I § 65a", "SGB I § 66", "SGB II § 59"]);
    expect(sample.norms.find((n: { paragraph: string }) => n.paragraph === "SGB II § 59").url).toBe(
      "https://www.gesetze-im-internet.de/sgb_2/__59.html",
    );
  });

  it("selects other laws with --paragraphs and reads norm keys without an underscore", () => {
    const dir = join(root, "k2");
    writeJson(join(dir, "content/semantic/graph/concepts.json"), {
      ...concepts,
      paragraphs: { "SGB II § 41a": ["C_FACTS", "C_DUTY"] },
    });
    writeJson(join(dir, "content/semantic/graph/relations.json"), {
      ...relations,
      relations: [
        relations.relations[0],
        { id: "g9", s: "concept:C_DUTY", p: "governed_by", o: "norm:sgb2_41a3", rank: "supported", models: ["ja", "ja", "ja"] },
      ],
    });
    writeJson(join(dir, "content/normen.json"), norms);
    execFileSync("git", ["-C", dir, "init", "-q"]);
    execFileSync("git", ["-C", dir, "add", "."]);
    execFileSync("git", ["-C", dir, "-c", "user.name=T", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "x"]);
    const result = run(["--knowledge", dir, "--paragraphs", "^SGB II § 41a$", "--package", "Test", "--out", join(root, "k2.json")]);
    expect(result.status, result.stderr).toBe(0);
    const sample = JSON.parse(readFileSync(join(root, "k2.json"), "utf8"));
    expect(sample.package).toBe("Test");
    expect(sample.normLinks.map((l: { paragraph: string }) => l.paragraph)).toEqual(["SGB II § 41a"]);
  });

  it("attaches statutes an agent cited for a relation, else marks the concepts' norms, without naming the agent", () => {
    const dir = join(root, "k3");
    writeJson(join(dir, "content/semantic/graph/concepts.json"), concepts);
    writeJson(join(dir, "content/semantic/graph/relations.json"), relations);
    writeJson(join(dir, "content/normen.json"), norms);
    writeJson(join(dir, "content/semantic/provenance-registry.json"), {
      sources: [{ sourceId: "SRC_NORM_SGB1_66", title: "§ 66 Abs. 3 SGB I (Hinweis)", stableUrl: "https://www.gesetze-im-internet.de/sgb_1/__66.html", retrievalDate: "2026-10-16", evidenceExcerpt: "PASSAGE-MUST-NOT-LEAK" }],
    });
    writeJson(join(dir, "content/trust/ledger/2026-10-22-relation-assertion-aaa.json"), {
      kind: "relation_assertion", id: "aaa", actor: { role: "automation", ref: "secret-agent" },
      subject: { kind: "concept", id: "C_REFUSAL" }, predicate: "requires", object: { kind: "concept", id: "C_DUTY" },
      sources: [{ sourceId: "SRC_NORM_SGB1_66", contentDigest: "0".repeat(64) }],
    });
    execFileSync("git", ["-C", dir, "init", "-q"]);
    execFileSync("git", ["-C", dir, "add", "."]);
    execFileSync("git", ["-C", dir, "-c", "user.name=T", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "x"]);
    const result = run(["--knowledge", dir, "--out", join(root, "k3.json")]);
    expect(result.status, result.stderr).toBe(0);
    const text = readFileSync(join(root, "k3.json"), "utf8");
    const sample = JSON.parse(text);
    const r1 = sample.relations.find((r: { id: string }) => r.id === "r1");
    expect(r1.evidence).toEqual([
      { kind: "model_cited", fundstelle: "§ 66 Abs. 3 SGB I (Hinweis)", url: "https://www.gesetze-im-internet.de/sgb_1/__66.html", quellenstand: "2026-10-16" },
    ]);
    expect(r1.evidenceStatus).toBe("ausstehend");
    const r2 = sample.relations.find((r: { id: string }) => r.id === "r2");
    expect(r2.evidence.every((e: { kind: string }) => e.kind === "concept_norm")).toBe(true);
    expect(text).not.toContain("secret-agent");
    expect(text).not.toContain("PASSAGE-MUST-NOT-LEAK");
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
