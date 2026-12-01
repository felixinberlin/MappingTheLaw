#!/usr/bin/env node
// Builds a release (data/releases/<version>/) from a graph package, in the
// exchange format of schemas/. Deterministic: the same package gives the same
// bytes, so checksums and diffs are reproducible.
//
//   node scripts/sample-from-knowledge.mjs --knowledge ../knowledge --all --out /tmp/graph.json
//   node scripts/build-release.mjs --package /tmp/graph.json --release 0.1.0 --rights cc-by-4.0 --rights-file RIGHTS.md
//   node scripts/build-release.mjs --package /tmp/graph.json --release 0.1.0 --rights not-cleared --out /tmp/local
//
// Without cleared rights, the result is for your own work only: it has another format and no licence, the exports
// refuse it, and it cannot be in data/releases.
//
// The release is self-contained: the expert status is derived with the core
// from the release's own (here: empty) expert and vote files.

import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DRAFT_VOTING_POLICY, readGraphPackage, releaseRelationId, tallyRelation } from "../packages/core/dist/index.js";

const { values } = parseArgs({
  options: {
    package: { type: "string" },
    release: { type: "string" },
    domain: { type: "string", default: "sgb2-grundsicherung" },
    out: { type: "string" },
    rights: { type: "string" },
    "rights-file": { type: "string" },
    // Only here to refuse it with a reason.
    previous: { type: "string" },
  },
});
function refuse(message) {
  console.error(message);
  process.exit(2);
}
if (values.previous !== undefined) refuse("--previous is not supported: this script does not compare releases.");
if (!values.package || !/^\d+\.\d+\.\d+$/.test(values.release ?? "")) {
  refuse("Usage: node scripts/build-release.mjs --package <graph.json> --release <x.y.z> --rights cc-by-4.0 --rights-file <RIGHTS.md> [--domain <slug>] [--out <dir>]\n"
    + "       node scripts/build-release.mjs --package <graph.json> --release <x.y.z> --rights not-cleared --out <dir> [--domain <slug>]");
}
// No default: only a person can say that the rights are cleared, and why. The script never writes that itself.
const cleared = values.rights === "cc-by-4.0";
if (!cleared && values.rights !== "not-cleared") refuse("Choose --rights cc-by-4.0 or --rights not-cleared. There is no default.");
if (cleared && !values["rights-file"]) refuse("--rights cc-by-4.0 needs --rights-file: the text that says who cleared which rights.");
if (!cleared && values["rights-file"]) refuse("--rights-file is only for --rights cc-by-4.0.");
if (!cleared && !values.out) refuse("--rights not-cleared needs --out, so that a local build never lands among the releases.");
const rights = cleared ? readFileSync(resolve(values["rights-file"]), "utf8") : undefined;
if (rights?.trim() === "") refuse("The file in --rights-file is empty.");
/** Other programs read only releases, so they refuse a local build. */
const FORMAT = cleared ? "mapping-the-law-release-v1" : "mapping-the-law-local-build-v1";

const pkg = readGraphPackage(JSON.parse(readFileSync(resolve(values.package), "utf8")));
const outDir = resolve(values.out ?? join("data", "releases", values.release));
/** The real path, also when the last folders do not exist yet. */
function realPath(path) {
  return existsSync(path) || dirname(path) === path ? realpathSync(path) : join(realPath(dirname(path)), basename(path));
}
const releases = realPath(fileURLToPath(new URL("../data/releases", import.meta.url)));
if (!cleared && `${realPath(outDir)}${sep}`.startsWith(`${releases}${sep}`)) refuse("A build without cleared rights must not be in data/releases.");
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

// The output folder is deleted before writing. Only a missing folder, an empty one, or one whose every entry is a
// regular file listed in its own release manifest may be replaced; anything unclear is refused.
function isReplaceable(dir) {
  const stat = lstatSync(dir, { throwIfNoEntry: false });
  if (!stat) return true;
  if (!stat.isDirectory()) return false;
  const entries = readdirSync(dir, { withFileTypes: true });
  if (entries.length === 0) return true;
  if (!entries.every((entry) => entry.isFile()) || !entries.some((entry) => entry.name === "manifest.json")) return false;
  try {
    const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
    // A local build never replaces a release, nor the other way round.
    if (manifest?.format !== FORMAT) return false;
    return entries.every(({ name }) => name === "manifest.json" || Object.hasOwn(manifest.files, name));
  } catch {
    return false;
  }
}

