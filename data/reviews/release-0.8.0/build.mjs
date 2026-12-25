// SPDX-License-Identifier: Apache-2.0
// Release 0.8.0: applies round 12 (`triggers`), its second vote and the decisions made afterwards to release 0.7.0.
// Recounts the original votes; writes a new directory and never touches 0.7.0. Concepts and provisions stay the same.
//
//   node data/reviews/release-0.8.0/build.mjs --gii <XML folder> --gii <folder with BEEG> [--out <new folder>]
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
import { longerPath, readVote, tally } from "../round-12/tally.mjs";
import { countAgain, readSecondVote } from "../round-12/follow-up/tally.mjs";

const { values } = parseArgs({ options: { gii: { type: "string", multiple: true }, out: { type: "string" } } });
assert.ok(values.gii?.length, "node build.mjs --gii <XML folder> --gii <folder with BEEG> [--out <new folder>]");

const release = "0.8.0", from = "0.7.0", knownAt = "2026-12-25", archive = "2026-12-02";
const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const sha = (x) => createHash("sha256").update(x).digest("hex");
const json = (x) => JSON.stringify(x, null, 2) + "\n";
const by = (field) => (a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0);
const base = (file) => readFileSync(path(`../../releases/${from}/${file}`), "utf8");
const round = (file) => readFileSync(path(`../round-12/${file}`), "utf8");
const manifest = JSON.parse(base("manifest.json"));
for (const [file, digest] of Object.entries(manifest.files)) assert.equal("sha256:" + sha(base(file)), digest, `${from}/${file} changed`);
const corrections = JSON.parse(readFileSync(path("corrections.json"), "utf8"));

// ---------------------------------------------------------------- Count both votes again
const laws = loadLaws(values.gii);
const quoteOk = (fundstelle, fragment) => checkQuote(laws, fundstelle ?? "", fragment).ok;
const rule = JSON.parse(round("rule.json")), secondRule = JSON.parse(round("follow-up/rule.json"));
const controlsText = round("controls.json"), secondText = round("follow-up/cases.json");
assert.equal(sha(controlsText), rule.controlsSha256);
assert.equal(sha(secondText), secondRule.casesSha256);
const cases = [], firstVotes = [], newVotes = [], reviewers = [];
const collect = (folder, part, read, into) => {
  for (const file of readdirSync(path(`../round-12/${folder}`)).sort()) {
    const vote = JSON.parse(round(`${folder}/${file}`));
    into.push(...read(vote));
    reviewers.push({ part, reviewer: vote.reviewer, provider: vote.provider, counted: rule.countedProviders.includes(vote.provider) });
  }
};
for (const part of ["a", "b"]) {
  const text = round(`cases-${part}.json`);
  assert.equal(sha(text), rule.casesSha256[part]);
  cases.push(...JSON.parse(text));
  collect(`votes-${part}`, part, (v) => readVote(v, text, quoteOk), firstVotes);
}
collect("follow-up/votes", "second", (v) => readSecondVote(v, secondText, quoteOk), newVotes);
const controls = JSON.parse(controlsText).controls.map(({ s, o }) => cases.find((c) => c.proposal?.s === s && c.proposal.o === o).case);
const first = tally({ rule, cases, votes: firstVotes, controls });
assert.deepEqual(first, JSON.parse(round("result.json")), "result.json differs from the votes");
const second = countAgain({ rule, cases, firstVotes, second: JSON.parse(secondText), newVotes, controls, first });
assert.deepEqual(second, JSON.parse(round("follow-up/result.json")), "follow-up/result.json differs from the votes");
assert.deepEqual(second.sideEffects, []);
const again = new Map(second.rows.map((r) => [r.case, r]));
/** The final result per case: the second count where there is one. */
const result = [...first.rows.map((r) => again.get(r.case) ?? r), ...second.rows.filter((r) => !first.rows.some((x) => x.case === r.case))];
const votes = [...firstVotes, ...newVotes];
const { decisions } = JSON.parse(round("decisions.json"));
const reading = JSON.parse(round("follow-up/second-reading.json"));
const withheld = [...decisions.filter((d) => d.withheld).flatMap((d) => d.cases), ...(corrections.withheld ?? []).map((x) => x.case)];
const removedByCorrection = new Set((corrections.removed ?? []).map((x) => x.case));
const sharedAllowed = decisions.filter((d) => d.sharedQuoteAllowed).flatMap((d) => d.cases);
const decided = new Map(decisions.filter((d) => d.relation).map((d) => [d.cases[0], d]));

