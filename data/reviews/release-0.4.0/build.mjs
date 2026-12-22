#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Builds release 0.4.0 from release 0.3.0, the graph-studio vote (studio-vote.json), the fourth review round
// (round-4.json) and the reviewed proposals for new relations (new-relations.json). Offline and deterministic: the
// same inputs give the same bytes.
//
//   npm run build:packages
//   node data/reviews/release-0.4.0/build.mjs --gii ~/Jobcenter-research/gii/2026-12-02 --xml-dir <folder> [--xml-dir <folder>]   (folders holding the four RIS files of release 0.3.0)
//
// Rules (README.md in this folder):
// - The graph-studio vote counts as one more model vote on the relations of 0.3.0: approve → agree, a counter-proposal
//   (other type, other norm, other period) → counterProposal, remove_redundant → reject, abstain → asked only.
// - A change (other type or direction, other norm, period, removal, new relation) is adopted only when a blind second
//   check chose the proposal without knowing which option was proposed, and, for every change that states something
//   new, a fragment of the statute text occurs at the cited provision (checkQuote). The period must overlap the
//   validity of both concepts, the change must not close a cycle among broader_than, part_of, requires, supersedes and
//   exception_to, and an existing statement with the same triple absorbs the change.
// - A related_to statement is dropped as redundant when a sharper statement between the same two concepts remains.
// - Expert status is derived from the release's own (empty) votes: every statement is "offen".

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DRAFT_VOTING_POLICY, formatAddress, missingFragments, parseNormTitle, releaseRelationId, tallyRelation } from "../../../packages/core/dist/index.js";
import { buildEliMarkers } from "../../../packages/eli/dist/index.js";
import { parseLegalDocMl } from "../../../packages/legaldocml/dist/index.js";
import { createValidators, describeErrors } from "../../../scripts/schema-validator.mjs";
import { checkQuote, loadLaws, unitText } from "../../../scripts/lib/statutes.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(here, "../../..");
const RELEASE = "0.4.0";
const DATE = "2026-12-12";
const STATUTE_DATE = "2026-12-02";
const ROUND = "pruefrunde-2026-12-12";
const ROUND_5 = "pruefrunde-2026-12-12-runde-5";
const BASE = join(root, "data/releases/0.3.0");
/** The four RIS files of release 0.3.0 (same SHA-256 as data/reviews/release-0.3.0/build.mjs). */
const RIS_SOURCES = [
  { law: "SGB II", sha256: "7a9ea928b0160c0293c641f884a8c2dc37b2c982ee7876fa2dcc12360d68375c", path: "eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml" },
  { law: "SGG", sha256: "da7f049a1611d94d570456b6041fd2f39d4c6f79efdaf22010f608e1a67b4870", path: "eli/bund/bgbl-1/1953/s1239/2026-10-22/1/deu/2026-11-09/regelungstext-1.xml" },
  { law: "SGB XII", sha256: "bde1cb3febee163bf184baffb63884ba2bb62f8792a14d38b095f73004ab60ec", path: "eli/bund/bgbl-1/2003/s3023/2026-07-24/1/deu/2026-07-31/regelungstext-1.xml" },
  { law: "GrusiGV", sha256: "58a1a3fb968edc6d93d80003514f974d193edea38edb1bc850dfa791ccfbf6a1", path: "eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu/2026-06-30/regelungstext-1.xml" },
];
const HIERARCHY = new Set(["broader_than", "part_of", "requires", "supersedes", "exception_to"]);

function stop(message) {
  console.error(message);
  process.exit(2);
}
const { values } = parseArgs({ options: { gii: { type: "string" }, "xml-dir": { type: "string", multiple: true }, out: { type: "string" } } });
if (!values.gii || !values["xml-dir"]) stop("Usage: node data/reviews/release-0.4.0/build.mjs --gii <folder of downloaded laws> --xml-dir <folder with the RIS files> [--out <dir>]");

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const byKey = (key) => (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);

