// SPDX-License-Identifier: Apache-2.0
// Reproduce Round 7 (6 models, 3 providers), integrate Round 8 (3 models, 2 providers) and apply the informed
// Rounds 9 and 10 (rounds-9-10.mjs) before building Release 0.6.0. All writes go to a new directory; the 0.5.0 base release stays untouched.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DRAFT_VOTING_POLICY, releaseRelationId, tallyRelation } from "@mappingthelaw/core";
import { buildEliMarkers } from "@mappingthelaw/eli";
import { parseLegalDocMl } from "@mappingthelaw/legaldocml";
import { loadLaws, checkQuote } from "../../../scripts/lib/statutes.mjs";
import { createValidators, describeErrors } from "../../../scripts/schema-validator.mjs";
import { cases, checkSources, preview } from "../round-7/review.mjs";
import round7 from "../round-7/round-7.json" with { type: "json" };
import blind from "./blind.json" with { type: "json" };
import round8 from "../round-8/round-8.json" with { type: "json" };
import round8Result from "../round-8/result.json" with { type: "json" };
import round8Adopted from "../round-8/adopted.json" with { type: "json" };
import decisions from "../round-10/decisions.json" with { type: "json" };
import { applyCorrections, corrections } from "./corrections.mjs";
import { applyRounds, countRound9, countRound10, LATER_ARCHIVES } from "./rounds-9-10.mjs";

/** The four RIS files of release 0.3.0 (same SHA-256 as data/reviews/release-0.3.0/build.mjs). */
const RIS_SOURCES = [
  { law: "SGB II", sha256: "7a9ea928b0160c0293c641f884a8c2dc37b2c982ee7876fa2dcc12360d68375c", path: "eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml" },
  { law: "SGG", sha256: "da7f049a1611d94d570456b6041fd2f39d4c6f79efdaf22010f608e1a67b4870", path: "eli/bund/bgbl-1/1953/s1239/2026-10-22/1/deu/2026-11-09/regelungstext-1.xml" },
  { law: "SGB XII", sha256: "bde1cb3febee163bf184baffb63884ba2bb62f8792a14d38b095f73004ab60ec", path: "eli/bund/bgbl-1/2003/s3023/2026-07-24/1/deu/2026-07-31/regelungstext-1.xml" },
  { law: "GrusiGV", sha256: "58a1a3fb968edc6d93d80003514f974d193edea38edb1bc850dfa791ccfbf6a1", path: "eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu/2026-06-30/regelungstext-1.xml" },
];

const { values } = parseArgs({
  options: {
    gii: { type: "string", multiple: true },
    "xml-dir": { type: "string", multiple: true },
    out: { type: "string" },
  },
});
assert.ok(values.gii?.length && values["xml-dir"]?.length, "node build.mjs --gii <XML-Ordner> --gii <Ordner mit BEEG> --xml-dir <RIS-Ordner> [--xml-dir <weiterer RIS-Ordner>] [--out <neuer Ordner>]");