// ---------------------------------------------------------------- Apply
const concepts = new Map(JSON.parse(base("concepts.json")).map((c) => [`concept:${c.id}`, c]));
const rows = new Map(JSON.parse(base("relations.json")).map((r) => [r.id, r]));
const assessments = new Map(JSON.parse(base("model-assessments.json")).map((a) => [a.relationId, a]));
const review = JSON.parse(base("review.json"));
const statements = new Map(review.statements.map((s) => [s.relationId, s]));
const caseOf = new Map([...cases, ...JSON.parse(secondText)].map((c) => [c.case, c]));

const quoteOf = (e) => /„([^“]+)“/.exec(e.note ?? "")?.[1] ?? null;
const isSupport = (e) => e.note?.startsWith("„") ?? false;
const paragraph = (fundstelle) => { const [a] = parseNormTitle(fundstelle); return `${a.law} ${a.paragraph}`; };
/** Is the quote part of this evidence? A final full stop does not matter: some quotes were stored without it. */
const shows = (e, quote) => quoteOf(e) !== null && containsQuote(quoteOf(e), quote.trim().replace(/[.,;]$/, ""));
const near = (e, x) => paragraph(e.fundstelle) === paragraph(x.fundstelle) && (shows(e, x.quote) || (quoteOf(e) !== null && containsQuote(x.quote, quoteOf(e))));
const countedVotes = (id) => votes.filter((v) => v.case === id && rule.countedProviders.includes(v.provider)).sort(by("provider"));
/** A checked citation. A role ("Ausnahme") stands before the quote, so nobody reads the quote as support for the link. */
const cite = ({ fundstelle, quote, role, comment }) => {
  assert.ok(quoteOk(fundstelle, quote), `${fundstelle}: ${quote}`);
  const note = `${role ? `${role}: ` : ""}„${quote}“${comment ? ` — ${comment}` : ""}`;
  return { kind: "authored", fundstelle, url: lawUrl(parseNormTitle(fundstelle)[0]), quellenstand: archive, note };
};
/** The quotes, the longest first; a quote inside another one at the same paragraph is not repeated. */
const quotesOf = (list, known = []) => {
  const found = [];
  for (const { fundstelle, quote } of [...list].sort((a, b) => b.quote.length - a.quote.length)) {
    if (![...known, ...found].some((e) => paragraph(e.fundstelle) === paragraph(fundstelle) && shows(e, quote))) found.push(cite({ fundstelle, quote }));
  }
  return found;
};
const quotesIn = (list) => list.filter((v) => v.fragment).map((v) => ({ fundstelle: v.fundstelle, quote: v.fragment.trim().replace(/\s+/g, " ") }));
const readQuotes = (id) => reading.evidence.filter((e) => e.case === id);
const assessment = (relationId, id, supports) => {
  const list = countedVotes(id);
  const agree = list.filter(supports).length;
  const reject = list.filter((v) => !supports(v) && ["remove", "keep"].includes(v.decision)).length;
  const counterProposal = list.filter((v) => !supports(v) && v.decision === "change").length;
  return {
    relationId, profile: `Informierte Prüfung Runde 12 (${list.length} Stimmen, 2 Anbieter)`, round: rule.round, asked: list.length,
    answered: agree + reject + counterProposal, agree, carried: 0, reject, counterProposal, agreement: agree === list.length ? "agreed" : "disputed",
  };
};
const statement = (id, relationId, more) => {
  const { s, p, o, applicability } = rows.get(relationId);
  statements.set(relationId, { key: id, relationId, proposal: { s, p, o, applicability }, adopted: true, round: rule.round, ...more });
};
const drop = (id) => { for (const map of [rows, assessments, statements]) map.delete(id); };
const done = { added: [], replaced: [], retyped: [], removed: [], periods: [], quotes: [], exceptions: [], withheld: [] };

