// SPDX-License-Identifier: Apache-2.0
// Reproduce the blind packet before decoding. All writes go to a new directory.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DRAFT_VOTING_POLICY, releaseRelationId, tallyRelation } from "@mappingthelaw/core";
import { loadLaws, checkQuote } from "../../../scripts/lib/statutes.mjs";
import { assessBase, cases, checkSources, evidence, preview } from "../round-6/review.mjs";
import ballot from "../round-6/votes.json" with { type: "json" };
import round from "../round-6/round-6.json" with { type: "json" };
import blind from "./blind.json" with { type: "json" };

const { values } = parseArgs({ options: { gii: { type: "string" }, out: { type: "string" } } });
assert.ok(values.gii, "node build.mjs --gii <XML-Ordner> [--out <neuer Ordner>]");
const release = "0.5.0";
const root = fileURLToPath(new URL("../../releases/", import.meta.url));
const read = file => readFileSync(join(root, "0.4.0", file), "utf8");
const base = name => JSON.parse(read(name + ".json"));
const json = x => JSON.stringify(x, null, 2) + "\n";
const sha = x => createHash("sha256").update(x).digest("hex");
const by = field => (a, b) => a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0;
const draft = preview(); // verifies the entire base manifest, identifiers, intervals and hierarchy
const laws = loadLaws(values.gii, { provisionStarts: false });
const checks = checkSources(laws);
const packet = cases(laws);
assert.equal(sha(json(packet)), blind.packetSha256);
assert.equal(blind.answers.length, packet.length);
const proposed = new Map(draft.relations.map(r => [r.id, r]));
const rows = new Map(base("relations").map(r => [r.id, r]));
const assessments = new Map(assessBase().map(a => [a.relationId, a]));
const review = base("review");
const statements = new Map(review.statements.map(s => [s.relationId, s]));
const votes = new Map(ballot.votes.map(v => [v.relationId, v]));
const entries = [];
for (const [i, entry] of round.proposals.entries()) {
  const { key, kind, base: previousId = null, proposal, note } = entry;
  const item = packet[i];
  const answer = blind.answers[i];
  assert.equal(answer.case, item.case);
  assert.ok(["A", "B", "offen"].includes(answer.pick) && answer.note.trim());
  const selection = item["option" + answer.pick];
  const adopted = selection === proposal;
  const choice = adopted ? "vorschlag" : answer.pick === "offen" ? "offen" : "bisher";
  const { fundstelle, fragment } = answer;
  if (choice !== "offen") {
    assert.ok(item.statutes.some(x => x.fundstelle === fundstelle && x.text.includes(fragment)), key);
    assert.ok(fragment.split(/\s+/).length >= 4 && !/…|\.\.\./.test(fragment), key);
    const match = checkQuote(laws, fundstelle, fragment);
    assert.ok(match.ok && match.unit.level === "satz" && match.unit.text.includes(fragment), key);
  }
  let relationId = previousId;
  if (adopted) {
    const { s, p, o, applicability } = proposal;
    relationId = releaseRelationId(s, p, o);
    const { scope, ...next } = proposed.get(relationId);
    // A concrete start must not predate a concept, even when the intervals overlap.
    for (const c of item.concepts) {
      if (applicability.from && c.validity?.from) assert.ok(applicability.from >= c.validity.from, key);
      if (c.validity?.until) assert.ok(applicability.until && applicability.until <= c.validity.until, key);
    }
    const extra = evidence({ citation: fundstelle, fragment });
    if (!next.evidence.some(e => e.fundstelle === fundstelle && e.note === extra.note)) next.evidence.push(extra);
    // Packages expose evidence notes. Keep the scope visibly outside the statutory quotation.
    const publicScope = scope
      .replace(" Falls er stattdessen den Feststellungsakt meint, offen lassen.", "")
      .replace(" Die beiden alten SGB-II-Belege entfallen.", "")
      .replace(" Die Norm ist im Basisrelease vorhanden.", "");
    next.evidence[0].note += " — " + publicScope;
    if (previousId) {
      assert.ok(rows.delete(previousId) && assessments.delete(previousId));
      statements.delete(previousId);
    }
    assert.ok(!rows.has(relationId));
    rows.set(relationId, next);
    assessments.set(relationId, {
      relationId, profile: "Modellvorschlag und blinde Gegenprobe", round: round.round,
      asked: 2, answered: 2, agree: 2, carried: 0, reject: 0, counterProposal: 0, agreement: "agreed",
      proposedBy: ballot.voter,
    });
  }
  const secondCheck = { ...answer, choice, reviewer: blind.reviewer };
  const result = { key, kind, previousId, relationId, proposal, adopted, note, secondCheck };
  entries.push(result);
  if (relationId) statements.set(relationId, {
    ...result, round: round.round, verdict: adopted ? (previousId ? "anderer_typ" : "neu") :
      choice === "bisher" ? "bestaetigt" : "offen",
  });
}
for (const [relationId, vote] of votes) {
  if (vote.action === "alternative") continue;
  statements.set(relationId, { relationId, previousId: relationId, round: round.round,
    verdict: vote.action === "approve" ? "bestaetigt" : "offen", adopted: false, note: vote.note });
}
const relations = [...rows.values()].sort(by("id"));
const concepts = draft.concepts.sort(by("id"));
for (const c of round.concepts) assert.ok(relations.some(r => r.s === "concept:" + c.id && r.p === "governed_by"));
assert.deepEqual([...assessments.keys()].sort(), [...rows.keys()].sort());
const expertStatus = relations.map(r => {
  const tally = tallyRelation({ ...r, evidence: r.evidence.map(e => ({
    fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "",
  })) }, [], {}, DRAFT_VOTING_POLICY);
  assert.equal(tally.status, "offen");
  return { relationId: r.id, relationDigest: tally.relationDigest, status: tally.status };
});
for (const c of round.concepts) review.concepts.push({
  conceptId: c.id, status: "neu", round: round.round, note: c.definition, adopted: [],
});
const before = new Map(base("expert-status").map(s => [s.relationId, s.relationDigest]));
const diff = {
  from: round.release, to: release,
  added: expertStatus.filter(s => !before.has(s.relationId)).map(s => s.relationId),
  removed: [...before.keys()].filter(id => !rows.has(id)).sort(),
  changed: expertStatus.filter(s => before.has(s.relationId) && before.get(s.relationId) !== s.relationDigest).map(s => s.relationId),
};
const outcome = {
  changed: entries.filter(e => e.adopted && e.kind === "change").length,
  added: entries.filter(e => e.adopted && e.kind === "add").length,
  kept: entries.filter(e => e.secondCheck.choice === "bisher").length,
  open: entries.filter(e => e.secondCheck.choice === "offen").length,
};
const tally = Object.fromEntries(["approve", "alternative", "abstain"].map(action =>
  [action, ballot.votes.filter(v => v.action === action).length]));