const release = "0.6.0";
const root = fileURLToPath(new URL("../../releases/", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const read = file => readFileSync(join(root, "0.5.0", file), "utf8");
const base = name => JSON.parse(read(name + ".json"));
const json = x => JSON.stringify(x, null, 2) + "\n";
const sha = x => createHash("sha256").update(x).digest("hex");
const by = field => (a, b) => a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0;

// ---------------------------------------------------------------- Round 7
const draft = preview(); // verifies the entire 0.5.0 manifest, identifiers and intervals
const laws = loadLaws(values.gii);
// The packet of Round 7 stays as the models saw it, with the sentence count of that day.
const lawsOfRound7 = loadLaws(values.gii, { provisionStarts: false });
const checks = checkSources(lawsOfRound7);
const packet = cases(lawsOfRound7);
assert.equal(sha(json(packet)), blind.packetSha256, "Blind packet SHA-256 mismatch");
assert.equal(blind.voters.length, blind.policy.totalVoters);

const proposed = new Map(draft.relations.map(r => [r.id, r]));
const norms = new Map(base("norms").map(n => [n.key, n]));
const rows = new Map(base("relations").map(r => [r.id, r]));
const assessments = new Map(base("model-assessments").map(a => [a.relationId, a]));
const review = base("review");
const statements = new Map(review.statements.map(s => [s.relationId, s]));

const r7Entries = [];
for (const [i, entry] of round7.proposals.entries()) {
  const { key, kind, proposal, note } = entry;
  const item = packet[i];
  const votes = [];

  for (const voter of blind.voters) {
    assert.equal(voter.answers.length, packet.length, voter.id);
    const answer = voter.answers[i];
    assert.equal(answer.case, item.case, `${voter.id}:${key}`);
    assert.ok(["A", "B", "offen"].includes(answer.pick) && answer.note.trim(), `${voter.id}:${key}`);
    const selection = answer.pick === "offen" ? undefined : item["option" + answer.pick];
    const choice = answer.pick === "offen" ? "offen" : selection === proposal ? "vorschlag" : "bisher";
    const { fundstelle, fragment } = answer;
    if (choice !== "offen") {
      assert.ok(item.statutes.some(x => x.fundstelle === fundstelle && x.text.includes(fragment)), `${voter.id}:${key}`);
      assert.ok(fragment.split(/\s+/).length >= 4 && !/…|\.\.\./.test(fragment), `${voter.id}:${key}`);
      const match = checkQuote(laws, fundstelle, fragment);
      assert.ok(match.ok, `${voter.id}:${key} (${fundstelle}): ${match.reason ?? ""}`);
    }
    votes.push({
      voter: voter.id,
      provider: voter.provider,
      independent: voter.independent,
      pick: answer.pick,
      choice,
      fundstelle,
      fragment,
      note: answer.note,
    });
  }

  const tally = {
    vorschlag: votes.filter(v => v.choice === "vorschlag").length,
    bisher: votes.filter(v => v.choice === "bisher").length,
    offen: votes.filter(v => v.choice === "offen").length,
    independentVorschlag: votes.filter(v => v.independent && v.choice === "vorschlag").length,
    providersSupporting: [...new Set(votes.filter(v => v.choice === "vorschlag").map(v => v.provider))].sort(),
  };

  const adopted = tally.vorschlag >= blind.policy.minAdd && tally.providersSupporting.length === 3;
  const relationId = adopted ? releaseRelationId(proposal.s, proposal.p, proposal.o) : null;

  if (adopted) {
    const { scope, ...next } = proposed.get(relationId);
    for (const c of item.concepts) {
      if (proposal.applicability.from && c.validity?.from) {
        assert.ok(proposal.applicability.from >= c.validity.from, key);
      }
      if (c.validity?.until) {
        assert.ok(proposal.applicability.until && proposal.applicability.until <= c.validity.until, key);
      }
    }
    next.evidence[0].note += " — " + scope;
    assert.ok(!rows.has(relationId), key);
    rows.set(relationId, next);

    const answered = tally.vorschlag + tally.bisher;
    assessments.set(relationId, {
      relationId,
      profile: "Blinde Mehr-Anbieter-Gegenprobe (6 Modelle, 3 Anbieter)",
      round: round7.round,
      asked: blind.voters.length,
      answered,
      agree: tally.vorschlag,
      carried: 0,
      reject: tally.bisher,
      counterProposal: 0,
      agreement: tally.bisher > 0 ? "disputed" : "agreed",
      proposedBy: round7.proposer,
    });
  }

  const verdict = adopted ? "neu" : tally.vorschlag >= 4 ? "offen" : "bisher";
  const result = { key, kind, case: item.case, previousId: null, relationId, proposal, adopted, verdict, tally, note, votes };
  r7Entries.push(result);
  if (relationId) {
    statements.set(relationId, {
      key,
      kind,
      previousId: null,
      relationId,
      proposal,
      adopted: true,
      note,
      round: round7.round,
      verdict: "neu",
      tally,
    });
  }
}

const r7Relations = [...rows.values()].sort(by("id"));
assert.equal(sha(json(r7Relations)), round8.baseRelationsSha256, "Round 7 relations SHA-256 differs from Round 8 base");

// ---------------------------------------------------------------- Round 8 (verify packets, votes, quotes & tally, then apply adopted.json verbatim)
const round8Dir = fileURLToPath(new URL("../round-8/", import.meta.url));
const round8Packets = new Map();
for (const part of ["a", "b"]) {
  const bytes = readFileSync(join(round8Dir, `packet-8${part}.json`));
  const digest = sha(bytes);
  assert.equal(digest, round8.packets[part].sha256, `Round 8 packet-8${part}.json SHA-256 mismatch`);
  const items = JSON.parse(bytes.toString("utf8"));
  assert.equal(items.length, round8.packets[part].cases, `Round 8 packet-8${part}.json case count mismatch`);
  round8Packets.set(digest, { part, cases: new Map(items.map(c => [c.case, c])) });
}

const ROUND8_VOTES = [
  ["google", "gemini-neon-high-8a.json"],
  ["google", "gemini-neon-high-8b.json"],
  ["openai", "gpt-6.2-sol-high-8a.json"],
  ["openai", "gpt-6.2-sol-high-8b.json"],
  ["openai", "gpt-6.3-astra-high-8a.json"],
  ["openai", "gpt-6.3-astra-high-8b.json"],
];
const round8VoteFiles = readdirSync(join(round8Dir, "votes")).filter(f => f.endsWith(".json")).sort();
assert.deepEqual(round8VoteFiles, ROUND8_VOTES.map(([, f]) => f).sort(), "Unexpected Round 8 vote file list");

const r8Law = f => f.split(" ").slice(/ [IVX]+$/.test(f) ? -2 : -1).join(" ");
const r8Para = f => /^§ (\S+)/.exec(f)[1];
const r8Abs = f => /^§ \S+(?: Abs\. \S+)?/.exec(f)[0] + "|" + r8Law(f);
const r8ProposalByCase = new Map(round8.proposals.map(p => [p.case, p]));
const r8NewNormFundstelle = new Map(round8.newNorms.map(n => ["norm:" + n.key, n.fundstelle]));

const r8Votes = [];
for (const [provider, file] of ROUND8_VOTES) {
  const vote = JSON.parse(readFileSync(join(round8Dir, "votes", file), "utf8"));
  const pk = round8Packets.get(vote.packetSha256);
  assert.ok(pk, `Round 8 vote ${file}: unknown packetSha256 ${vote.packetSha256}`);
  const seen = new Set();
  for (const a of vote.answers) {
    const item = pk.cases.get(a.case);
    assert.ok(item && !seen.has(a.case), `${file}: invalid or duplicate case ${a.case}`);
    assert.ok(["A", "B", "offen"].includes(a.pick), `${file}:${a.case}: invalid pick ${a.pick}`);
    seen.add(a.case);
    const opt = a.pick === "offen" ? undefined : item["option" + a.pick];
    const choice = a.pick === "offen" ? "offen" : opt ? "add" : "keep";
    let valid = true;
    if (choice !== "offen") {
      const s = item.statutes.find(x => x.fundstelle === a.fundstelle);
      valid = Boolean(s) && s.text.includes(a.fragment) && a.fragment.trim().split(/\s+/).length >= 4 && !/…|\.\.\./.test(a.fragment);
      assert.ok(valid, `${file}:${a.case}: quote missing from packet statutes`);
      const giiMatch = checkQuote(laws, a.fundstelle, a.fragment);
      assert.ok(giiMatch.ok, `${file}:${a.case} (${a.fundstelle}): ${giiMatch.reason ?? "quote not in GII archive"}`);
      if (choice === "add") {
        const p = r8ProposalByCase.get(a.case);
        const newNormF = r8NewNormFundstelle.get(p.proposal.o);
        valid = r8Law(a.fundstelle) === r8Law(p.citation) && r8Para(a.fundstelle) === r8Para(p.citation) && (!newNormF || r8Abs(a.fundstelle) === r8Abs(newNormF));
        assert.ok(valid, `${file}:${a.case}: quote does not match proposed provision ${p.citation}`);
      }
    }
    r8Votes.push({ case: a.case, provider, reviewer: vote.reviewer, choice, valid, note: a.note });
  }
  assert.equal(seen.size, pk.cases.size, `${file}: missing cases`);
}

const r8ComputedRows = round8.proposals.map(p => {
  const all = r8Votes.filter(v => v.case === p.case);
  const counted = all.filter(v => v.valid && round8.policy.countedProviders.includes(v.provider));
  const add = counted.filter(v => v.choice === "add");
  const both = round8.policy.countedProviders.every(x => add.some(v => v.provider === x));
  const voted = round8.policy.countedProviders.every(x => counted.some(v => v.provider === x));
  const result = p.control ? "Kontrolle" : !voted ? "wartet" : both && counted.length - add.length <= 1 ? "übernehmen" : add.length ? "offen" : "bisher";
  return {
    case: p.case,
    s: p.proposal.s.slice(8),
    o: p.proposal.o.slice(5),
    result,
    add: add.length,
    keep: counted.filter(v => v.choice === "keep").length,
    open: counted.filter(v => v.choice === "offen").length,
    votes: all,
  };
});
const r8ControlsAccepted = {};
for (const r of r8ComputedRows.filter(x => x.result === "Kontrolle")) {
  for (const v of r.votes) {
    r8ControlsAccepted[v.reviewer] ??= 0;
    if (v.choice === "add") r8ControlsAccepted[v.reviewer] += 1;
  }
}
assert.deepEqual(
  { policy: round8.policy, rows: r8ComputedRows, controlsAccepted: r8ControlsAccepted, errors: [] },
  round8Result,
  "Round 8 result.json differs from recomputed tally of packet/vote files",
);

const r8RowsByCase = new Map(round8Result.rows.map(r => [r.case, r]));
const r8ProposalsById = new Map(round8.proposals.map(p => [p.relationId, p]));

for (const norm of round8Adopted.norms) {
  assert.ok(!norms.has(norm.key), `Duplicate norm key in Round 8: ${norm.key}`);
  norms.set(norm.key, norm);
}

for (const rel of round8Adopted.relations) {
  assert.ok(!rows.has(rel.id), `Duplicate relation id in Round 8: ${rel.id}`);
  assert.equal(rel.id, releaseRelationId(rel.s, rel.p, rel.o), `Unexpected relation id: ${rel.id}`);
  assert.ok(norms.has(rel.o.slice(5)), `Missing norm for Round 8 relation: ${rel.o}`);
  const prop = r8ProposalsById.get(rel.id);
  assert.ok(prop && !prop.control, `Missing proposal metadata for ${rel.id}`);
  const quoteMatch = checkQuote(laws, prop.citation, prop.fragment);
  assert.ok(quoteMatch.ok, `Round 8 quote check failed for ${prop.case} (${prop.citation}): ${quoteMatch.reason ?? ""}`);
  rows.set(rel.id, rel);
}

for (const assessment of round8Adopted.modelAssessments) {
  assert.ok(!assessments.has(assessment.relationId), `Duplicate assessment in Round 8: ${assessment.relationId}`);
  assessments.set(assessment.relationId, assessment);
}

const r8AdoptedIds = new Set(round8Adopted.relations.map(r => r.id));
const r8Entries = round8.proposals.map(p => {
  const row = r8RowsByCase.get(p.case);
  assert.ok(row, `Missing Round 8 tally row for ${p.case}`);
  const adopted = r8AdoptedIds.has(p.relationId);
  assert.equal(adopted, !p.control && row.result === "übernehmen", `Mismatch with adopted.json for ${p.case}`);
  const tally = {
    vorschlag: row.add,
    bisher: row.keep,
    offen: row.open,
    providersSupporting: [...new Set(row.votes.filter(v => v.choice === "add" && v.valid).map(v => v.provider))].sort(),
  };
  if (adopted) {
    statements.set(p.relationId, {
      key: p.case,
      kind: "add",
      previousId: null,
      relationId: p.relationId,
      proposal: p.proposal,
      adopted: true,
      note: p.note,
      round: round8Adopted.round,
      verdict: "neu",
      tally,
    });
  }
  return {
    case: p.case,
    control: Boolean(p.control),
    relationId: adopted ? p.relationId : null,
    proposal: p.proposal,
    citation: p.citation,
    adopted,
    result: row.result,
    tally,
    note: p.note,
    votes: row.votes,
  };
});

// ---------------------------------------------------------------- State after Round 8
const count = () => {
  const list = [...rows.values()];
  const governedBy = list.filter(r => r.p === "governed_by");
  return {
    concepts: draft.concepts.length,
    norms: norms.size,
    relations: list.length,
    governed_by: governedBy.length,
    linkedNorms: new Set(list.flatMap(r => [r.s, r.o]).filter(x => x.startsWith("norm:"))).size,
    conceptsWithNorm: new Set(governedBy.map(r => r.s)).size,
  };
};
assert.deepEqual(count(), round8Adopted.expectedCounts, "Counts differ from round-8/adopted.json expectedCounts");

// ---------------------------------------------------------------- Rounds 9 and 10 (informed reviews)
const conceptById = new Map(draft.concepts.map(c => [c.id, c]));
const round9 = countRound9(laws);
const round10 = countRound10(laws);
const done = applyRounds(laws, { concepts: conceptById, norms, rows, assessments }, round9, round10);

for (const { relationId } of done.removed) {
  if (!done.repointed.some(r => r.from === relationId)) statements.delete(relationId);
}
for (const { from, to } of done.repointed) {
  const statement = statements.get(from);
  statements.delete(from);
  statements.set(to, { ...statement, previousId: from, relationId: to, proposal: { ...statement.proposal, o: rows.get(to).o } });
}
for (const { case: key, relationId, agree, reject } of done.added) {
  const { s, p, o, applicability } = rows.get(relationId);
  assert.ok(!statements.has(relationId), key);
  statements.set(relationId, {
    key, kind: "add", previousId: null, relationId, proposal: { s, p, o, applicability }, adopted: true,
    round: round10.rule.round, verdict: "neu", tally: { vorschlag: agree, bisher: reject },
  });
}
for (const { case: key, relationId, before, applicability, earlierAssessment } of done.periods) {
  const change = { round: round10.rule.round, case: key, before, applicability, earlierAssessment };
  statements.set(relationId, { ...(statements.get(relationId) ?? { relationId, adopted: true }), periodChange: change });
}
for (const { conceptId, changed } of done.concepts) {
  const entry = review.concepts.find(c => c.conceptId === conceptId);
  entry.adopted = [...new Set([...entry.adopted, ...changed])];
  entry.round = round10.rule.round;
}

// ---------------------------------------------------------------- Corrections before publication
const corrected = applyCorrections(laws, { concepts: conceptById, norms, rows, assessments }, done.fitted);
for (const id of corrected.removed) statements.delete(id);
for (const { relationId, ...change } of corrected.periods) {
  const statement = statements.get(relationId) ?? { relationId, adopted: true };
  statements.set(relationId, { ...statement, periodCorrection: { date: corrections.date, ...change } });
}
for (const { conceptId, changed } of corrected.definitions) {
  const entry = review.concepts.find(c => c.conceptId === conceptId);
  entry.adopted = [...new Set([...entry.adopted, ...changed])];
  entry.corrected = corrections.date;
}
const correctedCases = new Set(corrected.definitions.map(d => d.case));

// ---------------------------------------------------------------- Totals & checks
const normList = [...norms.values()].sort(by("key"));
const relations = [...rows.values()].sort(by("id"));
const concepts = draft.concepts.sort(by("id"));
assert.deepEqual([...assessments.keys()].sort(), [...rows.keys()].sort());
const totals = count();
const TOTALS = { concepts: 269, norms: 335, relations: 821, governed_by: 366, linkedNorms: 230, conceptsWithNorm: 252 };
assert.deepEqual(totals, TOTALS, "Counts differ from rounds 9 and 10 with the corrections");
const validators = createValidators(join(repoRoot, "schemas"));
for (const [schema, list] of [["concept", concepts], ["norm", normList], ["relation", relations], ["model-assessment", [...assessments.values()]]]) {
  const valid = validators(schema);
  for (const item of list) assert.ok(valid(item), `${schema} ${item.id ?? item.key ?? item.relationId}: ${describeErrors(valid.errors).join("; ")}`);
}

// ELI markers: rebuild for all norms from the four RIS files of release 0.3.0.
const byDigest = new Map();
for (const xmlDir of values["xml-dir"].map(dir => resolve(dir))) {
  for (const name of readdirSync(xmlDir).filter(file => file.toLowerCase().endsWith(".xml")).sort()) {
    const bytes = readFileSync(join(xmlDir, name));
    byDigest.set(sha(bytes), bytes);
  }
}
const documents = RIS_SOURCES.map(source => {
  const bytes = byDigest.get(source.sha256);
  assert.ok(bytes, `Missing RIS file for ${source.law} (SHA-256 ${source.sha256.slice(0, 12)}…, ${source.path})`);
  return { document: parseLegalDocMl(bytes.toString("utf8")), sha256: source.sha256 };
});
const markers = buildEliMarkers(
  release,
  normList.map(({ key, fundstelle, quote }) => ({ key, fundstelle, ...(quote ? { quote } : {}) })),
  documents,
);
const validateMarkers = validators("eli-markers");
assert.ok(validateMarkers(markers), `ELI markers invalid: ${describeErrors(validateMarkers.errors).join("; ")}`);
assert.equal(markers.summary.quoteNotFound, 0, `${markers.summary.quoteNotFound} quotes not found in matched RIS element`);
const eliMatched = markers.summary.exactParagraph + markers.summary.exactAbsatz + markers.summary.coarserMatch;

const expertStatus = relations.map(r => {
  const tally = tallyRelation({
    ...r,
    evidence: r.evidence.map(e => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })),
  }, [], {}, DRAFT_VOTING_POLICY);
  assert.equal(tally.status, "offen");
  return { relationId: r.id, relationDigest: tally.relationDigest, status: tally.status };
});