// ---------------------------------------------------------------- inputs
const baseManifest = read(join(BASE, "manifest.json"));
for (const [name, digest] of Object.entries(baseManifest.files)) {
  if (`sha256:${sha256(readFileSync(join(BASE, name)))}` !== digest) stop(`Release 0.3.0 differs from its manifest: ${name}`);
}
const base = (name) => read(join(BASE, name));
const concepts = base("concepts.json");
const conceptById = new Map(concepts.map((c) => [`concept:${c.id}`, c]));
const baseRelations = base("relations.json");
const baseReview = base("review.json");
const studio = read(join(here, "studio-vote.json"));
const round = read(join(here, "round-4.json"));
const round5 = read(join(here, "round-5.json"));
const newRelations = read(join(here, "new-relations.json"));
const laws = loadLaws(resolve(values.gii), { provisionStarts: false });

// ---------------------------------------------------------------- norms
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
const LAW_PREFIX = { SGG: "sgg", BGB: "bgb", EStG: "estg", AsylbLG: "asylblg", AsylG: "asylg", AufenthG: "aufenthg", VwZG: "vwzg", GrusiGV: "grusigv", "Alg II-V": "grusigv" };
const prefixOf = (law) => {
  const sgb = /^SGB ([IVX]+)$/.exec(law ?? "");
  return sgb ? `sgb${ROMAN.indexOf(sgb[1])}` : LAW_PREFIX[law];
};
const newNormKey = (a) => `${prefixOf(a.law)}_${a.paragraph}${a.absatz ? `_${a.absatz}` : ""}${a.satz ? `s${a.satz}` : ""}${a.nummer ? `n${a.nummer}` : ""}`.toLowerCase();
const addressKey = (a) => [a.law === "Alg II-V" ? "GrusiGV" : a.law, a.paragraph, a.absatz ?? "", a.satz ?? "", a.nummer ?? ""].join("|");
const lawUrl = (slug, paragraph) => `https://www.gesetze-im-internet.de/${slug}/__${paragraph}.html`;

const norms = new Map(base("norms.json").map((n) => [n.key, n]));
const normByAddress = new Map();
for (const n of norms.values()) {
  const addresses = parseNormTitle(n.fundstelle);
  if (addresses.length === 1 && !normByAddress.has(addressKey(addresses[0]))) normByAddress.set(addressKey(addresses[0]), n.key);
}
const addedNorms = [];
function normForCitation(citation) {
  const addresses = parseNormTitle(citation);
  if (addresses.length !== 1) throw new Error(`A norm must name exactly one provision: ${citation}`);
  const known = normByAddress.get(addressKey(addresses[0]));
  if (known) return known;
  // Older keys do not always follow the pattern (sgb10_37 = § 37 Abs. 2 SGB X): the whole paragraph then gets "_ges".
  let key = newNormKey(addresses[0]);
  if (norms.has(key)) key = `${key}_ges`;
  if (norms.has(key)) throw new Error(`Norm key ${key} exists for another address than ${citation}`);
  const unit = unitText(laws, addresses[0]);
  if (!unit) throw new Error(`Norm ${citation} not found in the statute texts`);
  norms.set(key, {
    key, fundstelle: citation, ...(unit.title ? { title: unit.title } : {}), url: lawUrl(unit.slug, addresses[0].paragraph),
    quellenstand: STATUTE_DATE, quote: unit.text, eli: "unresolved",
  });
  normByAddress.set(addressKey(addresses[0]), key);
  addedNorms.push(key);
  return key;
}

