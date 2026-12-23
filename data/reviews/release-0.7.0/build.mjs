// SPDX-License-Identifier: Apache-2.0
// Release 0.7.0: applies round 11 (`requires`), the two decisions made after its count and the corrections made
// after the pre-publication review (corrections.json) to release 0.6.0.
// Recounts the original votes; writes a new directory and never touches 0.6.0. Concepts and provisions stay the same.
//
//   node data/reviews/release-0.7.0/build.mjs --gii <XML folder> --gii <folder with BEEG> [--out <new folder>]
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DRAFT_VOTING_POLICY, lawUrl, parseNormTitle, releaseRelationId, tallyRelation } from "@mappingthelaw/core";
import { containsQuote } from "@mappingthelaw/gii";
import { checkQuote, loadLaws } from "../../../scripts/lib/statutes.mjs";
import { createValidators, describeErrors } from "../../../scripts/schema-validator.mjs";
import { longerPath, readVote, tally } from "../round-11/tally.mjs";
import { applyCorrections, corrections } from "./corrections.mjs";

const { values } = parseArgs({ options: { gii: { type: "string", multiple: true }, out: { type: "string" } } });
assert.ok(values.gii?.length, "node build.mjs --gii <XML folder> --gii <folder with BEEG> [--out <new folder>]");

const release = "0.7.0", from = "0.6.0", knownAt = "2026-12-23", archive = "2026-12-02";
const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const sha = (x) => createHash("sha256").update(x).digest("hex");
const json = (x) => JSON.stringify(x, null, 2) + "\n";
const by = (field) => (a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0);
const base = (file) => readFileSync(path(`../../releases/${from}/${file}`), "utf8");
const round = (file) => readFileSync(path(`../round-11/${file}`), "utf8");
const manifest = JSON.parse(base("manifest.json"));
for (const [file, digest] of Object.entries(manifest.files)) assert.equal("sha256:" + sha(base(file)), digest, `${from}/${file} changed`);

// ---------------------------------------------------------------- Count
const laws = loadLaws(values.gii);
const rule = JSON.parse(round("rule.json"));
const controlsText = round("controls.json");
assert.equal(sha(controlsText), rule.controlsSha256);
const cases = [], votes = [], reviewers = [];
for (const part of ["a", "b"]) {
  const text = round(`cases-${part}.json`);
  assert.equal(sha(text), rule.casesSha256[part]);
  cases.push(...JSON.parse(text));
  for (const file of readdirSync(path(`../round-11/votes-${part}`)).sort()) {
    const vote = JSON.parse(round(`votes-${part}/${file}`));
    votes.push(...readVote(vote, text, (fundstelle, fragment) => checkQuote(laws, fundstelle ?? "", fragment).ok));
    reviewers.push({ part, reviewer: vote.reviewer, provider: vote.provider, counted: rule.countedProviders.includes(vote.provider) });
  }
}
const controls = JSON.parse(controlsText).controls.map(({ s, o }) => cases.find((c) => c.proposal?.s === s && c.proposal.o === o).case);
const result = tally({ rule, cases, votes, controls });
assert.deepEqual(result, JSON.parse(round("result.json")), "result.json differs from the votes");
const { decisions, followUp } = JSON.parse(round("decisions.json"));

// ---------------------------------------------------------------- Apply
const concepts = new Map(JSON.parse(base("concepts.json")).map((c) => [`concept:${c.id}`, c]));
const rows = new Map(JSON.parse(base("relations.json")).map((r) => [r.id, r]));
const assessments = new Map(JSON.parse(base("model-assessments.json")).map((a) => [a.relationId, a]));
const review = JSON.parse(base("review.json"));
const statements = new Map(review.statements.map((s) => [s.relationId, s]));
const caseOf = new Map(cases.map((c) => [c.case, c]));