for (const row of result) {
  const c = caseOf.get(row.case);
  if (row.kind === "add_link") {
    if (row.result !== "adopt") continue;
    if (withheld.includes(row.case)) { done.withheld.push({ case: row.case, relationId: c.proposal.relationId }); continue; }
    const { relationId, s, p, o } = c.proposal;
    assert.ok(!rows.has(relationId) && relationId === releaseRelationId(s, p, o), row.case);
    // An adopted link replaces the related_to between the same two concepts and keeps its quotes.
    const replaced = (c.proposal.replaces ?? []).map((id) => rows.get(id));
    const old = replaced.flatMap((r) => r.evidence).filter(isSupport).map((e) => ({ fundstelle: e.fundstelle, quote: quoteOf(e) }))
      .filter((e) => !row.exceptions?.some((x) => near(cite(corrections.exceptions.find((k) => k.named === x)), e)));
    for (const r of replaced) {
      assert.equal(r.p, "related_to");
      drop(r.id);
      done.replaced.push({ case: row.case, relationId: r.id, by: relationId });
    }
    const quotes = quotesOf([...quotesIn(countedVotes(row.case)), ...readQuotes(row.case)]);
    quotes.push(...quotesOf(old, quotes));
    rows.set(relationId, { id: relationId, s, p, o, applicability: row.applicability, origin: "authored", evidence: quotes, evidenceStatus: "ausstehend" });
    const count = assessment(relationId, row.case, (v) => v.decision === "adopt");
    assessments.set(relationId, count);
    statement(row.case, relationId, { kind: "add", previousId: null, verdict: "neu", tally: { vorschlag: count.agree, bisher: count.reject } });
    done.added.push({ case: row.case, relationId });
  } else if (row.result !== "keep" || removedByCorrection.has(row.case)) {
    const old = rows.get(c.link.relationId);
    drop(old.id);
    if (removedByCorrection.has(row.case)) {
      done.removed.push({ case: row.case, relationId: old.id, s: old.s, p: old.p, o: old.o, by: "correction" });
      continue;
    }
    const decision = decided.get(row.case);
    if (!decision) {
      assert.equal(row.result, "remove", `${row.case}: another type needs a decision`);
      done.removed.push({ case: row.case, relationId: old.id, s: old.s, p: old.p, o: old.o });
      continue;
    }
    // Decided by Félix Martínez after the count: the pair keeps its quotes as related_to. No vote carries this type.
    const { s, p, o } = decision.relation, relationId = releaseRelationId(s, p, o);
    assert.ok(!rows.has(relationId) && [old.s, old.o].join() === [s, o].join(), row.case);
    rows.set(relationId, { ...old, id: relationId, s, p, o, applicability: { mode: "unspecified" }, evidence: [...quotesOf([decision], old.evidence), ...old.evidence] });
    const count = assessment(relationId, row.case, (v) => v.decision === "change" && v.relation.p === p);
    assessments.set(relationId, count);
    statement(row.case, relationId, { kind: "change", previousId: old.id, removed: old.id, verdict: "anderer_typ", by: "decision", note: decision.reason, tally: { vorschlag: count.agree, bisher: count.reject } });
    done.retyped.push({ case: row.case, before: old.id, relationId, counted: row.result, by: "decision", applicabilityBefore: old.applicability });
  } else {
    const old = rows.get(c.link.relationId);
    // A kept link gains a quote only if a Google and an OpenAI reviewer who keep it cite the same provision and the link lacks it.
    const keep = countedVotes(row.case).filter((v) => v.decision === "keep");
    const shared = [...new Set(keep.map((v) => v.fundstelle))].filter((f) => rule.countedProviders.every((p) => keep.some((v) => v.provider === p && v.fundstelle === f)));
    const fresh = quotesIn(keep.filter((v) => shared.includes(v.fundstelle))).filter((q) => !old.evidence.some((e) => near(e, q)));
    if (fresh.length) {
      old.evidence = [...quotesOf([...fresh, ...readQuotes(row.case)], old.evidence), ...old.evidence];
      done.quotes.push({ case: row.case, relationId: old.id, fundstelle: fresh[0].fundstelle });
    } else assert.equal(readQuotes(row.case).length, 0, `${row.case}: quote of the second reading unused`);
    if (row.applicability) {
      const { asked, answered, agree, reject } = assessments.get(old.id);
      const change = { case: row.case, before: old.applicability, applicability: row.applicability, earlierAssessment: { asked, answered, agree, reject } };
      old.applicability = row.applicability;
      assessments.set(old.id, assessment(old.id, row.case, (v) => v.decision === "keep" && JSON.stringify(v.applicability) === JSON.stringify(row.applicability)));
      statements.set(old.id, { ...(statements.get(old.id) ?? { relationId: old.id, adopted: true }), periodChange: { round: rule.round, ...change } });
      done.periods.push({ relationId: old.id, by: "votes", ...change });
    }
  }
}
const idOf = (key) => { const c = caseOf.get(key); return c.proposal?.relationId ?? c.link.relationId; };