// ---------------------------------------------------------------- evidence
/** A statute fragment as release evidence, if it occurs at the cited provision; else null. */
function citation(fundstelle, fragment) {
  const cited = String(fundstelle ?? "").replace(/\s*\(.*\)\s*$/, "").trim();
  const quote = String(fragment ?? "").trim();
  if (!cited || quote.split(/\s+/).length < 3) return null;
  const result = checkQuote(laws, cited, quote);
  if (!result.ok) return null;
  const matched = [...new Set(result.matchedAddresses.map(formatAddress))];
  const exact = result.addresses.every((a, i) => formatAddress(a) === formatAddress(result.matchedAddresses[i]));
  const known = matched.length === 1 ? normByAddress.get(addressKey(result.matchedAddresses[0])) : undefined;
  return {
    kind: "authored", ...(known ? { normKey: known } : {}), fundstelle: exact ? cited : matched.join("; "),
    url: lawUrl(result.unit.slug, result.addresses[0].paragraph), quellenstand: STATUTE_DATE, note: `„${quote}“`,
  };
}
/** Where a fragment stands in the evidence of 0.3.0 or in a norm quote: the provision to check it against. */
const corpus = [
  ...baseRelations.flatMap((r) => r.evidence.filter((e) => e.kind === "authored" && e.note).map((e) => ({ fundstelle: e.fundstelle, text: e.note }))),
  ...[...norms.values()].filter((n) => n.quote).map((n) => ({ fundstelle: n.fundstelle, text: n.quote })),
];
function locate(fragment) {
  for (const { fundstelle, text } of corpus) {
    if (missingFragments(fragment, text).length > 0) continue;
    const evidence = citation(fundstelle, fragment);
    if (evidence) return evidence;
  }
  return null;
}
const sameCitation = (a, b) => a.fundstelle === b.fundstelle && a.kind === b.kind && (a.note ?? "") === (b.note ?? "");
function mergeEvidence(...lists) {
  const out = [];
  for (const e of lists.flat()) if (e && !out.some((x) => sameCitation(x, e))) out.push(e);
  return out;
}

// ---------------------------------------------------------------- step 1: the studio vote
const assessments = new Map(base("model-assessments.json").map((a) => [a.relationId, { ...a }]));
const baseIds = new Set(baseRelations.map((r) => r.id));
const COUNTS = { approve: "agree", alternative: "counterProposal", change_norm: "counterProposal", restrict_scope: "counterProposal", remove_redundant: "reject", abstain: null };
const studioTally = { counted: 0, newEntries: 0 };
for (const vote of studio.votes) {
  if (!baseIds.has(vote.relationId)) stop(`Studio vote on a relation outside 0.3.0: ${vote.relationId}`);
  if (!Object.hasOwn(COUNTS, vote.action)) stop(`Unknown studio action: ${vote.action}`);
  let a = assessments.get(vote.relationId);
  if (!a) {
    a = { relationId: vote.relationId, asked: 0, answered: 0, agree: 0, carried: 0, reject: 0, counterProposal: 0 };
    assessments.set(vote.relationId, a);
    studioTally.newEntries += 1;
  }
  a.asked += 1;
  const field = COUNTS[vote.action];
  if (field) {
    a.answered += 1;
    a[field] += 1;
  }
  studioTally.counted += 1;
}
const studioByRelation = new Map(studio.votes.map((v) => [v.relationId, v]));

// ---------------------------------------------------------------- steps 2 and 3: proposals of rounds 4 and 5
const statements = new Map(baseRelations.map((r) => [r.id, structuredClone(r)]));
const newAssessment = (relationId, proposedBy, roundName) => ({
  relationId, profile: "Modellvorschlag und blinde Gegenprobe anhand des Gesetzestextes", round: roundName,
  asked: proposedBy.length + 1, answered: proposedBy.length + 1, agree: proposedBy.length + 1, carried: 0, reject: 0, counterProposal: 0,
  agreement: "agreed", proposedBy: proposedBy.join(", "),
});

const overlaps = (app, validity) => {
  if (!validity || app.mode === "atemporal" || app.mode === "unspecified") return true;
  const from = app.from ?? "0000-00-00";
  const until = app.mode === "bounded" ? app.until : "9999-99-99";
  return from <= (validity.until ?? "9999-99-99") && (validity.from ?? "0000-00-00") <= until;
};
function closesCycle(s, p, o) {
  if (!HIERARCHY.has(p)) return false;
  const next = new Map();
  for (const r of statements.values()) if (HIERARCHY.has(r.p)) next.set(r.s, [...(next.get(r.s) ?? []), r.o]);
  const seen = new Set();
  const stack = [o];
  while (stack.length) {
    const node = stack.pop();
    if (node === s) return true;
    if (seen.has(node)) continue;
    seen.add(node);
    stack.push(...(next.get(node) ?? []));
  }
  return false;
}

const describeTriple = (p) => ({ s: p.s, p: p.p, o: p.o, ...(p.citation ? { citation: p.citation } : {}), applicability: p.applicability });