Object.assign(review, {
  round: round.round, date: blind.date, method: "data/reviews/release-0.5.0/README.md",
  statements: [...statements.values()].sort(by("relationId")),
  roundSix: { voter: ballot.voter, tally, reviewer: blind.reviewer, packetSha256: blind.packetSha256, outcome, entries },
});
assert.ok(review.statements.every(s => rows.has(s.relationId)));
const count = relations.filter(r => r.p === "related_to").length;
const files = {
  "concepts.json": json(concepts), "relations.json": json(relations),
  "model-assessments.json": json([...assessments.values()].sort(by("relationId"))),
  "expert-status.json": json(expertStatus), "review.json": json(review),
  "eli-markers.json": json({ ...base("eli-markers"), release }),
  "diff-from-0.4.0.json": json(diff),
  "CHANGELOG.md": [
    "# Release " + release, "", "Datenstand " + blind.date + " · Grundlage 0.4.0", "",
    "- " + concepts.length + " Begriffe, " + draft.norms.length + " Normen und " + rows.size + " Verbindungen.",
    "- Runde 6 hat " + outcome.changed + " der 141 thematischen Verbindungen geschärft. " + count + " bleiben.",
    "- " + outcome.added + " Ergänzungen. Die Weiterbildungsprämie ist über die Teilnahme an einer geförderten Weiterbildung angebunden.",
    "- Die blinde Gegenprobe behielt in " + outcome.kept + " Fällen den bisherigen Stand. Einzelheiten stehen in review.json.",
    "- Modellstimmen und Gegenprobe stammen aus derselben Modellfamilie. Alle Aussagen bleiben fachlich offen.",
    "- Die Normen, Quellen und ELI-Zuordnungen sind unverändert. Der Diff zählt geänderte Tripel als Abgang und Zugang.", "",
  ].join("\n"),
};
for (const name of ["norms.json", "sources.json", "experts.json", "expert-votes.json", "RIGHTS.md"]) files[name] = read(name);
const manifest = {
  ...base("manifest"), release, knownAt: blind.date,
  counts: { concepts: concepts.length, norms: draft.norms.length, relations: rows.size, expertVotes: 0 },
  files: Object.fromEntries(Object.keys(files).sort().map(k => [k, "sha256:" + sha(files[k])])),
  diff: "diff-from-0.4.0.json",
};
const out = resolve(values.out ?? join(root, release));
mkdirSync(out);
for (const [name, content] of Object.entries(files)) writeFileSync(join(out, name), content);
writeFileSync(join(out, "manifest.json"), json(manifest));
console.log({release, checks, outcome, tally, related_to: count, ...manifest.counts});
