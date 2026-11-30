// SPDX-License-Identifier: Apache-2.0
// Tests the PROV-O export (roadmap M4, task C3) with synthetic votes and
// ledger records only.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderProvenance } from "../scripts/prov-turtle.mjs";

const script = new URL("../scripts/export-prov.mjs", import.meta.url).pathname;
const sha = (text) => createHash("sha256").update(text).digest("hex");
const hex = (char) => char.repeat(64);

const vote = {
  id: "vote-0001",
  relationId: `rel:sha256:${hex("a")}`,
  relationDigest: `sha256:${hex("b")}`,
  expertId: "exp-0b9d",
  choice: "eingrenzen",
  scopeNote: "Synthetisch: nur nach schriftlichem Hinweis.",
  citation: { normKey: "sgb1_66", fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23" },
  statement: "allgemeine-einschaetzung-v1",
};

const record = {
  format: "trust-record-v1",
  id: hex("c"),
  kind: "drift_observation",
  recordedAt: "2026-11-24",
  actor: { role: "automation", ref: "drift-check" },
  sourceId: "sgb1_66",
  recordedDigest: hex("d"),
  observedTextDigest: hex("e"),
};

describe("renderProvenance", () => {
  const origins = new Map([[vote.id, { commit: hex("f").slice(0, 40), time: "2026-11-28T10:00:00.000Z" }]]);
  const turtle = renderProvenance([{ ...vote, sequence: 1 }], [record], origins);

  it("writes a vote as a PROV entity attributed to its pseudonym and derived from relation and citation", () => {
    expect(turtle).toContain("@prefix prov: <http://www.w3.org/ns/prov#> .");
    expect(turtle).toContain(`<https://mappingthelaw.org/id/vote/vote-0001> prov:wasAttributedTo <https://mappingthelaw.org/id/expert/exp-0b9d> .`);
    expect(turtle).toMatch(/vote-0001> prov:wasDerivedFrom <https:\/\/mappingthelaw\.org\/id\/relation\/rel%3Asha256%3Aa{64}\/sha256%3Ab{64}> \./);
    expect(turtle).toContain('prov:generatedAtTime "2026-11-28T10:00:00.000Z"^^xsd:dateTime');
    expect(turtle).toContain('mtl:sourceCheckedOn "2026-11-23"^^xsd:date');
  });

  it("writes a drift observation derived from both source versions", () => {
    expect(turtle).toContain(`<https://mappingthelaw.org/id/ledger-record/${hex("c")}> prov:wasDerivedFrom <https://mappingthelaw.org/id/source/sgb1_66/${hex("d")}> .`);
    expect(turtle).toContain(`<https://mappingthelaw.org/id/ledger-record/${hex("c")}> prov:wasDerivedFrom <https://mappingthelaw.org/id/source/sgb1_66/${hex("e")}> .`);
  });

  it("never writes the pseudonymised person's free text or a name", () => {
    expect(turtle).not.toContain("schriftlichem Hinweis");
    expect(turtle).not.toContain("§ 66 Abs. 3 SGB I");
  });

  it("is byte-stable: fixed inputs give a fixed SHA-256", () => {
    expect(renderProvenance([{ ...vote, sequence: 1 }], [record], origins)).toBe(turtle);
    expect(sha(turtle)).toBe(sha(renderProvenance([{ ...vote, sequence: 1 }], [{ ...record }], new Map(origins))));
    // Changes only when the export format changes on purpose.
    expect(sha(turtle)).toBe("c593845294e9368ed9c9bbfe97b6dd128c649eb3f84676064962147186390948");
    // 30.11.2026: only the address of the project's own terms changed, so that PROV and JSON-LD share them.
    const before = turtle.replace("https://mappingthelaw.org/ns#", "https://mappingthelaw.org/vocab/");
    expect(sha(before)).toBe("997825f0f3732510823fb765804efaee863e82438e5689d42fea7a7f7a8c4b20");
  });

  it.each([
    ["an unknown choice", [{ ...vote, sequence: 1, choice: "vielleicht" }], [], /vote choice/],
    ["a duplicate sequence", [{ ...vote, sequence: 1 }, { ...vote, id: "vote-0002", sequence: 1 }], [], /distinct positive release sequences/],
    ["an impossible citation date", [{ ...vote, sequence: 1, citation: { ...vote.citation, quellenstand: "2026-02-30" } }], [], /citation date/],
    ["a vote without Git provenance", [{ ...vote, id: "vote-0009", sequence: 1 }], [], /No recorded Git provenance/],
    ["a malformed ledger record", [], [{ ...record, format: "x" }], /Invalid ledger record/],
  ])("refuses %s", (_, votes, ledger, message) => {
    expect(() => renderProvenance(votes, ledger, origins)).toThrow(message);
  });
});

describe("export:prov script", () => {
  let repo;
  let release;
  const git = (...args) =>
    execFileSync("git", ["-C", repo, ...args], {
      encoding: "utf8",
      env: { ...process.env, GIT_AUTHOR_DATE: "2026-11-28T10:00:00Z", GIT_COMMITTER_DATE: "2026-11-28T10:00:00Z" },
    }).trim();
  const write = (base, path, value) => {
    mkdirSync(dirname(join(base, path)), { recursive: true });
    writeFileSync(join(base, path), typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`);
  };
  const writeRelease = (votes, { count = votes.length, tamperDigest = false } = {}) => {
    const body = `${JSON.stringify(votes, null, 2)}\n`;
    write(release, "expert-votes.json", body);
    write(release, "manifest.json", {
      format: "mapping-the-law-release-v1",
      counts: { expertVotes: count },
      files: { "expert-votes.json": `sha256:${tamperDigest ? hex("0") : sha(body)}` },
    });
  };
  const run = () => spawnSync(process.execPath, [script, release, "--repo", repo], { encoding: "utf8" });

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), "mtl-prov-repo-"));
    release = mkdtempSync(join(tmpdir(), "mtl-prov-release-"));
    git("init", "-q", "-b", "main");
    git("config", "user.name", "Test");
    git("config", "user.email", "test@example.invalid");
    write(repo, "data/votes/2026/vote-0001.json", vote);
    git("add", "-A");
    git("commit", "-qm", "data: add vote");
  });

  afterEach(() => {
    rmSync(repo, { recursive: true, force: true });
    rmSync(release, { recursive: true, force: true });
  });

  it("exports a release vote with the commit that introduced it, byte-identical on every run", () => {
    writeRelease([{ ...vote, sequence: 1 }]);
    const first = run();
    expect(first.status, first.stderr).toBe(0);
    expect(first.stdout).toContain(`mtl:gitCommit "${git("rev-parse", "HEAD")}"`);
    expect(first.stdout).toContain('prov:generatedAtTime "2026-11-28T10:00:00.000Z"^^xsd:dateTime');
    expect(run().stdout).toBe(first.stdout);
  });

  it("still exports a vote whose file was later moved to another folder", () => {
    mkdirSync(join(repo, "data/votes/archive"), { recursive: true });
    git("mv", "data/votes/2026/vote-0001.json", "data/votes/archive/vote-0001.json");
    git("commit", "-qm", "chore: move vote");
    writeRelease([{ ...vote, sequence: 1 }]);
    const result = run();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("mtl:gitCommit");
  });

  it("refuses a release vote that differs from the vote recorded in Git", () => {
    writeRelease([{ ...vote, choice: "zustimmen", sequence: 1 }]);
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("differs from the originally recorded vote");
  });

  it("refuses a file whose checksum does not match the manifest", () => {
    writeRelease([{ ...vote, sequence: 1 }], { tamperDigest: true });
    expect(run().stderr).toContain("Digest mismatch for expert-votes.json");
  });

  it("refuses a manifest whose vote count differs", () => {
    writeRelease([{ ...vote, sequence: 1 }], { count: 2 });
    expect(run().stderr).toContain("vote count differs");
  });

  it("refuses a release vote without a tracked source file", () => {
    writeRelease([{ ...vote, id: "vote-0002", sequence: 1 }]);
    expect(run().stderr).toContain("No tracked source file");
  });

  it("explains its usage without a release folder", () => {
    const result = spawnSync(process.execPath, [script], { encoding: "utf8" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Usage: npm run export:prov");
  });
});
