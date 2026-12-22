#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Builds release 0.2.0 from release 0.1.0, the Brennholz review, the concept validity of the source repository and the
// decisions of the review round in this folder, and documents every norm and statement with the statute text of
// gesetze-im-internet.de. Deterministic: the same inputs give the same bytes.
//
//   node data/reviews/release-0.2.0/build.mjs --gii ~/Jobcenter-research/gii/2026-12-02 [--out data/releases/0.2.0]
//
// Rules (see README.md in this folder):
// - A quote counts only if it occurs at the cited provision (checkQuote). Checked citations become evidence of kind
//   "authored" with the quote as note. Their status stays "ausstehend": no expert has reviewed them.
// - A change (other type, other direction, other norm, period, removal) is adopted only when the reviewer gave at
//   least one checked citation for it and an independent second check chose the proposal without knowing which
//   option was proposed. Otherwise the statement stays as it was.
// - A related_to statement is dropped as redundant only when a sharper statement between the same two concepts
//   remains in the release (related_to is symmetric).
// - Expert status is derived from the release's own (empty) votes: every statement is "offen".

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DRAFT_VOTING_POLICY, formatAddress, parseNormTitle, releaseRelationId, tallyRelation } from "../../../packages/core/dist/index.js";
import { checkQuote, loadLaws, unitText } from "../../../scripts/lib/statutes.mjs";
import { reviewGraph } from "../brennholz/graph.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(here, "../../..");
const { values } = parseArgs({ options: { gii: { type: "string" }, out: { type: "string" } } });
if (!values.gii) {
  console.error("Usage: node data/reviews/release-0.2.0/build.mjs --gii <folder of downloaded laws> [--out <dir>]");
  process.exit(2);
}
const RELEASE = "0.2.0";
const DATE = "2026-12-02";
const ROUND = "pruefrunde-2026-12-02";
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const byKey = (key) => (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);

const laws = loadLaws(resolve(values.gii), { provisionStarts: false });
const base = reviewGraph();
const previous = (name) => read(join(root, "data/releases/0.1.0", name));
const validity = read(join(here, "concept-validity.json")).validity;
const relationDecisions = new Map(read(join(here, "relations.json")).map((d) => [d.id, d]));
const conceptDecisions = new Map(read(join(here, "concepts.json")).map((d) => [d.id, d]));
const roundThree = read(join(here, "round-3.json"));
const roundThreeChecks = new Map();
for (const batch of roundThree.batches) {
  for (const { key, choice, fundstellen, note } of batch.checks) {
    if (roundThreeChecks.has(key)) throw new Error(`Duplicate round 3 check: ${key}`);
    roundThreeChecks.set(key, { choice, fundstellen, note, reviewer: batch.reviewer });
  }
}
const unappliedChecks = new Set(roundThreeChecks.keys());
function roundThreeCheck(key) {
  unappliedChecks.delete(key);
  return roundThreeChecks.get(key);
}

// ---------------------------------------------------------------- norms
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
const LAW_PREFIX = { SGG: "sgg", BGB: "bgb", EStG: "estg", AsylbLG: "asylblg", AsylG: "asylg", AufenthG: "aufenthg", VwZG: "vwzg", GrusiGV: "grusigv", "Alg II-V": "grusigv" };
const prefixOf = (law) => {
  const sgb = /^SGB ([IVX]+)$/.exec(law ?? "");
  return sgb ? `sgb${ROMAN.indexOf(sgb[1])}` : LAW_PREFIX[law];
};
/** Key for a new norm: sgb2_22_1s1 = § 22 Abs. 1 Satz 1 SGB II. Existing keys stay as they are. */
function newNormKey(address) {
  const prefix = prefixOf(address.law);
  if (!prefix) throw new Error(`No key prefix for ${address.law}`);
  return `${prefix}_${address.paragraph}${address.absatz ? `_${address.absatz}` : ""}${address.satz ? `s${address.satz}` : ""}${address.nummer ? `n${address.nummer}` : ""}`.toLowerCase();
}
const lawUrl = (slug, paragraph) => `https://www.gesetze-im-internet.de/${slug}/__${paragraph}.html`;

/** Same provision, written differently: "SGB II|22|1|1". */
const addressKey = (a) => [a.law === "Alg II-V" ? "GrusiGV" : a.law, a.paragraph, a.absatz ?? "", a.satz ?? "", a.nummer ?? ""].join("|");

