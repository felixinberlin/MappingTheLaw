// SPDX-License-Identifier: Apache-2.0
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const script = join(root, "scripts/diff-applicability.mjs");
const release050 = join(root, "data/releases/0.5.0");

function runCli(...args) {
  return spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: "utf8" });
}

describe("scripts/diff-applicability.mjs", () => {
  it("reports a complete partition and H1 leads for Release 0.5.0 (2026-06-30 -> 2026-07-01)", () => {
    const res = runCli("--release", release050, "--from", "2026-06-30", "--to", "2026-07-01", "--format", "json");
    expect(res.status, res.stderr).toBe(0);
    const report = JSON.parse(res.stdout);
    expect(report.release).toBe("0.5.0");
    expect(report.total).toBe(730);

    const { counts } = report;
    expect(
      counts.activated +
        counts.expired +
        counts.unchangedActive +
        counts.unchangedInactive +
        counts.unspecifiedOrUnknown,
    ).toBe(730);
    expect(counts.activated).toBeGreaterThan(0);
    expect(counts.expired).toBeGreaterThan(0);
    expect(counts.disjointPeriodConflicts).toBeGreaterThan(0);
    expect(Array.isArray(report.unspecifiedByNorm)).toBe(true);
    expect(report.unspecifiedByNorm.length).toBeGreaterThan(0);
  });

  it("renders Markdown output by default", () => {
    const res = runCli("--release", release050, "--from", "2026-06-30", "--to", "2026-07-01");
    expect(res.status, res.stderr).toBe(0);
    expect(res.stdout).toContain("# Zeitraumvergleich 0.5.0 (2026-06-30 → 2026-07-01)");
    expect(res.stdout).toContain("## Aktiviert");
    expect(res.stdout).toContain("## Abgelaufen");
    expect(res.stdout).toContain("## Zeitraum-Widersprüche zwischen Kante und Begriff");
  });

  it("fails with exit code 1 on invalid dates", () => {
    const res = runCli("--release", release050, "--from", "2026-02-29", "--to", "2026-07-01");
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/YYYY-MM-DD/);
  });

  it("refuses to write --out inside data/releases/", () => {
    const badOut = join(release050, "diff-report.md");
    const res = runCli("--release", release050, "--from", "2026-06-30", "--to", "2026-07-01", "--out", badOut);
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/außerhalb der Release-Verzeichnisse/);

    const dir = mkdtempSync(join(tmpdir(), "mtl-diff-test-"));
    try {
      const okOut = join(dir, "report.json");
      const ok = runCli("--release", release050, "--from", "2026-06-30", "--to", "2026-07-01", "--format", "json", "--out", okOut);
      expect(ok.status, ok.stderr).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