function applyRound(roundData, roundName) {
  const checks = new Map();
  for (const check of roundData.checks) {
    if (checks.has(check.key)) stop(`Duplicate check: ${check.key}`);
    checks.set(check.key, check);
  }
  const unusedChecks = new Set(checks.keys());
  const notes = [];
  const touched = new Set();
  const outcome = { adopted: 0, kept: 0, absorbed: 0 };

  function gate(key, needsEvidence) {
    unusedChecks.delete(key);
    const check = checks.get(key);
    if (!check) return { ok: false, reason: "keine Gegenprobe", check: null };
    const secondCheck = { choice: check.choice, fundstelle: check.fundstelle || null, note: check.note, reviewer: check.reviewer };
    if (check.choice !== "vorschlag") return { ok: false, reason: check.choice === "bisher" ? "Gegenprobe für die bisherige Fassung" : "Gegenprobe offen", secondCheck };
    const evidence = check.fragment ? citation(check.fundstelle, check.fragment) ?? locate(check.fragment) : null;
    if (needsEvidence && !evidence) return { ok: false, reason: "Fundstelle der Gegenprobe nicht im Gesetzestext gefunden", secondCheck };
    return { ok: true, evidence, secondCheck };
  }

  /** Puts a changed or new statement; an existing one with the same triple absorbs it. */
  function place(rel, proposedBy) {
    const existing = statements.get(rel.id);
    if (existing) {
      existing.evidence = mergeEvidence(existing.evidence, rel.evidence);
      outcome.absorbed += 1;
      return "absorbed";
    }
    statements.set(rel.id, rel);
    assessments.set(rel.id, newAssessment(rel.id, proposedBy, roundName));
    return "placed";
  }

  for (const proposal of [...roundData.proposals].sort(byKey((p) => p.key))) {
    const old = proposal.base ? statements.get(proposal.base) : null;
    if (proposal.base && !old) stop(`Proposal on a missing relation: ${proposal.base}`);
    if (proposal.base) touched.add(proposal.base);
    const entry = { key: proposal.key, previousId: proposal.base ?? null, kind: proposal.kind, proposedBy: proposal.proposedBy, note: proposal.note ?? null };
    const keep = (reason, secondCheck) => {
      notes.push({ ...entry, relationId: proposal.base ?? null, adopted: false, reason, ...(secondCheck ? { secondCheck } : {}), ...(proposal.proposal ? { proposal: describeTriple(proposal.proposal) } : {}) });
      outcome.kept += 1;
    };

    if (proposal.kind === "remove") {
      const g = gate(proposal.key, false);
      if (!g.ok) { keep(g.reason, g.secondCheck); continue; }
      statements.delete(old.id);
      notes.push({ ...entry, relationId: null, removed: old.id, adopted: true, reason: proposal.reason, secondCheck: g.secondCheck });
      outcome.adopted += 1;
      continue;
    }
    if (proposal.kind === "applicability") {
      const g = gate(proposal.key, false);
      const app = proposal.proposal.applicability;
      if (!g.ok) { keep(g.reason, g.secondCheck); continue; }
      if (!overlaps(app, conceptById.get(old.s)?.validity) || !overlaps(app, conceptById.get(old.o)?.validity)) { keep("Zeitraum passt nicht zur Geltung der Begriffe", g.secondCheck); continue; }
      old.applicability = app;
      notes.push({ ...entry, relationId: old.id, adopted: true, secondCheck: g.secondCheck, proposal: describeTriple(proposal.proposal) });
      outcome.adopted += 1;
      continue;
    }

    // change, norm, add: they state something new and need a statute fragment.
    const g = gate(proposal.key, true);
    if (!g.ok) { keep(g.reason, g.secondCheck); continue; }
    const p = proposal.proposal;
    let o = p.o;
    if (p.p === "governed_by") o = `norm:${normForCitation(p.citation)}`;
    const s = p.s;
    for (const end of [s, o]) if (end.startsWith("concept:") && !conceptById.has(end)) stop(`Unknown concept ${end} in ${proposal.key}`);
    if (!overlaps(p.applicability, conceptById.get(s)?.validity) || !overlaps(p.applicability, conceptById.get(o)?.validity)) { keep("Zeitraum passt nicht zur Geltung der Begriffe", g.secondCheck); continue; }
    if (old) statements.delete(old.id);
    if (closesCycle(s, p.p, o)) {
      if (old) statements.set(old.id, old);
      keep("würde einen Zyklus schließen", g.secondCheck);
      continue;
    }
    const ownCitation = proposal.citation ?? p.citation;
    const own = proposal.fragment ? ((ownCitation ? citation(ownCitation, proposal.fragment) : null) ?? locate(proposal.fragment)) : null;
    if (proposal.fragment && !own) {
      if (old) statements.set(old.id, old);
      keep("Fragment des Vorschlags nicht im Gesetzestext gefunden", g.secondCheck);
      continue;
    }
    const id = releaseRelationId(s, p.p, o);
    const kept = old ? old.evidence.filter((e) => e.kind !== "concept_norm" && (p.p !== "governed_by" || e.kind !== "authored" || !old.o.startsWith("norm:"))) : [];
    const rel = {
      id, ...(old ? { legacyId: old.legacyId ?? old.id } : {}), s, p: p.p, o, origin: "authored", applicability: p.applicability,
      evidence: mergeEvidence(g.evidence, own, p.p === "governed_by" ? [] : kept), evidenceStatus: "ausstehend",
    };
    const placed = place(rel, proposal.proposedBy);
    notes.push({ ...entry, relationId: id, ...(old ? { removed: old.id } : {}), adopted: true, ...(placed === "absorbed" ? { absorbedBy: id } : {}), secondCheck: g.secondCheck, proposal: describeTriple(p) });
    outcome.adopted += 1;
  }
  if (unusedChecks.size > 0) stop(`Checks without a proposal in ${roundName}: ${[...unusedChecks].join(", ")}`);
  return { notes, touched, outcome };
}