// Duplicate keys in 0.1.0 (e.g. sgg183 and sgg_183 both for § 183 SGG): keep the key of the form law_number.
const normAlias = new Map();
{
  const byFundstelle = new Map();
  for (const n of base.norms) byFundstelle.set(n.fundstelle, [...(byFundstelle.get(n.fundstelle) ?? []), n.key]);
  for (const keys of byFundstelle.values()) {
    if (keys.length < 2) continue;
    const keep = keys.find((k) => /_/.test(k)) ?? keys[0];
    for (const k of keys) if (k !== keep) normAlias.set(k, keep);
  }
}
const canonicalEnd = (end) => (end.startsWith("norm:") && normAlias.has(end.slice(5)) ? `norm:${normAlias.get(end.slice(5))}` : end);

const norms = new Map();
const normByAddress = new Map();
function documentNorm(key, fundstelle) {
  const addresses = parseNormTitle(fundstelle);
  const units = addresses.map((a) => unitText(laws, a));
  const first = units.find(Boolean);
  if (!first || units.some((u) => u === null)) throw new Error(`Norm ${key} (${fundstelle}) not found in the statute texts`);
  const quote = units.map((u) => u.text).join(" […] ");
  const entry = {
    key,
    fundstelle,
    ...(first.title ? { title: first.title } : {}),
    url: lawUrl(first.slug, addresses[0].paragraph),
    quellenstand: DATE,
    quote,
    eli: "unresolved",
  };
  norms.set(key, entry);
  if (addresses.length === 1) normByAddress.set(addressKey(addresses[0]), key);
  return entry;
}
for (const n of base.norms) {
  if (normAlias.has(n.key)) continue;
  const fundstelle = n.fundstelle.replace(/\s*\(.*\)\s*$/, "");
  documentNorm(n.key, fundstelle);
}
function normForCitation(citation) {
  const addresses = parseNormTitle(citation);
  if (addresses.length !== 1) throw new Error(`A norm must name exactly one provision: ${citation}`);
  const known = normByAddress.get(addressKey(addresses[0]));
  if (known) return known;
  const key = newNormKey(addresses[0]);
  if (norms.has(key)) return key;
  documentNorm(key, citation);
  return key;
}

// ---------------------------------------------------------------- evidence
const counters = { quotes: 0, quotesRejected: 0 };
const rejectedQuotes = [];
/** Checked citations of a decision, as release evidence; unchecked ones are counted and dropped. */
function authored(items, context) {
  const out = [];
  for (const e of items ?? []) {
    const proposed = String(e.fundstelle).replace(/\s*\(.*\)\s*$/, "").trim();
    const result = checkQuote(laws, proposed, e.quote ?? "");
    if (!result.ok) {
      counters.quotesRejected += 1;
      rejectedQuotes.push({ context, fundstelle: proposed, reason: result.reason });
      continue;
    }
    counters.quotes += 1;
    const matched = [...new Set(result.matchedAddresses.map(formatAddress))];
    const exact = result.addresses.every((address, i) => formatAddress(address) === formatAddress(result.matchedAddresses[i]));
    const known = matched.length === 1 ? normByAddress.get(addressKey(result.matchedAddresses[0])) : undefined;
    out.push({
      kind: "authored",
      ...(known ? { normKey: known } : {}),
      fundstelle: exact ? proposed : matched.join("; "),
      url: lawUrl(result.unit.slug, result.addresses[0].paragraph),
      quellenstand: DATE,
      note: `„${e.quote.trim()}“`,
    });
  }
  return out;
}
const sameCitation = (a, b) => a.fundstelle === b.fundstelle && a.kind === b.kind && (a.note ?? "") === (b.note ?? "");
function mergeEvidence(...lists) {
  const out = [];
  for (const e of lists.flat()) if (!out.some((x) => sameCitation(x, e))) out.push(e);
  return out;
}

// ---------------------------------------------------------------- statements
const ADOPTING = new Set(["anderer_typ", "umkehren", "andere_norm", "eingrenzen", "entfernen"]);
const statements = new Map(); // id → relation
const notes = []; // review.json entries
const assessments = new Map(base.modelAssessments.map((a) => [a.relationId, a]));
const newAssessment = (relationId) => ({
  relationId, profile: "Modellvorschlag und Gegenprobe anhand des Gesetzestextes", round: ROUND,
  asked: 2, answered: 2, agree: 2, carried: 0, reject: 0, counterProposal: 0, agreement: "agreed",
});
const redundant = [];