// Exceptions both providers name, plus parallel exceptions harmonized in the pre-publication review.
const usedExceptions = new Set();
const extraExc = new Map((corrections.extraExceptions ?? []).map((x) => [x.case, x.exceptions]));
const excByCase = new Map();
for (const row of result.filter((r) => rows.has(idOf(r.case)))) {
  const list = [...new Set([...(row.exceptions ?? []), ...(extraExc.get(row.case) ?? [])])];
  if (list.length) excByCase.set(row.case, list);
}
for (const key of extraExc.keys()) assert.ok(excByCase.has(key), `${key}: extraExceptions target missing`);
for (const [key, list] of excByCase) {
  const relation = rows.get(idOf(key)), marked = [];
  for (const named of list) {
    const known = corrections.exceptions.find((e) => e.named === named);
    assert.ok(known, `${key}: no quote for ${named}`);
    usedExceptions.add(named);
    if (relation.evidence.some((e) => !isSupport(e) && near(e, known))) continue;
    const plain = relation.evidence.filter((e) => isSupport(e) && near(e, known));
    relation.evidence = [...relation.evidence.filter((e) => !plain.includes(e)), cite(known)];
    marked.push(...plain.map((e) => e.fundstelle));
  }
  assert.ok(relation.evidence.some(isSupport), `${key}: no quote left that carries the link`);
  done.exceptions.push({ case: key, relationId: relation.id, exceptions: list, ...(marked.length ? { marked } : {}) });
}
assert.equal(usedExceptions.size, corrections.exceptions.length, "an exception is not used");
for (const { case: key, replace = [], replaceAll = false, add = [] } of corrections.evidence ?? []) {
  const relation = rows.get(idOf(key));
  for (const place of replace) {
    const kept = relation.evidence.filter((e) => !(e.fundstelle === place && isSupport(e)));
    if (replaceAll) assert.ok(kept.length < relation.evidence.length, `${key}: ${place}`);
    else assert.equal(kept.length, relation.evidence.length - 1, `${key}: ${place}`);
    relation.evidence = kept;
  }
  const fresh = add.map(cite);
  const last = relation.evidence.findLastIndex(isSupport);
  relation.evidence.splice(last + 1, 0, ...fresh);
}
for (const { case: key, relationId: explicitId, fundstelle, comment } of corrections.comments) {
  const targetId = explicitId ?? idOf(key);
  const found = rows.get(targetId).evidence.filter((e) => e.fundstelle === fundstelle && isSupport(e));
  assert.equal(found.length, 1, `${explicitId ?? key}: ${fundstelle}`);
  found[0].note += ` — ${comment}`;
}
// Declarative evidence hygiene (wrong-book model_cited removal + substring quote deduplication preserving comments and exceptions).
const hygieneDone = { removedModelCited: [], deduplicated: [] };
if (corrections.hygiene?.removeModelCited) {
  const { fundstellen, relationIds } = corrections.hygiene.removeModelCited;
  for (const relationId of relationIds) {
    const relation = rows.get(relationId);
    assert.ok(relation, `hygiene target missing: ${relationId}`);
    const beforeLen = relation.evidence.length;
    const kept = relation.evidence.filter((e) => !(e.kind === "model_cited" && fundstellen.includes(e.fundstelle)));
    assert.equal(kept.length, beforeLen - fundstellen.length, `${relationId}: expected ${fundstellen.length} wrong-book entries`);
    assert.ok(kept.length > 0, `${relationId}: no evidence left`);
    relation.evidence = kept;
    hygieneDone.removedModelCited.push({ relationId, removed: beforeLen - kept.length });
  }
}
if (corrections.hygiene?.deduplicateQuotes) {
  for (const relation of rows.values()) {
    const ev = relation.evidence;
    const dropIdx = new Set();
    for (let i = 0; i < ev.length; i++) {
      if (dropIdx.has(i) || ev[i].kind !== "authored" || !isSupport(ev[i])) continue;
      for (let j = i + 1; j < ev.length; j++) {
        if (dropIdx.has(j) || ev[j].kind !== "authored" || !isSupport(ev[j])) continue;
        if (ev[i].fundstelle !== ev[j].fundstelle) continue;
        const qi = quoteOf(ev[i])?.trim().replace(/[.,;]$/, "") ?? "";
        const qj = quoteOf(ev[j])?.trim().replace(/[.,;]$/, "") ?? "";
        if (!qi || !qj) continue;
        const iHasComment = (ev[i].note ?? "").includes(" — ");
        const jHasComment = (ev[j].note ?? "").includes(" — ");
        if (containsQuote(qi, qj) || containsQuote(qj, qi)) {
          // Always preserve a comment-bearing entry; otherwise preserve the longer quote (and normKey if equal).
          let drop = -1;
          if (iHasComment && !jHasComment) drop = j;
          else if (jHasComment && !iHasComment) drop = i;
          else if (qi.length > qj.length) drop = j;
          else if (qj.length > qi.length) drop = i;
          else drop = !ev[i].normKey && ev[j].normKey ? i : j;
          dropIdx.add(drop);
          if (drop === i) break;
        }
      }
    }
    if (dropIdx.size > 0) {
      relation.evidence = ev.filter((_, idx) => !dropIdx.has(idx));
      hygieneDone.deduplicated.push({ relationId: relation.id, removed: dropIdx.size });
    }
  }
}
done.hygiene = hygieneDone;
for (const { case: key, quote } of reading.evidence) if (rows.has(idOf(key))) assert.ok(rows.get(idOf(key)).evidence.some((e) => shows(e, quote)), `${key}: quote of the second reading is missing`);

