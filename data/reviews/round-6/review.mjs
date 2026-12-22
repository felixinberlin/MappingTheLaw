// SPDX-License-Identifier: Apache-2.0
// Local counterfactual only. Never write into a release or copy votes to a changed triple.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { formatAddress, lawUrl, parseNormTitle, releaseRelationId, releaseToPackage } from "@mappingthelaw/core";
import { checkQuote, loadLaws, unitText } from "../../../scripts/lib/statutes.mjs";
import ballot from "./votes.json" with { type: "json" };
import round from "./round-6.json" with { type: "json" };

const base = new URL("../../releases/0.4.0/", import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name + ".json", base), "utf8"));
const manifest = read("manifest");
const sources = read("sources");
const relations = read("relations");
const hierarchy = new Set(["broader_than", "part_of", "requires", "supersedes", "exception_to"]);

function checkBase() {
  assert.equal(round.release, manifest.release);
  assert.equal(ballot.release, manifest.release);
  assert.equal(ballot.relationsDigest, manifest.files["relations.json"]);
  assert.equal(round.quellenstand, sources.retrieved);
  assert.equal(ballot.quellenstand, sources.retrieved);
  for (const [file, hash] of Object.entries(manifest.files)) {
    assert.equal("sha256:" + createHash("sha256").update(readFileSync(new URL(file, base))).digest("hex"), hash, file);
  }
  assert.equal(read("expert-votes").length, 0);
}

function checkCycle(rows, {s, p, o}) {
  if (!hierarchy.has(p)) return;
  const reachable = new Set([o]);
  for (const node of reachable) {
    assert.notEqual(node, s, "Neuer Zyklus ab " + s);
    for (const r of rows) if (r.s === node && hierarchy.has(r.p)) reachable.add(r.o);
  }
}

export function evidence({citation, fragment}) {
  const [addr] = parseNormTitle(citation);
  const url = lawUrl(addr);
  assert.ok(url, citation);
  return { kind: "authored", fundstelle: citation, quellenstand: sources.retrieved,
    url, note: "„" + fragment + "“" };
}

export function checkSources(laws) {
  const refs = [...ballot.votes.filter(v => v.citation), ...round.proposals.flatMap(p => [p, ...p.supporting ?? []])];
  for (const ref of refs) {
    const {citation, fragment} = ref;
    assert.ok(fragment.split(/\s+/).length >= 4 && !/…|\.\.\./.test(fragment), fragment);
    const match = checkQuote(laws, citation, fragment);
    assert.ok(match.ok && match.addresses.length === 1 && match.unit.level === "satz" &&
      match.unit.text.includes(fragment), citation + " · " + fragment);
    const [address] = match.addresses;
    const source = laws.get(address.law).source;
    assert.ok(source.sha256 && sources.laws.some(l => l.slug === source.slug && l.sha256 === source.sha256), citation);
    assert.equal(evidence(ref).url, source.url + "__" + address.paragraph + ".html");
  }
  return refs.length;
}

// Count the ballot on the original IDs, before testing any substitutions.
export function assessBase() {
  checkBase();
  const candidates = new Map(relations.filter(r => r.p === "related_to").map(r => [r.id, r]));
  const labels = new Map(read("concepts").map(c => ["concept:" + c.id, c.label]));
  const assessments = new Map(read("model-assessments").map(a => [a.relationId, a]));
  for (const v of ballot.votes) {
    const r = candidates.get(v.relationId);
    assert.ok(r && candidates.delete(r.id), v.relationId);
    assert.equal(v.subject, labels.get(r.s));
    assert.equal(v.object, labels.get(r.o));
    assert.ok(v.note.trim() && ["approve", "alternative", "abstain"].includes(v.action));
    assert.ok(v.action !== "approve" || v.citation || v.evidenceIndexes.length);
    for (const i of v.evidenceIndexes ?? []) {
      assert.equal(r.evidence[i].kind, "authored");
      assert.equal(r.evidence[i].quellenstand, ballot.quellenstand);
    }
    const a = assessments.get(r.id);
    a.asked++;
    if (v.action === "abstain") continue;
    a.answered++;
    if (v.action === "approve") a.agree++;
    else a.counterProposal++;
    a.agreement = a.reject || a.counterProposal ? "disputed" : "agreed";
  }
  assert.equal(candidates.size, 0);
  return [...assessments.values()];
}