function applicabilityOf(a) {
  if (!a) return null;
  if (a.mode === "bounded" && /^\d{4}-\d{2}-\d{2}$/.test(a.from ?? "") && /^\d{4}-\d{2}-\d{2}$/.test(a.until ?? "") && a.from <= a.until) return { mode: "bounded", from: a.from, until: a.until };
  if (a.mode === "open_ended" && /^\d{4}-\d{2}-\d{2}$/.test(a.from ?? "")) return { mode: "open_ended", from: a.from };
  if (a.mode === "atemporal" || a.mode === "unspecified") return { mode: a.mode };
  return null;
}
function put(rel) {
  const existing = statements.get(rel.id);
  if (existing) existing.evidence = mergeEvidence(existing.evidence, rel.evidence);
  else statements.set(rel.id, rel);
}

for (const r0 of base.relations) {
  const r = { ...r0, s: canonicalEnd(r0.s), o: canonicalEnd(r0.o) };
  r.id = releaseRelationId(r.s, r.p, r.o);
  if (r.id !== r0.id && assessments.has(r0.id) && !assessments.has(r.id)) assessments.set(r.id, { ...assessments.get(r0.id), relationId: r.id });
  const d = relationDecisions.get(r0.id);
  const oldEvidence = r.evidence.filter((e) => e.kind !== "concept_norm");
  const fallback = r.evidence.filter((e) => e.kind === "concept_norm");
  const note = (extra) => notes.push({ relationId: extra.relationId ?? r.id, previousId: r0.id, verdict: d?.verdict ?? "nicht_geprueft", note: d?.note ?? null, confidence: d?.confidence ?? null, ...extra });
  if (!d) {
    put(r);
    note({ adopted: false });
    continue;
  }
  const checked = authored(d.evidence, r0.id);
  const check = roundThreeCheck(r0.id) ?? d.check;
  const adopted = ADOPTING.has(d.verdict) && checked.length > 0 && check?.choice === "vorschlag";
  const second = check ? { secondCheck: { choice: check.choice, note: check.note ?? null } } : {};
  if (d.verdict === "redundant") {
    redundant.push({ r, checked, d });
    continue;
  }
  if (!ADOPTING.has(d.verdict) || !adopted) {
    // Confirmed, open, or a change that was not adopted: the statement stays. Citations given for a rejected change
    // are not attached to it.
    const evidence = ADOPTING.has(d.verdict) ? r.evidence : mergeEvidence(checked, oldEvidence, checked.length + oldEvidence.length ? [] : fallback);
    put({ ...r, evidence });
    note({ adopted: false, ...second, ...(ADOPTING.has(d.verdict) ? { proposal: describe(d) } : {}) });
    continue;
  }
  if (d.verdict === "eingrenzen") {
    const applicability = applicabilityOf(d.applicability);
    if (!applicability) {
      put(r);
      note({ adopted: false, ...second, proposal: describe(d), reason: "Zeitraum nicht lesbar" });
      continue;
    }
    put({ ...r, applicability, evidence: mergeEvidence(checked, oldEvidence) });
    note({ adopted: true, ...second, proposal: describe(d) });
    continue;
  }
  if (d.verdict === "entfernen") {
    note({ relationId: null, removed: r.id, adopted: true, ...second, evidence: checked });
    continue;
  }
  let s = r.s;
  let p = r.p;
  let o = r.o;
  if (d.verdict === "anderer_typ") {
    p = d.predicate;
    if (d.reverse) [s, o] = [o, s];
  } else if (d.verdict === "umkehren") [s, o] = [o, s];
  else if (d.verdict === "andere_norm") o = `norm:${normForCitation(d.normCitation)}`;
  const id = releaseRelationId(s, p, o);
  put({
    id, legacyId: r.legacyId ?? r0.id, s, p, o, origin: "authored",
    applicability: applicabilityOf(d.applicability) ?? r.applicability,
    evidence: checked, evidenceStatus: "ausstehend",
  });
  if (!assessments.has(id) || id !== r.id) assessments.set(id, newAssessment(id));
  note({ relationId: id, removed: r.id, adopted: true, ...second, proposal: describe(d) });
}
function describe(d) {
  return { verdict: d.verdict, ...(d.predicate ? { predicate: d.predicate } : {}), ...(d.reverse ? { reverse: true } : {}),
    ...(d.normCitation ? { normCitation: d.normCitation } : {}), ...(d.applicability ? { applicability: d.applicability } : {}) };
}
// related_to is symmetric: drop it only when a sharper statement between the same concepts remains.
const pair = (a, b) => [a, b].sort().join("|");
const sharperPairs = new Set([...statements.values()].filter((x) => x.p !== "related_to").map((x) => pair(x.s, x.o)));
for (const { r, checked, d } of redundant) {
  if (sharperPairs.has(pair(r.s, r.o))) {
    notes.push({ relationId: null, removed: r.id, previousId: r.id, verdict: "redundant", adopted: true, note: d.note, confidence: d.confidence });
  } else {
    put({ ...r, evidence: mergeEvidence(checked, r.evidence.filter((e) => e.kind !== "concept_norm")) });
    notes.push({ relationId: r.id, previousId: r.id, verdict: "redundant", adopted: false, reason: "keine schärfere Verbindung bleibt", note: d.note, confidence: d.confidence });
  }
}