const r4 = applyRound(round, ROUND);
for (const n of newRelations.proposals) if (n.decision === "abgelehnt") r4.notes.push({ key: n.key, previousId: null, relationId: null, kind: "add", proposedBy: ["graph-studio"], adopted: false, reason: "in der Vorprüfung abgelehnt", note: n.note, proposal: { s: n.s, p: n.p, o: n.o } });
const r5 = applyRound(round5, ROUND_5);
const notes = [...r4.notes, ...r5.notes];

// related_to is symmetric: drop it when a sharper statement between the same concepts remains.
const pair = (a, b) => [a, b].sort().join("|");
const sharper = new Set([...statements.values()].filter((r) => r.p !== "related_to" && r.p !== "governed_by").map((r) => pair(r.s, r.o)));
let redundant = 0;
for (const r of [...statements.values()].filter((x) => x.p === "related_to").sort(byKey((x) => x.id))) {
  if (!sharper.has(pair(r.s, r.o))) continue;
  statements.delete(r.id);
  notes.push({ key: r.id, previousId: r.id, relationId: null, removed: r.id, kind: "redundant", adopted: true, reason: "Zwischen denselben Begriffen besteht eine schärfere Verbindung." });
  redundant += 1;
}

// ---------------------------------------------------------------- assemble
const relations = [...statements.values()].map((r) => ({
  id: r.id, ...(r.legacyId ? { legacyId: r.legacyId } : {}), s: r.s, p: r.p, o: r.o, origin: r.origin ?? "imported",
  applicability: r.applicability, evidence: r.evidence, evidenceStatus: "ausstehend", ...(r.curation ? { curation: r.curation } : {}),
})).sort(byKey((r) => r.id));
const relationIds = new Set(relations.map((r) => r.id));
for (const r of relations) {
  if (releaseRelationId(r.s, r.p, r.o) !== r.id) throw new Error(`Relation id does not match its triple: ${r.id}`);
  for (const end of [r.s, r.o]) if (!(conceptById.has(end) || (end.startsWith("norm:") && norms.has(end.slice(5))))) throw new Error(`Unknown end ${end}`);
}
/** Cycles among the hierarchical predicates, each as the ids of its relations. */
function cycles(list) {
  const next = new Map();
  for (const r of list) if (HIERARCHY.has(r.p)) next.set(r.s, [...(next.get(r.s) ?? []), r]);
  const state = new Map();
  const path = [];
  const found = [];
  const visit = (node) => {
    state.set(node, 1);
    for (const r of next.get(node) ?? []) {
      path.push(r);
      if (state.get(r.o) === 1) found.push(path.slice(path.findIndex((x) => x.s === r.o)).map((x) => x.id));
      else if (!state.has(r.o)) visit(r.o);
      path.pop();
    }
    state.set(node, 2);
  };
  for (const node of [...next.keys()].sort()) if (!state.has(node)) visit(node);
  return found;
}
// 0.3.0 holds one mixed cycle (Verwaltungsakt broader_than Widerspruchsbescheid requires Widerspruch requires
// Verwaltungsakt); release 0.4.0 may keep it but must not add one.
const baseCycles = new Set(cycles(baseRelations).map((c) => [...c].sort().join(",")));
for (const c of cycles(relations)) if (!baseCycles.has([...c].sort().join(","))) throw new Error(`New cycle: ${c.join(" → ")}`);
const modelAssessments = [...assessments.values()].filter((a) => relationIds.has(a.relationId)).map((a) => {
  if (a.agree + a.carried + a.reject + a.counterProposal !== a.answered || a.answered > a.asked) throw new Error(`Counts do not add up: ${a.relationId}`);
  if (a.answered === 0) return a;
  const { agreement, ...rest } = a;
  return { ...rest, agreement: a.reject + a.counterProposal > 0 ? "disputed" : "agreed" };
}).sort(byKey((a) => a.relationId));
const normList = [...norms.values()].sort(byKey((n) => n.key));
const expertStatus = relations.map((r) => {
  const tally = tallyRelation({ id: r.id, s: r.s, p: r.p, o: r.o, applicability: r.applicability,
    evidence: r.evidence.map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })) }, [], {}, DRAFT_VOTING_POLICY);
  return { relationId: r.id, relationDigest: tally.relationDigest, status: tally.status };
});
const before = new Map(base("expert-status.json").map((s) => [s.relationId, s.relationDigest]));
const diff = {
  from: "0.3.0",
  to: RELEASE,
  added: expertStatus.filter((s) => !before.has(s.relationId)).map((s) => s.relationId),
  removed: [...before.keys()].filter((id) => !relationIds.has(id)).sort(),
  changed: expertStatus.filter((s) => before.has(s.relationId) && before.get(s.relationId) !== s.relationDigest).map((s) => s.relationId),
};

