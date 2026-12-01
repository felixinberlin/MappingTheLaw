#!/usr/bin/env node
// Scans what a push would publish: every commit in a range, its author and
// committer addresses, its message, and every file content it adds or
// changes. This repository is public, so this runs before every push.
//
//   node scripts/scan-publish.mjs                     # origin/main..HEAD, or all commits if there is no origin/main
//   node scripts/scan-publish.mjs --range main..future-main
//
// BLOCK findings end with exit code 1. WARN findings only ask for a human
// look. Output names rule, commit and file, never the matched value.
// Dependency-free on purpose.

import { execFileSync } from "node:child_process";
import { basename } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { range: { type: "string" }, repo: { type: "string", default: "." } } });
const git = (...args) => execFileSync("git", ["-C", values.repo, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const gitBuffer = (...args) => execFileSync("git", ["-C", values.repo, ...args], { maxBuffer: 64 * 1024 * 1024 });

function defaultRange() {
  try {
    git("rev-parse", "--verify", "--quiet", "origin/main");
    return "origin/main..HEAD";
  } catch {
    return "HEAD";
  }
}

const range = values.range ?? defaultRange();

const ALLOWED_EMAIL = [/@users\.noreply\.github\.com$/, /^noreply@anthropic\.com$/, /@example\.invalid$/];
/** Synthetic examples that the project's own docs use on purpose. */
const SYNTHETIC = new Set(["123D456789", "12345BG1234567", "12345//1234567", "123456/1234567"]);
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const BINARY = /\.(pdf|png|jpe?g|gif|webp|heic|tiff?|docx?|xlsx?|pptx?|odt|zip|7z|rar|gz|mp4|mov|mp3|wav)$/i;

/** Rules on text: id, severity, pattern, optional filter on the match. */
const TEXT_RULES = [
  { id: "bg-or-customer-number", severity: "BLOCK", pattern: /\b\d{3}[A-Z]\d{6}\b/g, keep: (m) => !SYNTHETIC.has(m) },
  { id: "bg-number", severity: "BLOCK", pattern: /\b\d{5} ?(?:BG|\/\/) ?\d{7}\b|\b\d{6}\/\d{7}\b/gi, keep: (m) => !SYNTHETIC.has(m) },
  { id: "iban", severity: "BLOCK", pattern: /\bDE\d{2}(?: ?\d{4}){4} ?\d{2}\b/g },
  { id: "date-of-birth", severity: "BLOCK", pattern: /\bgeb(?:\.|oren)\s*(?:am\s*)?\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}/gi },
  { id: "private-key", severity: "BLOCK", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { id: "access-token", severity: "BLOCK", pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-ant-[A-Za-z0-9-]{20,}|AKIA[0-9A-Z]{16})\b/g },
];

const FUNDING_WORDS = /\b(Förderung|Bewerbung|Einkommen)\b/;
// Funding material would be prose, so only Markdown is checked; generated
// images in docs/images name concepts such as "Einkommen" legitimately.
const fundingWarnApplies = (path) =>
  (path === "README.md" || (path.startsWith("docs/") && path.endsWith(".md"))) && path !== "docs/agent-prompts.md";

const findings = [];
const add = (severity, rule, commit, where) => findings.push({ severity, rule, commit: commit.slice(0, 7), where });

function scanText(text, commit, where) {
  for (const rule of TEXT_RULES) {
    for (const match of text.matchAll(rule.pattern)) {
      if (!rule.keep || rule.keep(match[0])) {
        add(rule.severity, rule.id, commit, where);
        break;
      }
    }
  }
  for (const match of text.matchAll(EMAIL)) {
    if (!ALLOWED_EMAIL.some((allowed) => allowed.test(match[0]))) {
      add("BLOCK", "foreign-email", commit, where);
      break;
    }
  }
}

const commits = git("rev-list", "--reverse", range).split("\n").filter(Boolean);
const seenBlobs = new Set();

for (const commit of commits) {
  const [author, committer] = git("log", "-1", "--format=%ae%n%ce", commit).trim().split("\n");
  for (const [role, email] of [["author", author], ["committer", committer]]) {
    if (!ALLOWED_EMAIL.some((allowed) => allowed.test(email ?? ""))) add("BLOCK", `${role}-email`, commit, "(commit)");
  }
  scanText(git("log", "-1", "--format=%B", commit), commit, "(message)");

  // Files added or modified by this commit (root commits included).
  const entries = git("diff-tree", "--root", "--no-commit-id", "-r", "-z", "--diff-filter=AM", commit).split("\0").filter(Boolean);
  for (let i = 0; i + 1 < entries.length; i += 2) {
    const blob = entries[i].split(" ")[3];
    const path = entries[i + 1];
    const name = basename(path);
    if (/^\.env(\..+)?$/.test(name) && name !== ".env.example") add("BLOCK", "env-file", commit, path);
    if (BINARY.test(path)) {
      add("BLOCK", "binary-file", commit, path);
      continue;
    }
    if (seenBlobs.has(blob)) continue;
    seenBlobs.add(blob);
    const content = gitBuffer("cat-file", "-p", blob);
    if (content.includes(0)) {
      add("BLOCK", "binary-content", commit, path);
      continue;
    }
    const text = content.toString("utf8");
    if (path !== "package-lock.json") scanText(text, commit, path);
    if (fundingWarnApplies(path) && FUNDING_WORDS.test(text)) add("WARN", "funding-word-read-manually", commit, path);
  }
}

const blocks = findings.filter((f) => f.severity === "BLOCK");
for (const f of findings) console.log(`${f.severity}  ${f.rule.padEnd(28)} ${f.commit}  ${f.where}`);
console.log(`Scanned ${commits.length} commit(s) in ${range}: ${blocks.length} blocking, ${findings.length - blocks.length} to read manually.`);
process.exit(blocks.length > 0 ? 1 : 0);
