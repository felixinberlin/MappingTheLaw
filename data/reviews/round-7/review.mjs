// SPDX-License-Identifier: Apache-2.0
// Deterministic Round 7 (governed_by) proposal verifier and blind A/B packet builder.
// Never mutates a release or writes human votes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { formatAddress, lawUrl, parseNormTitle, releaseRelationId, releaseToPackage } from "@mappingthelaw/core";
import { checkQuote, loadLaws, unitText } from "../../../scripts/lib/statutes.mjs";
import round from "./round-7.json" with { type: "json" };

const base = new URL("../../releases/0.5.0/", import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name + ".json", base), "utf8"));
const manifest = read("manifest");
const sources = read("sources");
const relations = read("relations");

export function checkBase() {
  assert.equal(round.release, manifest.release);
  assert.equal(round.quellenstand, sources.retrieved);
  for (const [file, hash] of Object.entries(manifest.files)) {
    assert.equal("sha256:" + createHash("sha256").update(readFileSync(new URL(file, base))).digest("hex"), hash, file);
  }
  assert.equal(read("expert-votes").length, 0);
}

export function evidence({ citation, fragment }) {
  const [addr] = parseNormTitle(citation);
  const url = lawUrl(addr);
  assert.ok(url, citation);
  return {
    kind: "authored",
    fundstelle: citation,
    quellenstand: sources.retrieved,
    url,
    note: "„" + fragment + "“",
  };
}

export function checkSources(laws) {
  for (const entry of round.proposals) {
    const { key, citation, fragment } = entry;
    assert.ok(fragment.split(/\s+/).length >= 4 && !/…|\.\.\./.test(fragment), key);
    const match = checkQuote(laws, citation, fragment);
    assert.ok(match.ok && match.addresses.length === 1, `${key}: ${citation} · ${match.reason ?? ""}`);
    const [address] = match.addresses;
    const source = laws.get(address.law).source;
    assert.ok(source.sha256 && sources.laws.some(l => l.slug === source.slug && l.sha256 === source.sha256), key);
    assert.equal(evidence(entry).url, source.url + "__" + address.paragraph + ".html");
  }
  return round.proposals.length;
}

export function preview() {
  checkBase();
  const concepts = read("concepts");
  const norms = read("norms");
  const cById = new Map(concepts.map(c => ["concept:" + c.id, c]));
  const nByKey = new Map(norms.map(n => ["norm:" + n.key, n]));
  const rows = new Map(relations.map(r => [r.id, r]));
  const keys = new Set();

  for (const entry of round.proposals) {
    const { key, kind, proposal, note } = entry;
    const { s, p, o, applicability } = proposal;
    assert.equal(kind, "add", key);
    assert.equal(p, "governed_by", key);
    assert.ok(note.trim() && !keys.has(key), key);
    keys.add(key);
    assert.ok(cById.has(s) && nByKey.has(o), key);
    const concept = cById.get(s);
    if (applicability.from && concept.validity?.from) {
      assert.ok(applicability.from >= concept.validity.from, key);
    }
    if (concept.validity?.until) {
      assert.ok(applicability.until && applicability.until <= concept.validity.until, key);
    }
    const id = releaseRelationId(s, p, o);
    assert.ok(!rows.has(id), key);
    rows.set(id, {
      id,
      ...proposal,
      origin: "authored",
      scope: note,
      evidence: [evidence(entry)],
      evidenceStatus: "ausstehend",
    });
  }

  return {
    manifest: { release: "runde-7", knownAt: round.date, domain: manifest.domain },
    concepts,
    norms,
    relations: [...rows.values()],
    modelAssessments: read("model-assessments"),
  };
}

export function reviewPackage() {
  const graph = preview();
  const pkg = releaseToPackage(graph);
  const scopes = new Map(graph.relations.filter(r => r.scope).map(r => [r.id, r.scope]));
  for (const row of [...pkg.relations, ...pkg.normLinks]) {
    if (scopes.has(row.id)) row.evidence[0].note += " — " + scopes.get(row.id);
  }
  pkg.package = "Modellvorschläge · Runde 7 auf 0.5.0";
  pkg.source = { repository: "Mapping the Law", commit: "0.5.0 + Runde 7 (Entwurf)" };
  pkg.note = "Alle 28 governed_by-Vorschläge zur blinden Gegenprobe. Fachlich offen.";
  return pkg;
}

// Reproduces the exact SHA-256 blinded A/B packet voted on by all 6 models.
export function cases(laws) {
  const concepts = read("concepts");
  const norms = read("norms");
  const cById = new Map(concepts.map(c => ["concept:" + c.id, c]));
  const nByKey = new Map(norms.map(n => ["norm:" + n.key, n]));

  return round.proposals.map(({ key, proposal, citation, contextCitations = [] }, index) => {
    const concept = cById.get(proposal.s);
    const norm = nByKey.get(proposal.o);
    const statutes = new Map();
    for (const ref of [citation, ...contextCitations]) {
      for (const addr of parseNormTitle(ref)) {
        const { law, paragraph, absatz } = addr;
        const enclosing = { law, paragraph, ...(absatz && { absatz }) };
        for (const a of [addr, enclosing]) {
          const u = unitText(laws, a);
          assert.ok(u, `unitText failed for ${formatAddress(a)} in ${key}`);
          statutes.set(formatAddress(a), u.text);
        }
      }
    }
    const first = createHash("sha256").update(key).digest()[0] < 128;
    return {
      case: "R7-" + String(index + 1).padStart(2, "0"),
      optionA: first ? proposal : null,
      optionB: first ? null : proposal,
      concepts: [concept],
      norms: [{ key: norm.key, fundstelle: norm.fundstelle, title: norm.title, quellenstand: norm.quellenstand }],
      quellenstand: round.quellenstand,
      statutes: [...statutes.keys()].sort().map(fundstelle => ({ fundstelle, text: statutes.get(fundstelle) })),
    };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [flag, folder, mode] = process.argv.slice(2);
  assert.ok(flag === "--gii" && folder && [undefined, "--graph", "--cases"].includes(mode),
    "node review.mjs --gii <XML-Ordner> [--graph | --cases]");
  const graph = reviewPackage();
  const laws = loadLaws(folder, { provisionStarts: false });
  const checked = checkSources(laws);
  console.error(round.proposals.length, "Vorschläge,", checked, "Zitatprüfungen.");
  if (mode === "--graph") console.log(JSON.stringify(graph, null, 2));
  if (mode === "--cases") console.log(JSON.stringify(cases(laws), null, 2));
}