const before = new Map(base("expert-status").map(s => [s.relationId, s.relationDigest]));
const diff = {
  from: round7.release,
  to: release,
  added: expertStatus.filter(s => !before.has(s.relationId)).map(s => s.relationId),
  removed: [...before.keys()].filter(id => !rows.has(id)).sort(),
  changed: expertStatus.filter(s => before.has(s.relationId) && before.get(s.relationId) !== s.relationDigest).map(s => s.relationId),
};

const r7Outcome = {
  added: r7Entries.filter(e => e.adopted).length,
  open: r7Entries.filter(e => !e.adopted && e.verdict === "offen").length,
  kept: r7Entries.filter(e => !e.adopted && e.verdict === "bisher").length,
  declinedBeforeBlindCheck: round7.declinedBeforeBlindCheck.length,
};

const r8Outcome = {
  added: r8Entries.filter(e => e.adopted).length,
  disputed: round8Adopted.modelAssessments.filter(a => a.agreement === "disputed").length,
  open: r8Entries.filter(e => e.result === "offen").length,
  kept: r8Entries.filter(e => e.result === "bisher").length,
  controls: r8Entries.filter(e => e.control).length,
  newNorms: round8Adopted.norms.length,
  notProposed: Object.values(round8.notProposed).reduce((n, group) => n + Object.keys(group).length, 0),
};