// ---------------------------------------------------------------- concepts
const conceptNotes = [];
const concepts = base.concepts.map((c0) => {
  const d = conceptDecisions.get(c0.id);
  const known = validity[c0.id] ?? null;
  let c = { id: c0.id, label: c0.label, definition: c0.definition, validity: known ? { from: known.from, until: known.until } : c0.validity ?? null };
  if (!d) return c;
  const entry = { conceptId: c0.id, status: d.status, note: d.note ?? null, adopted: [] };
  const definitionCheck = roundThreeCheck(`${c0.id}|definition`) ?? d.check;
  const validityCheck = roundThreeCheck(`${c0.id}|validity`)?.choice ?? d.validityCheck;
  const validityEvidence = authored(d.validityEvidence, c0.id);
  const proposedValidity = { from: d.validityFrom ?? null, until: d.validityUntil ?? null };
  const differs = JSON.stringify(proposedValidity) !== JSON.stringify(c.validity ?? { from: null, until: null });
  if (differs && validityEvidence.length > 0 && validityCheck === "vorschlag"
    && [proposedValidity.from, proposedValidity.until].every((x) => x === null || /^\d{4}-\d{2}-\d{2}$/.test(x))
    && (proposedValidity.from === null || proposedValidity.until === null || proposedValidity.from <= proposedValidity.until)) {
    c = { ...c, validity: proposedValidity.from || proposedValidity.until ? proposedValidity : null };
    entry.adopted.push("validity");
    entry.validityEvidence = validityEvidence;
  }
  if (d.status === "aendern" && definitionCheck?.choice === "vorschlag") {
    const evidence = authored(d.definitionEvidence, c0.id);
    if (evidence.length > 0) {
      if (d.proposedLabel) { c = { ...c, label: d.proposedLabel }; entry.adopted.push("label"); }
      if (d.proposedDefinition) { c = { ...c, definition: d.proposedDefinition }; entry.adopted.push("definition"); }
      entry.definitionEvidence = evidence;
    }
  }
  for (const g of d.governedBy ?? []) {
    const check = roundThreeCheck(`${c0.id}|gov|${g.fundstelle}`) ?? { choice: g.check };
    if (check.choice !== "vorschlag") continue;
    const checked = authored([g], c0.id);
    if (checked.length === 0) continue;
    const key = normForCitation(g.fundstelle);
    const id = releaseRelationId(`concept:${c0.id}`, "governed_by", `norm:${key}`);
    if (statements.has(id)) { statements.get(id).evidence = mergeEvidence(statements.get(id).evidence, checked); continue; }
    put({ id, s: `concept:${c0.id}`, p: "governed_by", o: `norm:${key}`, origin: "authored", applicability: { mode: "unspecified" }, evidence: checked, evidenceStatus: "ausstehend" });
    assessments.set(id, newAssessment(id));
    entry.adopted.push(`governed_by ${g.fundstelle}`);
    notes.push({ relationId: id, previousId: null, verdict: "neu", adopted: true, note: d.note ?? null, secondCheck: check });
  }
  if (definitionCheck) entry.secondCheck = definitionCheck;
  conceptNotes.push(entry);
  return c;
}).sort(byKey((c) => c.id));
if (unappliedChecks.size > 0) throw new Error(`Round 3 checks with no proposal: ${[...unappliedChecks].join(", ")}`);