const quoteOf = (e) => /„([^“]+)“/.exec(e.note ?? "")?.[1] ?? null;
const paragraph = (fundstelle) => { const [a] = parseNormTitle(fundstelle); return `${a.law} ${a.paragraph}`; };
/** Is the quote part of this evidence? A final full stop does not matter: some quotes were stored without it. */
const shows = (e, quote) => quoteOf(e) !== null && containsQuote(quoteOf(e), quote.trim().replace(/[.,;]$/, ""));
const countedVotes = (id) => votes.filter((v) => v.case === id && rule.countedProviders.includes(v.provider)).sort(by("provider"));
/** A checked citation. A role ("Ausnahme") stands before the quote, so nobody reads the quote as support for the link. */
const cite = ({ fundstelle, quote, role, comment }) => {
  assert.ok(checkQuote(laws, fundstelle, quote).ok, `${fundstelle}: ${quote}`);
  const note = `${role ? `${role}: ` : ""}„${quote}“${comment ? ` — ${comment}` : ""}`;
  return { kind: "authored", fundstelle, url: lawUrl(parseNormTitle(fundstelle)[0]), quellenstand: archive, note };
};
const evidence = (fundstelle, quote) => cite({ fundstelle, quote });
/** The quotes of some votes, the longest first; a quote inside another one at the same paragraph is not repeated. */
const quotesOf = (list, known = []) => {
  const found = [];
  for (const v of [...list].sort((a, b) => b.fragment.length - a.fragment.length)) {
    const quote = v.fragment.trim().replace(/\s+/g, " ");
    if (![...known, ...found].some((e) => paragraph(e.fundstelle) === paragraph(v.fundstelle) && shows(e, quote))) found.push(evidence(v.fundstelle, quote));
  }
  return found;
};
const assessment = (relationId, id, supports) => {
  const list = countedVotes(id);
  const agree = list.filter(supports).length;
  const reject = list.filter((v) => !supports(v) && ["remove", "keep"].includes(v.decision)).length;
  const counterProposal = list.filter((v) => !supports(v) && v.decision === "change").length;
  return {
    relationId, profile: `Informierte Prüfung Runde 11 (${list.length} Modelle, 2 Anbieter)`, round: rule.round, asked: list.length,
    answered: agree + reject + counterProposal, agree, carried: 0, reject, counterProposal, agreement: agree === list.length ? "agreed" : "disputed",
  };
};
const statement = (id, relationId, more) => {
  const { s, p, o, applicability } = rows.get(relationId);
  statements.set(relationId, { key: id, relationId, proposal: { s, p, o, applicability }, adopted: true, round: rule.round, ...more });
};
const done = { added: [], retyped: [], removed: [], periods: [], quotes: [], exceptions: [] };