// ELI markers: the RIS files of release 0.3.0, now for the norms of 0.4.0.
const byDigest = new Map();
for (const xmlDir of values["xml-dir"].map((dir) => resolve(dir))) {
  for (const name of readdirSync(xmlDir).filter((file) => file.toLowerCase().endsWith(".xml")).sort()) {
    const bytes = readFileSync(join(xmlDir, name));
    byDigest.set(sha256(bytes), bytes);
  }
}
const documents = RIS_SOURCES.map((source) => {
  const bytes = byDigest.get(source.sha256);
  if (!bytes) stop(`Missing the RIS file for ${source.law} (SHA-256 ${source.sha256.slice(0, 12)}…, ${source.path}).`);
  return { document: parseLegalDocMl(bytes.toString("utf8")), sha256: source.sha256 };
});
const markers = buildEliMarkers(RELEASE, normList.map(({ key, fundstelle, quote }) => ({ key, fundstelle, ...(quote ? { quote } : {}) })), documents);
const validateMarkers = createValidators(join(root, "schemas"))("eli-markers");
if (!validateMarkers(markers)) stop(`The markers do not match their schema: ${describeErrors(validateMarkers.errors).join("; ")}`);
if (markers.summary.quoteNotFound > 0) stop(`${markers.summary.quoteNotFound} quotes are not in their matched element: a person should look first.`);