const tallyOf = (list, kind) => list.filter(r => r.kind === kind && r.result === "change").length;
const r9Outcome = {
  cases: round9.rows.length,
  removed: round9.rows.filter(r => r.result !== "keep").length,
  kept: round9.rows.filter(r => r.result === "keep").length,
};
const r10Definitions = round10.rows.filter(r => r.kind === "definition");
const r10Outcome = {
  cases: round10.rows.length,
  links: round10.rows.filter(r => r.kind === "add_link").flatMap(r => r.addLinks ?? []).length,
  offeredLinks: r10Definitions.flatMap(r => r.addLinks).length,
  newNorms: done.addedNorms.length,
  removedCases: tallyOf(round10.rows, "overlap"),
  removedLinks: round10.rows.flatMap(r => r.remove ?? []).length,
  periods: tallyOf(round10.rows, "period"),
  periodsApplied: done.periods.length,
  validities: tallyOf(round10.rows, "validity"),
  definitions: tallyOf(round10.rows, "definition"),
  definitionsToReword: r10Definitions.filter(r => r.result === "keep" && r.corrections > 0).length,
  rewordedBeforePublication: r10Definitions.filter(r => r.result === "keep" && r.corrections > 0 && correctedCases.has(r.case)).length,
};

Object.assign(review, {
  round: round10.rule.round,
  date: round8.date,
  method: "data/reviews/release-0.6.0/README.md",
  statements: [...statements.values()].sort(by("relationId")),
  roundSeven: {
    proposer: round7.proposer,
    policy: blind.policy,
    voters: blind.voters.map(({ id, reviewer, provider, independent, date, note }) => ({
      id, reviewer, provider, independent, date, ...(note ? { note } : {}),
    })),
    packetSha256: blind.packetSha256,
    outcome: r7Outcome,
    declinedBeforeBlindCheck: round7.declinedBeforeBlindCheck,
    entries: r7Entries,
  },
  roundEight: {
    round: round8Adopted.round,
    proposer: round8.policy.proposer,
    policy: round8.policy,
    packets: round8.packets,
    outcome: r8Outcome,
    notProposed: round8.notProposed,
    entries: r8Entries,
  },
  roundNine: { rule: round9.rule, reviewers: round9.reviewers, outcome: r9Outcome, entries: round9.rows },
  roundTen: {
    rule: round10.rule, reviewers: round10.reviewers, outcome: r10Outcome,
    decisions: decisions.decisions.map(d => ({ ...d, date: decisions.date, note: decisions.note })),
    conceptChanges: done.concepts, periodsFittedToConcept: done.fitted, entries: round10.rows,
  },
  corrections: { ...corrections, applied: corrected },
});
assert.ok(review.statements.every(s => rows.has(s.relationId)));