// ---------------------------------------------------------------- assemble
const usedNorms = new Set([...statements.values()].flatMap((r) => [r.s, r.o]).filter((e) => e.startsWith("norm:")).map((e) => e.slice(5)));
for (const r of statements.values()) for (const e of r.evidence) if (e.normKey) usedNorms.add(e.normKey);
const normList = [...norms.values()].sort(byKey((n) => n.key));
const relations = [...statements.values()].map((r) => ({
  id: r.id, ...(r.legacyId ? { legacyId: r.legacyId } : {}), s: r.s, p: r.p, o: r.o, origin: r.origin ?? "imported",
  applicability: r.applicability, evidence: r.evidence, evidenceStatus: "ausstehend", ...(r.curation ? { curation: r.curation } : {}),
})).sort(byKey((r) => r.id));
const relationIds = new Set(relations.map((r) => r.id));
const modelAssessments = [...assessments.values()].filter((a) => relationIds.has(a.relationId)).sort(byKey((a) => a.relationId));
const expertStatus = relations.map((r) => {
  const tally = tallyRelation({ id: r.id, s: r.s, p: r.p, o: r.o, applicability: r.applicability,
    evidence: r.evidence.map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })) }, [], {}, DRAFT_VOTING_POLICY);
  return { relationId: r.id, relationDigest: tally.relationDigest, status: tally.status };
});
const before = new Map(previous("expert-status.json").map((s) => [s.relationId, s.relationDigest]));
const diff = {
  from: "0.1.0",
  to: RELEASE,
  added: expertStatus.filter((s) => !before.has(s.relationId)).map((s) => s.relationId),
  removed: [...before.keys()].filter((id) => !relationIds.has(id)).sort(),
  changed: expertStatus.filter((s) => before.has(s.relationId) && before.get(s.relationId) !== s.relationDigest).map((s) => s.relationId),
};
const sources = {
  retrieved: DATE,
  site: "https://www.gesetze-im-internet.de/",
  robots: "robots.txt am 2. Dezember 2026 geprüft: alle Programme zugelassen.",
  rights: "Gesetze sind amtliche Werke ohne Urheberrechtsschutz (§ 5 Abs. 1 UrhG).",
  laws: [...new Map([...laws.values()].map(({ source }) => [source.slug, source])).values()].sort(byKey((s) => s.slug)),
};
const review = {
  round: ROUND,
  date: DATE,
  method: "README.md im Ordner data/reviews/release-0.2.0 des Repositorys",
  note: "Modellprüfung, keine Fachprüfung. Jede Aussage bleibt fachlich offen.",
  statements: notes.sort(byKey((n) => `${n.relationId ?? ""}|${n.removed ?? ""}|${n.previousId ?? ""}`)),
  concepts: conceptNotes.sort(byKey((n) => n.conceptId)),
  rejectedQuotes: rejectedQuotes.length,
  roundThree,
};