// Statements of earlier rounds stay for the relations they describe; rounds 4 and 5 replace them where they looked again.
const toStatements = (roundNotes, roundName, skipIds = new Set()) => roundNotes
  .filter((n) => n.relationId && relationIds.has(n.relationId) && !n.absorbedBy && !skipIds.has(n.relationId))
  .map((n) => ({
    relationId: n.relationId, previousId: n.previousId, verdict: n.adopted ? (n.kind === "add" ? "neu" : n.kind === "applicability" ? "eingrenzen" : n.kind === "norm" ? "andere_norm" : "anderer_typ") : n.secondCheck?.choice === "bisher" ? "bestaetigt" : "offen",
    note: n.note, adopted: n.adopted, round: roundName, ...(n.secondCheck ? { secondCheck: n.secondCheck } : {}), ...(n.proposal ? { proposal: n.proposal } : {}),
  }));
const roundFourIds = new Set(r4.notes.map((n) => n.relationId).filter(Boolean));
const roundFiveIds = new Set(r5.notes.map((n) => n.relationId).filter(Boolean));
const earlier = baseReview.statements.filter((s) => s.relationId && relationIds.has(s.relationId) && !r4.touched.has(s.relationId) && !roundFourIds.has(s.relationId) && !r5.touched.has(s.relationId) && !roundFiveIds.has(s.relationId));
const roundFourStatements = toStatements(r4.notes, ROUND, new Set([...r5.touched, ...roundFiveIds]));
const roundFiveStatements = toStatements(r5.notes, ROUND_5);
const review = {
  round: ROUND_5,
  date: DATE,
  method: "README.md im Ordner data/reviews/release-0.4.0 des Repositorys",
  note: "Modellprüfung, keine Fachprüfung. Jede Aussage bleibt fachlich offen.",
  statements: [...earlier, ...roundFourStatements, ...roundFiveStatements].sort(byKey((s) => `${s.relationId}|${s.round ?? ""}`)),
  concepts: baseReview.concepts,
  rejectedQuotes: baseReview.rejectedQuotes,
  roundThree: baseReview.roundThree,
  roundFour: {
    studioVote: { voter: studio.voter, source: studio.source, tally: studio.tally, counted: studioTally.counted, newAssessments: studioTally.newEntries },
    outcome: { ...r4.outcome, redundantRelatedTo: redundant, newNorms: addedNorms.length },
    entries: r4.notes.sort(byKey((n) => n.key)),
  },
  roundFive: {
    round: ROUND_5,
    outcome: r5.outcome,
    entries: r5.notes.sort(byKey((n) => n.key)),
  },
};

// ---------------------------------------------------------------- texts
const count = (list, p) => list.filter((r) => r.p === p).length;
const adoptedOf = (kind) => notes.filter((n) => n.adopted && n.kind === kind).length;
const s = markers.summary;
const changelog = `# Release ${RELEASE}

Datenstand ${DATE} · Grundlage: Release 0.3.0, Stimme des graph-studio, vierte und fünfte Prüfrunde mit blinder Gegenprobe

- **Weniger „hängt zusammen mit“:** ${count(baseRelations, "related_to")} → ${count(relations, "related_to")}. ${adoptedOf("change")} Verbindungen haben einen schärferen Typ oder eine andere Richtung, ${adoptedOf("remove") + redundant} Verbindungen sind entfallen (davon ${redundant}, weil zwischen denselben Begriffen eine schärfere Verbindung besteht, und ${adoptedOf("remove")} widersprüchliches \`close_match\` neben \`exact_match\`).
- **Neue Verbindungen:** ${r4.outcome.adopted && r4.notes.filter((n) => n.adopted && n.kind === "add").length} von ${newRelations.proposals.length} Vorschlägen des graph-studio (Runde 4) sowie ${r5.notes.filter((n) => n.adopted && n.kind === "add").length} Ergänzungen für isolierte Begriffe und Lücken (Runde 5) sind übernommen. ${addedNorms.length} Normen sind neu, jede mit Wortlaut aus gesetze-im-internet.de vom 2. Dezember 2026.
- **Genauere Normen und Zeiträume:** ${adoptedOf("norm")} Normzuordnungen, ${adoptedOf("applicability")} Zeitraum.
- **Eine Modellstimme mehr:** Das graph-studio hat alle ${studioTally.counted} Verbindungen von 0.3.0 bewertet. Die Stimme zählt wie jede andere Modellstimme (${Object.entries(studio.tally).sort().map(([k, v]) => `${k} ${v}`).join(", ")}). Sie ist nicht blind: 642 von 666 Stimmen folgen der Prüfrunde von 0.2.0.
- **Regel:** Eine Änderung ist nur übernommen, wenn eine blinde Gegenprobe sie gewählt hat, ohne zu wissen, welche Fassung der Vorschlag war, und ein Fragment des Gesetzestextes an der genannten Stelle steht.
- **Umfang:** ${concepts.length} Begriffe, ${normList.length} Normen, ${relations.length} Verbindungen. Änderungen gegenüber 0.3.0: ${diff.added.length} neu, ${diff.removed.length} entfallen, ${diff.changed.length} geändert (\`diff-from-0.3.0.json\`).
- **ELI-Marker** für ${s.exactParagraph + s.exactAbsatz + s.coarserMatch} von ${s.norms} Normen aus denselben RIS-Dateien wie 0.3.0.
- **Fachleute haben noch keine Verbindung geprüft.** Der Fachstatus aller Verbindungen ist „offen“.
`;
const rights = `${readFileSync(join(BASE, "RIGHTS.md"), "utf8").trimEnd()}
- \`studio-vote.json\` im Prüfordner übernimmt aus dem graph-studio nur Kennungen, Aktionen, Verbindungen, Normangaben und Zeiträume, keine Begründungstexte. Hinweise der vierten und fünften Prüfrunde sind eigene Formulierungen des Projekts, erstellt mit Sprachmodellen.
`;