for (const row of result.rows) {
  const c = caseOf.get(row.case);
  if (row.kind === "add_link") {
    if (row.result !== "adopt") continue;
    const { relationId, s, o } = c.proposal;
    assert.ok(!rows.has(relationId), row.case);
    // Next to `triggers` a link needs a quote of its own; a reviewer's repeat of the other direction's quote is left out.
    const opposite = [...rows.values()].filter((r) => r.p === "triggers" && r.s === o && r.o === s).flatMap((r) => r.evidence);
    const quotes = quotesOf(countedVotes(row.case), opposite);
    assert.ok(quotes.length, `${row.case}: no quote of its own`);
    rows.set(relationId, { id: relationId, s, p: "requires", o, applicability: row.applicability, origin: "authored", evidence: quotes, evidenceStatus: "ausstehend" });
    const count = assessment(relationId, row.case, (v) => v.decision === "adopt");
    assessments.set(relationId, count);
    statement(row.case, relationId, { kind: "add", previousId: null, verdict: "neu", tally: { vorschlag: count.agree, bisher: count.reject } });
    done.added.push({ case: row.case, relationId });
    continue;
  }
  const old = rows.get(c.link.relationId);
  if (row.result.includes("|")) {
    const [s, p, o] = row.result.split("|");
    const relationId = releaseRelationId(s, p, o);
    assert.ok(![...rows.values()].some((r) => r.p === p && [r.s, r.o].includes(s) && [r.s, r.o].includes(o)), `${row.case}: the link exists`);
    rows.delete(old.id);
    assessments.delete(old.id);
    statements.delete(old.id);
    rows.set(relationId, { ...old, id: relationId, s, p, o, applicability: row.applicability, evidence: [...quotesOf(countedVotes(row.case), old.evidence), ...old.evidence] });
    const count = assessment(relationId, row.case, (v) => v.decision === "change" && v.relation.p === p);
    assessments.set(relationId, count);
    const note = countedVotes(row.case).find((v) => v.provider === "openai").reason;
    statement(row.case, relationId, { kind: "change", previousId: old.id, removed: old.id, verdict: "anderer_typ", note, tally: { vorschlag: count.agree, bisher: count.reject } });
    done.retyped.push({ case: row.case, before: old.id, relationId, applicabilityBefore: old.applicability });
  } else if (row.result === "remove") {
    rows.delete(old.id);
    assessments.delete(old.id);
    statements.delete(old.id);
    done.removed.push({ case: row.case, relationId: old.id, s: old.s, p: old.p, o: old.o, relation: old });
  } else {
    // A kept link gains a quote only if both counted reviewers cite the same provision and the link lacks it.
    const list = countedVotes(row.case).filter((v) => v.fragment);
    const fresh = list.length === rule.countedProviders.length && new Set(list.map((v) => v.fundstelle)).size === 1
      && list.every((v) => !old.evidence.some((e) => paragraph(e.fundstelle) === paragraph(v.fundstelle) && (shows(e, v.fragment) || (quoteOf(e) && containsQuote(v.fragment, quoteOf(e))))));
    if (fresh) {
      old.evidence = [...quotesOf(list), ...old.evidence];
      done.quotes.push({ case: row.case, relationId: old.id, fundstelle: list[0].fundstelle });
    }
  }
  const period = row.result === "keep" ? (row.applicability ?? decisions.find((d) => d.relationId === old.id)?.applicability) : undefined;
  if (period) {
    const { asked, answered, agree, reject } = assessments.get(old.id);
    const change = { case: row.case, before: old.applicability, applicability: period, earlierAssessment: { asked, answered, agree, reject } };
    old.applicability = period;
    assessments.set(old.id, assessment(old.id, row.case, (v) => v.decision === "keep" && JSON.stringify(v.applicability) === JSON.stringify(period)));
    statements.set(old.id, { ...(statements.get(old.id) ?? { relationId: old.id, adopted: true }), periodChange: { round: rule.round, ...change } });
    done.periods.push({ relationId: old.id, by: row.applicability ? "votes" : "decision", ...change });
  }
}
for (const row of result.rows.filter((r) => r.exceptions)) {
  const c = caseOf.get(row.case);
  const relation = rows.get(c.proposal?.relationId ?? c.link.relationId);
  for (const fundstelle of row.exceptions) {
    if (corrections.withheld.some((w) => w.case === row.case)) continue;
    const known = corrections.exceptions.find((e) => e.fundstelle === fundstelle);
    assert.ok(known, `${row.case}: no quote for ${fundstelle}`);
    relation.evidence.push(cite(known));
  }
  done.exceptions.push({ case: row.case, relationId: relation.id, exceptions: row.exceptions });
}

// Kept links hold their older counts. Where a counted reviewer of round 11 did not keep the link, the summary says so.
const dissent = [];
for (const row of result.rows.filter((r) => r.kind === "check_link" && r.result === "keep")) {
  const { relationId } = caseOf.get(row.case).link;
  const count = assessments.get(relationId);
  if (count.round === rule.round) continue;
  const list = countedVotes(row.case);
  const keep = list.filter((v) => v.decision === "keep").length;
  if (keep === list.length) continue;
  count.later = { round: rule.round, asked: list.length, agree: keep };
  dissent.push({ case: row.case, relationId, asked: list.length, keep });
}
const idOf = (key) => { const c = caseOf.get(key); return c.proposal?.relationId ?? c.link.relationId; };
const corrected = applyCorrections({ rows, assessments, statements }, { idOf, cite });
const inRelease = (list) => list.filter((x) => rows.has(x.relationId)).length;