// --- Norm keys: "SGB II § 59" → "sgb2_59", "SGG § 66" → "sgg_66".
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
function normKey(paragraph) {
  const match = /^(.+?) § (\d+[a-z]?)$/.exec(paragraph);
  if (!match) throw new Error(`Cannot derive a norm key from ${paragraph}`);
  const [, law, number] = match;
  const sgb = /^SGB ([IVX]+)$/.exec(law);
  const prefix = sgb ? `sgb${ROMAN.indexOf(sgb[1])}` : law.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${prefix}_${number}`;
}

function applicability(a) {
  if (a.mode === "open_ended" && a.from) return { mode: "open_ended", from: a.from };
  if (a.mode === "bounded" && a.from && a.until) return { mode: "bounded", from: a.from, until: a.until };
  if (a.mode === "atemporal") return { mode: "atemporal" };
  return { mode: "unspecified" };
}

const relationId = releaseRelationId;
const evidenceOut = (items = []) =>
  items.map((e) => ({ kind: e.kind, fundstelle: e.fundstelle, url: e.url, quellenstand: e.quellenstand }));

const concepts = pkg.concepts
  .map((c) => ({ id: c.id, label: c.label, definition: c.definition, validity: null }))
  .sort((a, b) => a.id.localeCompare(b.id));

const keyOf = new Map(pkg.norms.map((n) => [n.paragraph, normKey(n.paragraph)]));
const paragraphNorms = pkg.norms.map((n) => ({
  key: keyOf.get(n.paragraph),
  fundstelle: n.citation,
  ...(n.title ? { title: n.title } : {}),
  url: n.url,
  quellenstand: n.checkedAt,
  eli: "unresolved",
}));
// Exact norms that links point to (e.g. § 41a Abs. 3), with the paragraph's link and date.
const byParagraph = new Map(pkg.norms.map((n) => [n.paragraph, n]));
const exactNorms = new Map();
for (const l of pkg.normLinks) {
  if (!l.normKey || l.normKey === keyOf.get(l.paragraph) || exactNorms.has(l.normKey)) continue;
  const parent = byParagraph.get(l.paragraph);
  exactNorms.set(l.normKey, {
    key: l.normKey,
    fundstelle: l.normCitation ?? parent.citation,
    url: parent.url,
    quellenstand: parent.checkedAt,
    eli: "unresolved",
  });
}
const known = new Set(paragraphNorms.map((n) => n.key));
const norms = [...paragraphNorms, ...[...exactNorms.values()].filter((n) => !known.has(n.key))]
  .sort((a, b) => a.key.localeCompare(b.key));

const statements = [
  ...pkg.relations.map((r) => ({
    legacyId: r.id,
    s: `concept:${r.s}`,
    p: r.p,
    o: `concept:${r.o}`,
    applicability: applicability(r.applicability),
    evidence: evidenceOut(r.evidence),
    evidenceStatus: r.evidenceStatus ?? "ausstehend",
    curation: r.curation,
    assessment: r.modelAssessment,
  })),
  ...pkg.normLinks.map((l) => ({
    legacyId: l.id,
    s: `concept:${l.concept}`,
    p: "governed_by",
    o: `norm:${l.normKey ?? keyOf.get(l.paragraph)}`,
    applicability: applicability(l.applicability),
    evidence: [],
    evidenceStatus: "ausstehend",
    curation: l.curation,
    assessment: l.modelAssessment,
  })),
].map((st) => ({ ...st, id: relationId(st.s, st.p, st.o) }));

const seen = new Set();
for (const st of statements) {
  if (seen.has(st.id)) throw new Error(`Two statements share subject, type and object: ${st.s} ${st.p} ${st.o}`);
  seen.add(st.id);
}
statements.sort((a, b) => a.id.localeCompare(b.id));

const relations = statements.map((st) => ({
  id: st.id,
  legacyId: st.legacyId,
  s: st.s,
  p: st.p,
  o: st.o,
  origin: "imported",
  applicability: st.applicability,
  evidence: st.evidence,
  evidenceStatus: st.evidenceStatus,
  ...(st.curation === "maintainer" ? { curation: { by: "maintainer" } } : {}),
}));

const modelAssessments = statements.map(({ id, assessment: m }) => ({
  relationId: id,
  asked: m.asked,
  answered: m.answered,
  agree: m.agree,
  carried: m.carried,
  reject: m.reject,
  counterProposal: m.counterProposal,
  ...(typeof m.score === "number" ? { score: m.score } : {}),
  ...(m.band ? { band: m.band } : {}),
}));

// Derived: the expert status of every relation from the release's own votes.
const experts = [];
const votes = [];
const expertStatus = relations.map((r) => {
  const tally = tallyRelation(
    {
      id: r.id,
      s: r.s,
      p: r.p,
      o: r.o,
      applicability: r.applicability,
      evidence: r.evidence.map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })),
    },
    [],
    {},
    DRAFT_VOTING_POLICY,
  );
  return { relationId: r.id, relationDigest: tally.relationDigest, status: tally.status };
});

const diff = {
  from: null,
  to: values.release,
  added: relations.map((r) => r.id),
  removed: [],
  changed: [],
};
const diffName = "diff-from-none.json";

const cited = relations.filter((r) => r.evidence.some((e) => e.kind === "model_cited")).length;
const changelog = `# ${cleared ? "Release" : "Lokaler Stand, Rechte nicht geklärt:"} ${values.release}

Datenstand ${pkg.knownAt} · Quelle: ${pkg.source.repository}, Commit ${pkg.source.commit}

- ${concepts.length} Begriffe, ${norms.length} Normen, ${relations.length} Verbindungen (davon ${pkg.normLinks.length} Zuordnungen „ist geregelt in“).
- Alle Bewertungen stammen aus Modellrunden oder aus der Sichtung durch das Projekt. Fachleute haben noch keine Verbindung geprüft; der Fachstatus aller Verbindungen ist „offen“.
- Belege: ${cited} Verbindungen mit Fundstellen, die Modelle für sie genannt haben (keine Fachprüfung); die übrigen mit den Normen ihrer Begriffe als Hinweis oder ohne Fundstelle. Kein Beleg ist bisher geprüft (\`evidenceStatus: ausstehend\`).
- ELI-Kennungen sind noch nicht aufgelöst (\`eli: unresolved\`).
`;

const LOCAL_RIGHTS = `# Rechte

**Nicht geklärt.** Dieser Stand ist nur für die eigene Arbeit gedacht. Es gibt keine Lizenz und keine Freigabe. Er darf nicht veröffentlicht oder weitergegeben werden, bis die Rechte geklärt sind.
`;

const files = {
  "concepts.json": json(concepts),
  "norms.json": json(norms),
  "relations.json": json(relations),
  "model-assessments.json": json(modelAssessments),
  "experts.json": json(experts),
  "expert-votes.json": json(votes),
  "expert-status.json": json(expertStatus),
  [diffName]: json(diff),
  "CHANGELOG.md": changelog,
  "RIGHTS.md": rights ?? LOCAL_RIGHTS,
};
const manifest = {
  format: FORMAT,
  release: values.release,
  domain: values.domain,
  knownAt: pkg.knownAt,
  ...(cleared ? { license: "CC-BY-4.0" } : { rights: "not-cleared" }),
  counts: { concepts: concepts.length, norms: norms.length, relations: relations.length, expertVotes: votes.length },
  files: Object.fromEntries(Object.keys(files).sort().map((name) => [name, `sha256:${sha256(files[name])}`])),
  derived: ["expert-status.json"],
  changes: "CHANGELOG.md",
  diff: diffName,
};

if (!isReplaceable(outDir)) {
  refuse(`Refusing to replace --out: it must be missing, empty or hold nothing but an earlier ${cleared ? "release" : "local build"}.`);
}
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const [name, text] of Object.entries(files)) writeFileSync(join(outDir, name), text);
writeFileSync(join(outDir, "manifest.json"), json(manifest));
console.log(`${cleared ? "Release" : "Local build, rights not cleared,"} ${values.release}: ${concepts.length} concepts, ${norms.length} norms, ${relations.length} relations (${cited} with cited statutes) → ${outDir}`);