const count = (pred) => relations.filter(pred).length;
const predicates = Object.entries(relations.reduce((o, r) => ({ ...o, [r.p]: (o[r.p] ?? 0) + 1 }), {})).sort();
const adoptedChanges = notes.filter((n) => n.adopted).length;
const roundThreeTotal = roundThree.scope.relations + roundThree.scope.validity + roundThree.scope.definitions + roundThree.scope.normLinks;
const changelog = `# Release ${RELEASE}

Datenstand ${DATE} · Grundlage: Release 0.1.0, Prüfgraph Brennholz und die Prüfrunde vom 2. Dezember 2026

- ${concepts.length} Begriffe, ${normList.length} Normen, ${relations.length} Verbindungen (davon ${count((r) => r.p === "governed_by")} Zuordnungen „ist geregelt in“).
- **Gesetzestexte:** Jede Norm enthält Wortlaut und Link aus den amtlichen XML-Dateien von gesetze-im-internet.de sowie die Überschrift, soweit vorhanden. \`sources.json\` nennt Abrufstand und SHA-256 der Archive.
- **Belege mit Fundstelle und Zitat:** ${count((r) => r.evidence.some((e) => e.kind === "authored" && e.quellenstand === DATE && e.note?.startsWith("„")))} Verbindungen tragen ein maschinell wiedergefundenes Zitat (\`kind: authored\`, Zitat in \`note\`). Die Fundstelle nennt die Stelle, an der der Abgleich gelang. ${counters.quotesRejected} der abgeglichenen Zitatvorschläge wurden verworfen.
- **Prüfrunden:** Die Modellprüfung hat die Verbindungen und Begriffe des Prüfstands erfasst. Nach Gegenprobe und Zitatabgleich wurden Korrekturen und neue Normzuordnungen übernommen. In der dritten Runde liegen ${roundThreeChecks.size} von ${roundThreeTotal} vorbereiteten Modellentscheidungen vor. \`review.json\` dokumentiert die Ergebnisse und ${adoptedChanges} übernommene Einträge zu Verbindungen, einschließlich entfernter Dubletten.
- **Gültigkeit der Begriffe:** ${concepts.filter((c) => c.validity).length} Begriffe mit Zeitraum (in 0.1.0: keiner).
- Doppelte Normschlüssel zusammengeführt: ${[...normAlias].map(([a, b]) => `${a} → ${b}`).join(", ") || "keine"}.
- Verbindungsarten: ${predicates.map(([p, n]) => `${p} ${n}`).join(", ")}.
- Änderungen gegenüber 0.1.0: ${diff.added.length} neu, ${diff.removed.length} entfallen, ${diff.changed.length} geändert (\`diff-from-0.1.0.json\`).
- **Fachleute haben noch keine Verbindung geprüft.** Der Fachstatus aller Verbindungen ist „offen“, jeder Beleg „ausstehend“. Die Modellprüfung ersetzt keine Fachprüfung.
- ELI-Kennungen sind weiter nicht aufgelöst (\`eli: unresolved\`): automatische Abrufe beim Rechtsinformationsportal sind ausgeschlossen, bis die Nutzung geklärt ist.
`;
const rights = `${readFileSync(join(root, "data/releases/0.1.0/RIGHTS.md"), "utf8").trimEnd().replace(
  /^- Nicht enthalten:.*$/m,
  "- Einzelantworten aus der ursprünglichen Modellerhebung und deren vollständiges Prüfprotokoll sind nicht enthalten.",
)}
- Normtexte (\`quote\` in \`norms.json\`) und Zitate in Belegen stammen aus den amtlichen Fassungen von gesetze-im-internet.de, abgerufen am ${DATE}; amtliche Werke nach § 5 Abs. 1 UrhG.
- Urteile und Hinweise der Prüfrunde (\`review.json\`) sind eigene Formulierungen des Projekts, erstellt mit Sprachmodellen. Sie sind keine Rechtsberatung und keine Fachprüfung.
`;

const files = {
  "concepts.json": json(concepts),
  "norms.json": json(normList),
  "relations.json": json(relations),
  "model-assessments.json": json(modelAssessments),
  "experts.json": json([]),
  "expert-votes.json": json([]),
  "expert-status.json": json(expertStatus),
  "diff-from-0.1.0.json": json(diff),
  "sources.json": json(sources),
  "review.json": json(review),
  "CHANGELOG.md": changelog,
  "RIGHTS.md": rights,
};
const manifest = {
  format: "mapping-the-law-release-v1",
  release: RELEASE,
  domain: "sgb2-grundsicherung",
  knownAt: DATE,
  license: "CC-BY-4.0",
  counts: { concepts: concepts.length, norms: normList.length, relations: relations.length, expertVotes: 0 },
  files: Object.fromEntries(Object.keys(files).sort().map((name) => [name, `sha256:${sha256(files[name])}`])),
  derived: ["expert-status.json"],
  changes: "CHANGELOG.md",
  diff: "diff-from-0.1.0.json",
};
const outDir = resolve(values.out ?? join(root, "data/releases", RELEASE));
if (existsSync(outDir)) {
  const m = existsSync(join(outDir, "manifest.json")) ? read(join(outDir, "manifest.json")) : null;
  if (m?.release !== RELEASE) throw new Error(`Refusing to replace ${outDir}: it is not an earlier build of ${RELEASE}.`);
  rmSync(outDir, { recursive: true });
}
mkdirSync(outDir, { recursive: true });
for (const [name, text] of Object.entries(files)) writeFileSync(join(outDir, name), text);
writeFileSync(join(outDir, "manifest.json"), json(manifest));
if (!values.out) writeFileSync(join(here, "rejected-quotes.json"), json(rejectedQuotes));
console.log(`Release ${RELEASE}: ${concepts.length} concepts, ${normList.length} norms (${usedNorms.size} used), ${relations.length} relations; ${counters.quotes} quotes checked, ${counters.quotesRejected} rejected; diff +${diff.added.length} -${diff.removed.length} ~${diff.changed.length} → ${outDir}`);