// ---------------------------------------------------------------- Checks
const relations = [...rows.values()].sort(by("id"));
const requires = relations.filter((r) => r.p === "requires");
for (const { relation, ...gone } of done.removed) {
  // The longer path says what the shortcut said, and carries all of its quotes.
  const way = longerPath(requires, gone.s, gone.o);
  assert.ok(way, `${gone.case}: no longer path`);
  const links = way.slice(1).map((node, i) => requires.find((r) => r.s === way[i] && r.o === node));
  for (const e of relation.evidence) assert.ok(links.some((r) => r.evidence.some((x) => shows(x, quoteOf(e)))), `${gone.case}: lost quote ${e.fundstelle}`);
}
for (const { relationId, case: key } of done.added.filter((x) => rows.has(x.relationId))) {
  const { s, o } = rows.get(relationId);
  assert.ok(!relations.some((r) => r.p === "related_to" && [r.s, r.o].includes(s) && [r.s, r.o].includes(o)), `${key}: also related_to`);
}
const touched = new Set([...done.added, ...done.retyped, ...done.periods].map((x) => x.relationId));
for (const r of relations) {
  assert.equal(r.id, releaseRelationId(r.s, r.p, r.o));
  if (r.p === "requires") assert.ok(!longerPath(requires, r.o, r.s) && !requires.some((x) => x.s === r.o && x.o === r.s), `Circle: ${r.s} ${r.o}`);
  if (!touched.has(r.id) || r.applicability.mode === "unspecified") continue;
  for (const { id, validity: v } of [r.s, r.o].map((x) => concepts.get(x))) {
    const { from: start, until } = r.applicability;
    assert.ok(!v?.from || !start || start >= v.from, `${r.s} ${r.o} starts before ${id}`);
    assert.ok(!v?.until || (until && until <= v.until), `${r.s} ${r.o} outlives ${id}`);
  }
}
assert.deepEqual([...assessments.keys()].sort(), relations.map((r) => r.id));
const validators = createValidators(path("../../../schemas"));
for (const [schema, list] of [["relation", relations], ["model-assessment", [...assessments.values()]]]) {
  const valid = validators(schema);
  for (const item of list) assert.ok(valid(item), `${schema} ${item.id ?? item.relationId}: ${describeErrors(valid.errors).join("; ")}`);
}
const outcome = {
  cases: cases.length, kept: result.rows.filter((r) => r.kind === "check_link" && r.result === "keep").length,
  added: done.added.length, retyped: done.retyped.length, removed: done.removed.length, periods: done.periods.length,
  quotes: done.quotes.length, exceptions: done.exceptions.length, controls: controls.length, requires: requires.length,
};
assert.deepEqual(outcome, { cases: 130, kept: 82, added: 24, retyped: 4, removed: 3, periods: 4, quotes: 3, exceptions: 22, controls: 5, requires: 101 });
assert.deepEqual([relations.length, inRelease(done.added), inRelease(done.exceptions), dissent.length], [837, 19, 21, 10]);