// How B follows and what starts it: recorded beside the link in review.json, the type stays `triggers`.
for (const row of result) {
  const relation = rows.get(idOf(row.case));
  if (relation?.p !== "triggers") continue;
  statements.set(relation.id, { ...(statements.get(relation.id) ?? { relationId: relation.id, adopted: true }),
    triggers: { round: rule.round, case: row.case, effect: row.effect ?? null, start: row.start ?? null, ...(again.has(row.case) ? { settled: again.get(row.case).settled } : {}) } });
}
// Kept links hold their older counts. Where a counted reviewer of round 12 did not keep the link, the summary says so.
const dissent = [];
for (const row of result.filter((r) => r.kind === "check_link" && r.result === "keep" && !removedByCorrection.has(r.case))) {
  const relationId = idOf(row.case), count = assessments.get(relationId);
  if (count.round === rule.round) continue;
  const list = countedVotes(row.case), keep = list.filter((v) => v.decision === "keep").length;
  if (keep === list.length) continue;
  count.later = { round: rule.round, asked: list.length, agree: keep };
  dissent.push({ case: row.case, relationId, asked: list.length, keep, settled: again.get(row.case).settled });
}

// ---------------------------------------------------------------- Checks
const relations = [...rows.values()].sort(by("id"));
const triggers = relations.filter((r) => r.p === "triggers");
const touched = new Set([...done.added, ...done.retyped, ...done.periods].map((x) => x.relationId));
for (const r of relations) {
  assert.equal(r.id, releaseRelationId(r.s, r.p, r.o));
  if (r.p === "triggers") assert.ok(!longerPath(triggers, r.o, r.s) && !triggers.some((x) => x.s === r.o && x.o === r.s), `Circle: ${r.s} ${r.o}`);
  if (!touched.has(r.id)) continue;
  assert.ok(r.p === "related_to" || !relations.some((x) => x.p === "related_to" && [x.s, x.o].includes(r.s) && [x.s, x.o].includes(r.o)), `${r.id}: also related_to`);
  if (r.applicability.mode === "unspecified") continue;
  for (const { id, validity: v } of [r.s, r.o].map((x) => concepts.get(x))) {
    const { from: start, until } = r.applicability;
    assert.ok(!v?.from || !start || start >= v.from, `${r.s} ${r.o} starts before ${id}`);
    assert.ok(!v?.until || (until && until <= v.until), `${r.s} ${r.o} outlives ${id}`);
  }
}
// both_ways: next to `B requires A` one quote must be new to the other direction (as in round 11). Where both have only the same one, the case is open.
const shared = [], sameDirection = [];
for (const { case: key, relationId } of done.added) {
  const { s, p, o, evidence } = rows.get(relationId);
  if (p !== "triggers") continue;
  if (relations.some((r) => r.p === "requires" && r.s === s && r.o === o)) sameDirection.push(key);
  const back = relations.find((r) => r.p === "requires" && r.s === o && r.o === s)?.evidence.filter(isSupport);
  const mine = evidence.filter(isSupport);
  if (back && ![...back, ...mine].some((e) => !(back.includes(e) ? mine : back).some((x) => paragraph(x.fundstelle) === paragraph(e.fundstelle) && shows(x, quoteOf(e))))) shared.push(key);
}
assert.deepEqual(sameDirection, []);
assert.deepEqual(shared, sharedAllowed);
const linked = (list) => new Set(list.filter((r) => r.p !== "governed_by").flatMap((r) => [r.s, r.o]));
const earlierRows = JSON.parse(base("relations.json"));
for (const id of linked(earlierRows)) assert.ok(linked(relations).has(id), `${id} lost its last link`);
assert.deepEqual([...assessments.keys()].sort(), relations.map((r) => r.id));
const validators = createValidators(path("../../../schemas"));
for (const [schema, list] of [["relation", relations], ["model-assessment", [...assessments.values()]]]) {
  const valid = validators(schema);
  for (const item of list) assert.ok(valid(item), `${schema} ${item.id ?? item.relationId}: ${describeErrors(valid.errors).join("; ")}`);
}
const outcome = {
  cases: caseOf.size, secondVote: second.rows.length, kept: result.filter((r) => r.kind === "check_link" && r.result === "keep" && !removedByCorrection.has(r.case)).length,
  unsettled: dissent.filter((d) => !d.settled).length, added: done.added.length, withheld: done.withheld.length, replaced: done.replaced.length,
  retyped: done.retyped.length, removed: done.removed.length, periods: done.periods.length, quotes: done.quotes.length,
  exceptions: done.exceptions.length, controls: controls.length, triggers: triggers.length, relations: relations.length,
};
assert.deepEqual(outcome, {
  cases: 116, secondVote: 24, kept: 40, unsettled: 5, added: 24, withheld: 5, replaced: 2, retyped: 2, removed: 21, periods: 2, quotes: 1,
  exceptions: 30, controls: 5, triggers: 63, relations: 838,
});