const files = {
  "concepts.json": json(concepts),
  "norms.json": json(normList),
  "relations.json": json(relations),
  "model-assessments.json": json([...assessments.values()].sort(by("relationId"))),
  "expert-status.json": json(expertStatus),
  "review.json": json(review),
  "eli-markers.json": json(markers),
  "diff-from-0.5.0.json": json(diff),
  "CHANGELOG.md": [
    "# Release " + release, "",
    "Datenstand " + round8.date + " · Grundlage 0.5.0", "",
    "- " + totals.concepts + " Begriffe, " + totals.norms + " Normen und " + totals.relations + " Verbindungen (" + totals.governed_by + " `governed_by`, " + relations.filter(r => r.p === "related_to").length + " `related_to`).",
    "- **Runde 7:** 28 fehlende Normzuordnungen (`governed_by`) wurden mit sechs Modellen aus drei Anbieterfamilien (Google, OpenAI, Anthropic) geprüft. " + r7Outcome.added + " Zuordnungen erreichten mindestens 5 von 6 Stimmen über alle drei Anbieterfamilien und wurden übernommen (für eine Festlegung der Schwelle 5 von 6 vor den Stimmen wurde kein früherer Beleg gefunden; `claude-opus-5-6` kannte vor seiner Stimme die Summen von Codex und dessen offene Fälle `R7-15` und `R7-23`, ohne diese Stimme bleiben 11 Übernahmen bei 5 von 5 und zwei (`R7-05`, `R7-18`) bei 4 von 5). " + r7Outcome.open + " Fall (`R7-15`, § 36a SGB IV) blieb offen, " + r7Outcome.kept + " blieben beim bisherigen Stand.",
    "- **Runde 8:** 57 A/B-verblindete Fälle (53 Vorschläge von `claude-opus-5-6` plus 4 Kontrollfälle) wurden von drei Modellen aus zwei gezählten Anbietern (Google: `Gemini Neon (High)`, OpenAI: `gpt-6.2-sol`, `gpt-6.3-astra`; Claude-Stimmen nicht gezählt) geprüft. Nach der vor der ersten Stimme festgelegten Regel (Zustimmung aus beiden gezählten Anbietern, höchstens eine Gegenstimme oder offene Stimme) wurden " + r8Outcome.added + " Kanten (44 einstimmig, 4 mit je einer Gegenstimme als `disputed`: `R8-21`, `R8-44`, `R8-50`, `R8-56`) und " + r8Outcome.newNorms + " neue Normknoten übernommen. Keines der Modelle nahm einen der vier Kontrollfälle an. " + r8Outcome.open + " Fälle (`R8-25`, `R8-28`, `R8-30`) blieben offen, " + r8Outcome.kept + " (`R8-26`, `R8-27`) beim bisherigen Stand; " + r8Outcome.notProposed + " Begriffe blieben begründet ohne Vorschlag.",
    "- **Runde 9:** " + r9Outcome.cases + " Paare aus einer groben und einer genaueren Normzuordnung wurden mit drei Modellen informiert geprüft (nicht blind: Die Prüfer kannten Graph, Gesetzestexte und frühere Entscheidungen). " + r9Outcome.removed + " doppelte Zuordnungen entfallen, " + r9Outcome.kept + " Fälle bleiben.",
    "- **Runde 10:** " + r10Outcome.cases + " Fälle, informierte Prüfung mit je einer Stimme von Google und OpenAI. Übernommen: " + (r10Outcome.links + r10Outcome.offeredLinks) + " Normzuordnungen mit " + r10Outcome.newNorms + " neuen Normknoten, " + r10Outcome.definitions + " Definitionen, " + r10Outcome.validities + " Geltungszeiträume von Begriffen und " + r10Outcome.periodsApplied + " Zeiträume von Verbindungen. " + r10Outcome.removedLinks + " doppelte Zuordnungen entfallen. Bei " + r10Outcome.definitionsToReword + " Definitionen verlangt mindestens eine Stimme einen anderen Wortlaut; die Runde ließ dort den bisherigen Text stehen.",
    "- **Datenpflege:** § 24 Abs. 1 SGB X stand doppelt im Graphen (der Absatz hat nur einen Satz). Der Knoten `sgb10_24_1s1` entfällt nach Entscheidung von Félix Martínez; seine Verbindungen und Belege hängen an `sgb10_24`.",
    "- **Korrekturen vor der Veröffentlichung:** `gpt-6.3-astra` las den fertigen Stand, `claude-opus-5-6` prüfte die Hinweise am Gesetzestext. " + corrected.definitions.length + " Definitionen berichtigt, " + corrected.removed.length + " Zuordnung zurückgenommen, " + corrected.periods.length + " Zeiträume ohne Modellstimme als nicht bewertet gekennzeichnet, Belege von " + corrected.evidence.length + " Verbindungen zu früherem Recht ersetzt und " + corrected.sentences.length + " Satznummern berichtigt. Das ist Datenpflege, keine Abstimmung; alle Gründe stehen in `review.json` unter `corrections`.",
    "- **Abdeckung:** " + totals.linkedNorms + " von " + totals.norms + " Normen sind über Kanten angebunden (zuvor 168 in 0.5.0); " + totals.conceptsWithNorm + " von " + totals.concepts + " Begriffen tragen eine direkte Normzuordnung (zuvor 191 in 0.5.0).",
    "- **ELI-Marker:** für " + eliMatched + " von " + markers.summary.norms + " Normen aus denselben vier RIS-Dateien wie 0.3.0.",
    "- Alle " + rows.size + " Aussagen bleiben fachlich offen (`expertVotes: 0`). Neu im Quellenregister: BEEG (Abruf 22.12.2026). Der Rechtevermerk nennt diesen Tag.", "",
  ].join("\n"),
};