// ---------------------------------------------------------------- Files
const expertStatus = relations.map((r) => {
  const t = tallyRelation({ ...r, evidence: r.evidence.map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })) }, [], {}, DRAFT_VOTING_POLICY);
  assert.equal(t.status, "offen");
  return { relationId: r.id, relationDigest: t.relationDigest, status: t.status };
});
const before = new Map(JSON.parse(base("expert-status.json")).map((s) => [s.relationId, s.relationDigest]));
const diff = {
  from, to: release,
  added: expertStatus.filter((s) => !before.has(s.relationId)).map((s) => s.relationId),
  removed: [...before.keys()].filter((id) => !rows.has(id)).sort(),
  changed: expertStatus.filter((s) => before.has(s.relationId) && before.get(s.relationId) !== s.relationDigest).map((s) => s.relationId),
};
// The diff names every kept relation whose content changed.
const earlier = new Map(JSON.parse(base("relations.json")).map((r) => [r.id, JSON.stringify(r)]));
assert.deepEqual(diff.changed, relations.filter((r) => earlier.has(r.id) && earlier.get(r.id) !== JSON.stringify(r)).map((r) => r.id));
Object.assign(review, {
  round: rule.round, date: knownAt, method: "data/reviews/release-0.7.0/README.md", statements: [...statements.values()].sort(by("relationId")),
  roundEleven: {
    rule, reviewers, outcome, decisions, followUp, controlsAccepted: result.reviewers,
    applied: { ...done, removed: done.removed.map(({ relation, ...x }) => x) }, entries: result.rows, dissent,
    corrections: { ...corrections, applied: corrected },
  },
});
const count = (p) => relations.filter((r) => r.p === p).length;
const files = Object.fromEntries(["concepts.json", "norms.json", "sources.json", "experts.json", "expert-votes.json", "RIGHTS.md"].map((f) => [f, base(f)]));
Object.assign(files, {
  "relations.json": json(relations),
  "model-assessments.json": json([...assessments.values()].sort(by("relationId"))),
  "expert-status.json": json(expertStatus),
  "review.json": json(review),
  // Same provisions, so the markers of 0.6.0 hold.
  "eli-markers.json": json({ ...JSON.parse(base("eli-markers.json")), release }),
  [`diff-from-${from}.json`]: json(diff),
  "CHANGELOG.md": [
    `# Release ${release}`, "", `Datenstand ${knownAt} · Grundlage ${from}`, "",
    `- ${concepts.size} Begriffe, ${manifest.counts.norms} Normen und ${relations.length} Verbindungen (${count("governed_by")} \`governed_by\`, ${count("related_to")} \`related_to\`, ${count("requires")} \`requires\`). Begriffe und Normen sind unverändert.`,
    `- **Runde 11:** informierte Prüfung aller 89 \`requires\`-Verbindungen und von 41 Fällen für neue, je Fall eine gezählte Stimme von Google und eine von OpenAI. ${inRelease(done.added)} Verbindungen kommen dazu, ${outcome.retyped} werden \`related_to\`, ${outcome.removed} entfallen als Abkürzung eines längeren Weges. Kein Prüfer nahm einen der ${outcome.controls} Kontrollfälle an.`,
    `- **Zeiträume:** ${done.periods.filter((p) => p.by === "votes").length} Verbindungen enden mit ihrem Begriff. Eine weitere beginnt nach einer Entscheidung von Félix Martínez erst mit ihrem Begriff (R11-A82); das ist Datenpflege, kein Abstimmungsergebnis.`,
    `- **Belege:** ${outcome.quotes} bestehende Verbindungen bekommen das Zitat, das beide gezählten Prüfer nennen. Auch Verbindungen, die \`related_to\` werden, können ein Zitat dazubekommen. Bei ${inRelease(done.exceptions)} Verbindungen steht jede Ausnahme oder entsprechende Anwendung als eigener Beleg mit Zitat.`,
    `- **Korrekturen vor der Veröffentlichung:** \`codex-gpt-6\` las den Entwurf, \`claude-opus-5-6\` prüfte die übernommenen Punkte am Gesetzestext. ${corrected.withheld.length} von ${outcome.added} angenommenen Verbindungen sind zurückgestellt, die Belege von ${new Set(corrected.evidence.map((x) => x.relationId)).size} Verbindungen ergänzt oder erläutert. Das ist Datenpflege, keine Abstimmung; alle Gründe stehen in \`review.json\` unter \`roundEleven.corrections\`.`,
    `- **Widerspruch:** Bei ${dissent.length} behaltenen Verbindungen nennt die Modellangabe jetzt unter \`later\`, wie viele gezählte Prüfer der Runde 11 sie behalten wollten. Die früheren Zahlen bleiben.`,
    "- **Offen:** Die Nachprüflisten stehen in `review.json` unter `roundEleven.followUp` und `roundEleven.corrections.open`.",
    `- Alle ${relations.length} Aussagen bleiben fachlich offen (\`expertVotes: 0\`).`, "",
  ].join("\n"),
});
const next = {
  ...manifest, release, knownAt, counts: { ...manifest.counts, relations: relations.length },
  files: Object.fromEntries(Object.keys(files).sort().map((k) => [k, "sha256:" + sha(files[k])])), diff: `diff-from-${from}.json`,
};
const out = resolve(values.out ?? path(`../../releases/${release}`));
mkdirSync(out, { recursive: true });
for (const [name, content] of Object.entries(files)) writeFileSync(join(out, name), content);
writeFileSync(join(out, "manifest.json"), json(next));
console.log({ ...outcome, relations: relations.length, diff: Object.fromEntries(["added", "removed", "changed"].map((k) => [k, diff[k].length])) });