const files = {
  "concepts.json": readFileSync(join(BASE, "concepts.json"), "utf8"),
  "norms.json": json(normList),
  "relations.json": json(relations),
  "model-assessments.json": json(modelAssessments),
  "experts.json": json([]),
  "expert-votes.json": json([]),
  "expert-status.json": json(expertStatus),
  "eli-markers.json": json(markers),
  "diff-from-0.3.0.json": json(diff),
  "sources.json": readFileSync(join(BASE, "sources.json"), "utf8"),
  "review.json": json(review),
  "CHANGELOG.md": changelog,
  "RIGHTS.md": rights,
};
const manifest = {
  format: baseManifest.format,
  release: RELEASE,
  domain: baseManifest.domain,
  knownAt: DATE,
  license: baseManifest.license,
  counts: { concepts: concepts.length, norms: normList.length, relations: relations.length, expertVotes: 0 },
  files: Object.fromEntries(Object.keys(files).sort().map((name) => [name, `sha256:${sha256(files[name])}`])),
  derived: baseManifest.derived,
  changes: "CHANGELOG.md",
  diff: "diff-from-0.3.0.json",
};
const outDir = resolve(values.out ?? join(root, "data/releases", RELEASE));
if (existsSync(outDir)) {
  const m = existsSync(join(outDir, "manifest.json")) ? read(join(outDir, "manifest.json")) : null;
  if (m?.release !== RELEASE || !readdirSync(outDir).every((name) => name === "manifest.json" || Object.hasOwn(m.files, name))) stop(`Refusing to replace ${outDir}: it is not an earlier build of ${RELEASE}.`);
  rmSync(outDir, { recursive: true });
}
mkdirSync(outDir, { recursive: true });
for (const [name, text] of Object.entries(files)) writeFileSync(join(outDir, name), text);
writeFileSync(join(outDir, "manifest.json"), json(manifest));
const predicates = Object.entries(relations.reduce((o, r) => ({ ...o, [r.p]: (o[r.p] ?? 0) + 1 }), {})).sort().map(([k, v]) => `${k} ${v}`).join(", ");
console.log(`Release ${RELEASE}: ${relations.length} relations (${predicates}); R4 adopted ${r4.outcome.adopted}, kept ${r4.outcome.kept}, absorbed ${r4.outcome.absorbed}; R5 adopted ${r5.outcome.adopted}, kept ${r5.outcome.kept}, absorbed ${r5.outcome.absorbed}; redundant related_to ${redundant}, new norms ${addedNorms.length}; diff +${diff.added.length} -${diff.removed.length} ~${diff.changed.length} → ${outDir}`);