for (const name of ["experts.json", "expert-votes.json", "RIGHTS.md"]) files[name] = read(name);
const lawsLater = Object.entries(LATER_ARCHIVES).map(([law, date]) => `${law}: ${date}`).join(", ");
assert.equal(files["RIGHTS.md"].split("abgerufen am 2026-12-02;").length, 2);
files["RIGHTS.md"] = files["RIGHTS.md"].replace("abgerufen am 2026-12-02;", `abgerufen am 2026-12-02 (${lawsLater});`);
// Laws saved on a later day carry their own date; the others keep the date at the top of the file.
const sources = base("sources");
for (const [law, date] of Object.entries(LATER_ARCHIVES)) {
  assert.ok(normList.some(n => n.fundstelle.endsWith(" " + law)), `${law} is not used`);
  sources.laws.push({ ...laws.get(law).source, retrieved: date });
}
sources.laws.sort(by("slug"));
files["sources.json"] = json(sources);

const manifest = {
  ...base("manifest"),
  release,
  knownAt: round8.date,
  counts: { concepts: concepts.length, norms: normList.length, relations: rows.size, expertVotes: 0 },
  files: Object.fromEntries(Object.keys(files).sort().map(k => [k, "sha256:" + sha(files[k])])),
  diff: "diff-from-0.5.0.json",
};

const out = resolve(values.out ?? join(root, release));
mkdirSync(out, { recursive: true });
for (const [name, content] of Object.entries(files)) writeFileSync(join(out, name), content);
writeFileSync(join(out, "manifest.json"), json(manifest));
console.log({
  release,
  checks,
  r7Outcome,
  r8Outcome,
  r9Outcome,
  r10Outcome,
  totals,
  eliMatched,
  ...manifest.counts,
});