// ---------------------------------------------------------------- Files
const expertStatus = relations.map((r) => {
  const t = tallyRelation({ ...r, evidence: r.evidence.map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })) }, [], {}, DRAFT_VOTING_POLICY);
  assert.equal(t.status, "offen");
  return { relationId: r.id, relationDigest: t.relationDigest, status: t.status };
});
const earlier = new Map(earlierRows.map((r) => [r.id, JSON.stringify(r)]));
const diff = {
  from, to: release,
  added: relations.filter((r) => !earlier.has(r.id)).map((r) => r.id),
  removed: [...earlier.keys()].filter((id) => !rows.has(id)).sort(),
  // Every kept relation whose content changed.
  changed: relations.filter((r) => earlier.has(r.id) && earlier.get(r.id) !== JSON.stringify(r)).map((r) => r.id),
};
Object.assign(review, {
  round: rule.round, date: knownAt, method: "data/reviews/release-0.8.0/README.md", statements: [...statements.values()].sort(by("relationId")),
  roundTwelve: { rule, secondRule, reviewers, outcome, decisions, controlsAccepted: first.reviewers, applied: done, entries: result, dissent, corrections },
});
const count = (p) => relations.filter((r) => r.p === p).length;
const files = Object.fromEntries(["concepts.json", "norms.json", "sources.json", "experts.json", "expert-votes.json", "RIGHTS.md"].map((f) => [f, base(f)]));
Object.assign(files, {
  "relations.json": json(relations),
  "model-assessments.json": json([...assessments.values()].sort(by("relationId"))),
  "expert-status.json": json(expertStatus),
  "review.json": json(review),
  // Same provisions, so the markers of 0.7.0 hold.
  "eli-markers.json": json({ ...JSON.parse(base("eli-markers.json")), release }),
  [`diff-from-${from}.json`]: json(diff),
  "CHANGELOG.md": [
    `# Release ${release}`, "", `Datenstand ${knownAt} · Grundlage ${from}`, "",
    `- ${concepts.size} Begriffe, ${manifest.counts.norms} Normen und ${relations.length} Verbindungen (${count("governed_by")} \`governed_by\`, ${count("related_to")} \`related_to\`, ${count("requires")} \`requires\`, ${count("triggers")} \`triggers\`). Begriffe und Normen sind unverändert.`,
    `- **Runde 12:** informierte Prüfung aller 63 \`triggers\`-Verbindungen und von 52 Fällen für neue, dazu eine Nachabstimmung über 24 Fälle. Gezählt sind je Durchgang eine Stimme von Google und eine von OpenAI. ${outcome.added} Verbindungen kommen dazu (eine davon \`evidence_for\`), ${outcome.removed} entfallen. ${outcome.replaced} neue ersetzen ein \`related_to\` zwischen denselben Begriffen. Kein Prüfer nahm einen der ${outcome.controls} Kontrollfälle an.`,
    `- **Entscheidungen und Vorabprüfung vor Veröffentlichung:** ${outcome.retyped} Verbindungen werden \`related_to\`, ${outcome.withheld} angenommene sind zurückgestellt (R12-B06, B37, B47, B26, B44), 1 abgelaufene Verbindung mit widersprüchlichem Zitat entfällt (R12-A32), und 4 einstimmig angenommene Verbindungen dürfen denselben Satz wie \`requires\` in der Gegenrichtung tragen. Das sind keine Abstimmungsergebnisse.`,
    `- **Nicht geklärt:** ${outcome.unsettled} der ${outcome.kept} behaltenen \`triggers\` sind auch nach der Nachabstimmung strittig. Bei ${dissent.length} nennt die Modellangabe unter \`later\`, wie viele gezählte Stimmen sie behalten wollten.`,
    `- **Zeiträume und Belege:** ${outcome.periods} Verbindungen bekommen einen Zeitraum, ${outcome.quotes} ein neues Zitat. Bei ${outcome.exceptions} Verbindungen steht jede Ausnahme oder entsprechende Anwendung als eigener Beleg mit Zitat.`,
    "- **Neu in `review.json`:** Zu jeder `triggers`-Verbindung steht, wie die Folge eintritt (`effect`) und was sie in Gang setzt (`start`). `null` heißt: Die Prüfer waren sich nicht einig.",
    "- **Offen:** `roundTwelve.corrections.open` in `review.json`.",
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
console.log(outcome, Object.fromEntries(["added", "removed", "changed"].map((k) => [k, diff[k].length])));