export function preview() {
  const counted = assessBase();
  const concepts = [...read("concepts"), ...round.concepts];
  const byId = new Map(concepts.map(c => ["concept:" + c.id, c]));
  assert.equal(byId.size, concepts.length);
  const norms = read("norms");
  const rows = new Map(relations.map(r => [r.id, r]));
  const changes = new Set(ballot.votes.filter(v => v.action === "alternative").map(v => v.relationId));
  const keys = new Set();
  for (const entry of round.proposals) {
    const { key, proposal, base: oldId } = entry;
    const { s, p, o, applicability } = proposal;
    assert.ok(entry.note.trim() && !keys.has(key), key);
    keys.add(key);
    assert.ok(s !== o && byId.has(s) && relations.some(r => r.p === p && p !== "related_to"), key);
    if (p === "governed_by") {
      assert.ok(norms.some(n => "norm:" + n.key === o && n.fundstelle === entry.citation), key);
    } else assert.ok(byId.has(o), key);
    const left = byId.get(s).validity;
    const right = byId.get(o)?.validity;
    const starts = [applicability.from, left?.from, right?.from].filter(Boolean).sort();
    const ends = [applicability.until, left?.until, right?.until].filter(Boolean).sort();
    assert.ok(!starts.length || !ends.length || starts.at(-1) <= ends[0], key);
    if (entry.kind === "change") {
      assert.ok(changes.delete(oldId), key);
      const old = rows.get(oldId);
      assert.deepEqual([old.s, old.o].sort(), [s, o].sort());
      assert.deepEqual(old.applicability, applicability);
      rows.delete(oldId);
    } else assert.ok(entry.kind === "add" && !oldId, key);
    const id = releaseRelationId(s, p, o);
    assert.ok(!rows.has(id), key);
    for (const r of rows.values()) {
      if ((r.s === s && r.o === o) || (r.s === o && r.o === s)) assert.notEqual(r.p, "related_to", key);
    }
    checkCycle([...rows.values()], proposal);
    rows.set(id, { id, ...proposal, origin: "authored", scope: entry.note,
      evidence: [entry, ...entry.supporting ?? []].map(evidence), evidenceStatus: "ausstehend" });
  }
  assert.equal(changes.size, 0);
  return {
    manifest: { release: "runde-6", knownAt: round.date, domain: manifest.domain },
    concepts, norms, relations: [...rows.values()],
    modelAssessments: counted.filter(a => rows.has(a.relationId)),
  };
}

export function reviewPackage() {
  const graph = preview();
  const pkg = releaseToPackage(graph);
  // The Explorer package has no scope field. Keep the limits next to the first quotation.
  const scopes = new Map(graph.relations.filter(r => r.scope).map(r => [r.id, r.scope]));
  for (const row of [...pkg.relations, ...pkg.normLinks]) {
    if (scopes.has(row.id)) row.evidence[0].note += " — " + scopes.get(row.id);
  }
  pkg.package = "Modellvorschläge · Runde 6 auf 0.4.0";
  pkg.source = { repository: "Mapping the Law", commit: "0.4.0 + Runde 6 (Entwurf)" };
  pkg.note = "Alle Vorschläge zur Gegenprobe. Fachlich offen. Einschränkungen stehen in round-6.json.";
  return pkg;
}

// Keep the answer key and all model notes out of the reviewer input.
export function cases(laws) {
  const concepts = [...read("concepts"), ...round.concepts];
  const norms = read("norms");
  return round.proposals.map(({ key, proposal, base: oldId, citation, supporting = [] }, index) => {
    const old = relations.find(r => r.id === oldId);
    const endpoints = new Set([proposal.s, proposal.o]);
    const oldRefs = old?.evidence.filter(e => e.kind === "authored").map(e => e.fundstelle) ?? [];
    const context = {
      "r6:urkunden": ["§ 65 Abs. 1 SGB I"],
      "r6:minderung": ["§ 32 Abs. 3 SGB II", "§ 31a Abs. 3 SGB II"],
      "r6:sanktion": ["§ 32 Abs. 3 SGB II", "§ 31a Abs. 3 SGB II"],
      "r6:wohnsitz": ["§ 12a Abs. 5 AufenthG"],
      "r6:ermessen": ["§ 16c Abs. 3 SGB II"],
      "r6:eilantrag": ["§ 86b Abs. 2 SGG"],
      "r6:erstattung-1": ["§ 50 Abs. 3 SGB X"],
      "r6:erstattung-2": ["§ 50 Abs. 3 SGB X"],
    };
    const statutes = new Map();
    for (const ref of [citation, ...supporting.map(e => e.citation), ...oldRefs, ...(context[key] ?? [])]) {
      for (const address of parseNormTitle(ref)) {
        const { law, paragraph, absatz } = address;
        const enclosing = { law, paragraph, ...(absatz && { absatz }) };
        for (const a of [address, enclosing]) statutes.set(formatAddress(a), unitText(laws, a).text);
      }
    }
    const before = old ? { s: old.s, p: old.p, o: old.o, applicability: old.applicability } : null;
    const first = createHash("sha256").update(key).digest()[0] < 128;
    return {
      case: "R6-" + String(index + 1).padStart(2, "0"),
      optionA: first ? proposal : before, optionB: first ? before : proposal,
      concepts: concepts.filter(c => endpoints.has("concept:" + c.id)),
      norms: norms.filter(n => endpoints.has("norm:" + n.key)),
      quellenstand: round.quellenstand,
      statutes: [...statutes.keys()].sort().map(fundstelle => ({ fundstelle, text: statutes.get(fundstelle) })),
    };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [flag, folder, mode] = process.argv.slice(2);
  assert.ok(flag === "--gii" && folder && [undefined, "--graph", "--assessments", "--cases"].includes(mode),
    "node review.mjs --gii <XML-Ordner> [--graph | --assessments | --cases]");
  const graph = reviewPackage();
  const laws = loadLaws(folder, { provisionStarts: false });
  const checked = checkSources(laws);
  console.error(ballot.votes.length, "Stimmen,", round.proposals.length, "Vorschläge,", checked, "Zitatprüfungen.");
  if (mode === "--graph") console.log(JSON.stringify(graph, null, 2));
  if (mode === "--assessments") console.log(JSON.stringify(assessBase(), null, 2));
  if (mode === "--cases") console.log(JSON.stringify(cases(laws), null, 2));
}
