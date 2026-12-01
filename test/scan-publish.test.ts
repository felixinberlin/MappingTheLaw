// Tests scripts/scan-publish.mjs on temporary Git repositories. Personal-looking
// values are assembled at runtime, so this file itself stays clean for the
// scanner and the boundary test.

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const script = new URL("../scripts/scan-publish.mjs", import.meta.url).pathname;
const OK_EMAIL = "1+test@users.noreply.github.com";
const FOREIGN_EMAIL = ["max.mustermann", "example.org"].join("@");
const REAL_LOOKING_BG = ["987", "B", "654321"].join("");
const BG_NUMBERS = [["98765", "BG", "7654321"].join(""), ["98765", "BG", "7654321"].join(" "), ["98765", "7654321"].join("//"), ["987654", "7654321"].join("/")];
const IBAN = ["DE89", "3704", "0044", "0532", "0130", "00"].join(" ");
const KEY = ["-----BEGIN", "OPENSSH", "PRIVATE KEY-----"].join(" ");
const BIRTH_DATE = ["01", "02", "1980"].join(".");

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function repo() {
  const dir = mkdtempSync(join(tmpdir(), "mtl-scan-"));
  dirs.push(dir);
  execFileSync("git", ["-C", dir, "init", "-q"]);
  return dir;
}

function commit(dir: string, files: Record<string, string | Buffer>, message = "test: add files", email = OK_EMAIL) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  execFileSync("git", ["-C", dir, "add", "-A"]);
  execFileSync("git", ["-C", dir, "-c", "user.name=Test", "-c", `user.email=${email}`, "commit", "-q", "-m", message]);
}

function scan(dir: string, range?: string) {
  const args = [script, "--repo", dir, ...(range ? ["--range", range] : [])];
  const result = spawnSync(process.execPath, args, { encoding: "utf8" });
  return { status: result.status, out: result.stdout + result.stderr };
}

describe("scan-publish", () => {
  it("passes a clean history, including the synthetic example numbers", () => {
    const dir = repo();
    commit(dir, { "README.md": "Beispiele: Max Mustermann, 123D456789, 12345BG1234567, 12345//1234567, 123456/1234567. B 14 AS 28/19 R, 2014/24/EU.\n" });
    const { status, out } = scan(dir);
    expect(status).toBe(0);
    expect(out).toContain("0 blocking");
  });

  it.each([
    ["bg-or-customer-number", { "notes.md": `Kunde ${REAL_LOOKING_BG}\n` }],
    ...BG_NUMBERS.map((number): [string, Record<string, string>] => ["bg-number", { "notes.md": `Zeichen ${number}\n` }]),
    ["iban", { "notes.md": `Konto ${IBAN}\n` }],
    ["date-of-birth", { "notes.md": `geb. ${BIRTH_DATE}\n` }],
    ["private-key", { "id.txt": `${KEY}\nabc\n` }],
    ["foreign-email", { "notes.md": `Kontakt ${FOREIGN_EMAIL}\n` }],
    ["env-file", { ".env": "TOKEN=x\n" }],
    ["binary-file", { "docs/brief.pdf": "%PDF-1.4\n" }],
    ["binary-content", { "data.bin": Buffer.from([0x00, 0x01, 0x02]) }],
  ])("blocks %s and never prints the value", (rule, files) => {
    const dir = repo();
    commit(dir, files as Record<string, string | Buffer>);
    const { status, out } = scan(dir);
    expect(status).toBe(1);
    expect(out).toMatch(new RegExp(`BLOCK\\s+${rule}`));
    for (const secret of [REAL_LOOKING_BG, ...BG_NUMBERS, IBAN, BIRTH_DATE, FOREIGN_EMAIL, "TOKEN=x"]) expect(out).not.toContain(secret);
  });

  it("blocks a commit by a non-noreply author and a value in a commit message", () => {
    const dir = repo();
    commit(dir, { "a.md": "ok\n" }, `fix: Kunde ${REAL_LOOKING_BG}`, FOREIGN_EMAIL);
    const { status, out } = scan(dir);
    expect(status).toBe(1);
    expect(out).toMatch(/BLOCK\s+author-email/);
    expect(out).toMatch(/BLOCK\s+bg-or-customer-number\s+\w+\s+\(message\)/);
    expect(out).not.toContain(FOREIGN_EMAIL);
  });

  it("allows .env.example", () => {
    const dir = repo();
    commit(dir, { ".env.example": "TOKEN=\n" });
    expect(scan(dir).status).toBe(0);
  });

  it("only warns about funding words in README and docs, not in the agent prompts", () => {
    const dir = repo();
    commit(dir, {
      "docs/roadmap.md": "Einkommen nach SGB II\n",
      "docs/agent-prompts.md": "Förderung\n",
      "docs/images/growth-01.svg": "<svg><text>Anlage EK – Einkommen</text></svg>\n",
      "src/a.ts": "// Bewerbung\n",
    });
    const { status, out } = scan(dir);
    expect(status).toBe(0);
    expect(out).toMatch(/WARN\s+funding-word-read-manually\s+\w+\s+docs\/roadmap\.md/);
    expect(out).not.toContain("docs/agent-prompts.md");
    expect(out).not.toContain("src/a.ts");
    expect(out).not.toContain("docs/images/growth-01.svg");
  });

  it("scans only the given range", () => {
    const dir = repo();
    commit(dir, { "old.md": `Kunde ${REAL_LOOKING_BG}\n` });
    commit(dir, { "new.md": "sauber\n" });
    expect(scan(dir, "HEAD~1..HEAD").status).toBe(0);
    expect(scan(dir).status).toBe(1);
  });
});
