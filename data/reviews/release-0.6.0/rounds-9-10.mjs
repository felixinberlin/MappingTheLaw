// SPDX-License-Identifier: Apache-2.0
// Rounds 9 and 10 (informed reviews): recount the original vote files with the rules fixed beforehand, then apply
// what passed. Used by build.mjs; reads only data/reviews/round-9 and round-10.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { lawUrl, parseNormTitle, releaseRelationId } from "@mappingthelaw/core";
import { containsQuote } from "@mappingthelaw/gii";
import { quoteOf } from "./corrections.mjs";
import { checkQuote, resolveCitation } from "../../../scripts/lib/statutes.mjs";

const folder = (path) => new URL(`../${path}/`, import.meta.url);
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const json = (path) => JSON.parse(read(path));
const sha = (text) => createHash("sha256").update(text).digest("hex");
const clone = (x) => JSON.parse(JSON.stringify(x));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Laws saved after the main archive; everything else has the archive's date. */
const ARCHIVE_DATE = "2026-12-02";
export const LATER_ARCHIVES = { BEEG: "2026-12-22" };
const retrieved = (fundstelle) => LATER_ARCHIVES[parseNormTitle(fundstelle)[0].law] ?? ARCHIVE_DATE;
const url = (fundstelle) => lawUrl(parseNormTitle(fundstelle)[0]);

// ---------------------------------------------------------------- Votes

/** Reads the vote files of one case file. Every answer must be complete and quote the statute verbatim. */
function readVotes(laws, { cases, votes, digest }, pickOf) {
  const text = read(cases);
  assert.equal(sha(text), digest, `${cases} changed since the rule was fixed`);
  const items = new Map(JSON.parse(text).map((c) => [c.case, c]));
  const answers = [];
  for (const file of readdirSync(folder(votes)).filter((f) => f.endsWith(".json")).sort()) {
    const vote = json(`${votes}/${file}`);
    assert.equal(vote.casesSha256, digest, `${file}: votes on other cases`);
    assert.deepEqual(vote.answers.map((a) => a.case).sort(), [...items.keys()].sort(), `${file}: missing, unknown or double case`);
    for (const a of vote.answers) {
      if (a.decision !== "offen") {
        const quote = (a.fragment ?? "").trim();
        assert.ok(quote.split(/\s+/).length >= 4 && !/…|\.\.\./.test(quote), `${file} ${a.case}: quote too short or with ellipsis`);
        assert.ok(resolveCitation(laws, a.fundstelle).every((r) => r.status === "ok"), `${file} ${a.case}: ${a.fundstelle}`);
        const match = checkQuote(laws, a.fundstelle, quote);
        assert.ok(match.ok, `${file} ${a.case} (${a.fundstelle}): ${match.reason ?? "quote not found"}`);
      }
      answers.push({ case: a.case, reviewer: vote.reviewer, provider: vote.provider, pick: pickOf(items.get(a.case), a), answer: a });
    }
  }
  return { items, answers };
}

/** The change that every counted provider supports, with at most one counted reviewer against it; otherwise null. */
function decide(rule, votes, isChange) {
  const counted = votes.filter((v) => rule.countedProviders.includes(v.provider));
  for (const pick of new Set(counted.map((v) => v.pick).filter(isChange))) {
    const yes = counted.filter((v) => v.pick === pick);
    if (rule.countedProviders.every((p) => yes.some((v) => v.provider === p)) && counted.length - yes.length <= 1) return pick;
  }
  return null;
}

const listed = (votes) => votes.map(({ reviewer, provider, answer }) => ({ reviewer, provider, decision: answer.decision }));

const DATE = /^\d{4}-\d\d-\d\d$/;
/** A period as text, so that two periods can be compared. */
function periodKey(a) {
  if (a?.mode === "atemporal" || a?.mode === "unspecified") return a.mode;
  if (a?.mode === "open_ended" && DATE.test(a.from)) return `open_ended|${a.from}`;
  assert.ok(a?.mode === "bounded" && DATE.test(a.from) && DATE.test(a.until) && a.from <= a.until, `Malformed period ${JSON.stringify(a)}`);
  return `bounded|${a.from}|${a.until}`;
}
function toPeriod(key) {
  const [mode, from, until] = key.split("|");
  return { mode, ...(from ? { from } : {}), ...(until ? { until } : {}) };
}
/** For a new link: the period both providers name, else "unspecified". */
function agreedPeriod(rule, periods) {
  const counted = periods.filter((p) => rule.countedProviders.includes(p.provider));
  const key = [...new Set(counted.map((p) => p.key))]
    .find((k) => rule.countedProviders.every((x) => counted.some((p) => p.key === k && p.provider === x)));
  return key ? toPeriod(key) : { mode: "unspecified" };
}

// ---------------------------------------------------------------- Round 9

export function countRound9(laws) {
  const rule = json("round-9/rule.json");
  const { items, answers } = readVotes(laws, { cases: "round-9/cases.json", votes: "round-9/votes", digest: rule.casesSha256 }, (c, a) => {
    const remove = [...(a.remove ?? [])].sort();
    const specific = c.moreSpecificLinks.map((l) => l.relationId);
    const fits = {
      remove_broad: same(remove, [c.broadLink.relationId]),
      remove_specific: remove.length > 0 && remove.every((id) => specific.includes(id)),
      keep_both: remove.length === 0,
      offen: remove.length === 0,
    }[a.decision];
    assert.ok(fits, `${a.case}: decision ${a.decision} does not fit the links to remove`);
    return remove.length ? `${a.decision}:${remove.join()}` : a.decision;
  });
  const rows = [...items.values()].map((c) => {
    const votes = answers.filter((v) => v.case === c.case);
    const pick = decide(rule, votes, (p) => p.startsWith("remove"));
    return {
      case: c.case, concept: c.concept.id, broad: c.broadLink.fundstelle, specific: c.moreSpecificLinks.map((l) => l.fundstelle),
      result: pick ? pick.split(":")[0] : "keep", remove: pick ? pick.slice(pick.indexOf(":") + 1).split(",") : [], votes: listed(votes),
    };
  });
  return { rule, reviewers: reviewersOf(answers), rows };
}

const reviewersOf = (answers) => [...new Map(answers.map(({ reviewer, provider }) => [reviewer, { reviewer, provider }])).values()];

// ---------------------------------------------------------------- Round 10

const ALLOWED = {
  add_link: ["adopt"], validity: ["adopt", "other"], period: ["adopt", "other"], overlap: ["remove"], definition: ["adopt", "fix"],
};

function pickRound10(c, a) {
  assert.ok([...ALLOWED[c.kind], "keep", "offen"].includes(a.decision), `${a.case}: decision ${a.decision}`);
  if (["keep", "offen"].includes(a.decision)) return a.decision;
  if (c.kind === "period") {
    const key = periodKey((a.decision === "adopt" ? c.proposal : a).applicability);
    return key === periodKey(c.link.applicability) ? "keep" : key;
  }
  if (c.kind === "validity") {
    const { from, until } = (a.decision === "adopt" ? c.proposal : a).validity;
    return `${from ?? ""}|${until ?? ""}`;
  }
  if (c.kind === "overlap") {
    const ids = [c.broadLink, ...c.specificLinks].map((l) => l.relationId);
    const remove = [...new Set(a.remove)].sort();
    assert.ok(remove.length > 0 && remove.length < ids.length && remove.every((id) => ids.includes(id)), `${a.case}: links to remove`);
    return remove.join();
  }
  if (a.decision === "fix") assert.ok(a.definition?.trim(), `${a.case}: correction without a text`);
  return a.decision;
}

/** Each link offered next to a definition is counted on its own, whatever happens to the definition. */
function offeredLinks(rule, c, votes) {
  return c.linkOffers.flatMap((offer) => {
    const picks = votes.map((v) => {
      const link = (v.answer.addLinks ?? []).find((l) => l.fundstelle === offer.fundstelle);
      return { provider: v.provider, pick: link ? "adopt" : "keep", key: link ? periodKey(link.applicability) : null };
    });
    if (!decide(rule, picks, (p) => p === "adopt")) return [];
    const yes = picks.filter((p) => p.pick === "adopt");
    return [{
      relationId: offer.relationId, norm: offer.norm, fundstelle: offer.fundstelle, applicability: agreedPeriod(rule, yes),
      agree: yes.length, reject: picks.length - yes.length,
    }];
  });
}

export function countRound10(laws) {
  const rule = json("round-10/rule.json");
  const rows = [];
  const reviewers = [];
  for (const part of ["a", "b"]) {
    const { items, answers } = readVotes(
      laws, { cases: `round-10/cases-${part}.json`, votes: `round-10/votes-${part}`, digest: rule.casesSha256[part] }, pickRound10,
    );
    reviewers.push(...reviewersOf(answers).map((r) => ({ part, ...r })));
    for (const c of items.values()) {
      const votes = answers.filter((v) => v.case === c.case);
      for (const v of votes) {
        for (const l of v.answer.addLinks ?? []) assert.ok(c.linkOffers.some((o) => o.fundstelle === l.fundstelle), `${c.case}: ${l.fundstelle} was not offered`);
      }
      // A correction ("fix") is not an adoption, even when both reviewers correct: their texts differ.
      const pick = decide(rule, votes, (p) => !["keep", "offen", "fix"].includes(p));
      const row = { case: c.case, kind: c.kind, concept: c.concept.id, result: pick ? "change" : "keep", votes: listed(votes) };
      if (c.kind === "definition") {
        row.corrections = votes.filter((v) => v.pick === "fix").length;
        row.addLinks = offeredLinks(rule, c, votes);
      } else if (pick && c.kind === "add_link") {
        const yes = votes.filter((v) => v.pick === "adopt");
        const { relationId, norm, fundstelle } = c.proposal;
        row.addLinks = [{
          relationId, norm, fundstelle, agree: yes.length, reject: votes.filter((v) => v.pick === "keep").length,
          applicability: agreedPeriod(rule, yes.map((v) => ({ provider: v.provider, key: periodKey(v.answer.applicability) }))),
        }];
      } else if (pick && c.kind === "period") {
        Object.assign(row, {
          relationId: c.link.relationId, fundstelle: c.link.fundstelle, before: c.link.applicability, applicability: toPeriod(pick),
          agree: votes.filter((v) => v.pick === pick).length, reject: votes.filter((v) => ![pick, "offen"].includes(v.pick)).length,
        });
      } else if (pick && c.kind === "validity") {
        const [from, until] = pick.split("|");
        row.validity = { from: from || null, until: until || null };
      } else if (pick && c.kind === "overlap") {
        row.remove = pick.split(",");
        row.onlyIf = [...new Set(votes.filter((v) => v.pick === pick).flatMap((v) => v.answer.onlyIf ?? []))];
      }
      rows.push(row);
    }
  }
  // A removal that relies on a proposed precise link is made only if that link was adopted.
  for (const row of rows.filter((r) => r.onlyIf?.length)) {
    if (row.onlyIf.some((id) => rows.find((r) => r.case === id)?.result !== "change")) {
      row.result = "keep";
      delete row.remove;
    }
  }
  return { rule, reviewers, rows };
}

// ---------------------------------------------------------------- Apply

/** Does a link to provision `a` also cover the quoted place `b`? */
function covers(a, b) {
  const places = parseNormTitle(b);
  return places.length > 0 && places.every((q) => parseNormTitle(a).some((x) => x.law === q.law && x.paragraph === q.paragraph
    && (!x.absatz || (x.absatz === q.absatz && (!x.satz || x.satz === q.satz)))));
}
/** Does this evidence already show the quote of `e`, at the same place or at one inside or around it? */
function shows(y, e) {
  if (y.note === e.note && y.fundstelle === e.fundstelle) return true;
  const [mine, other] = [quoteOf(y), quoteOf(e)];
  if (!other) return y.fundstelle === e.fundstelle;
  return mine !== null && (covers(y.fundstelle, e.fundstelle) || covers(e.fundstelle, y.fundstelle)) && containsQuote(mine, other);
}
const later = (a, b) => (!a ? b : !b ? a : a > b ? a : b);
const earlier = (a, b) => (!a ? b : !b ? a : a < b ? a : b);

/**
 * Changes the maps `concepts`, `norms`, `rows` (relations) and `assessments` in place; returns what was done.
 * Order: removals of round 9, the maintenance decision on § 24 SGB X, additions, removals and periods of round 10.
 */
export function applyRounds(laws, { concepts, norms, rows, assessments }, round9, round10) {
  const before = { concepts: clone([...concepts]), rows: new Map(clone([...rows])) };
  const conceptBefore = new Map(before.concepts);
  const newNorms = new Map(json("round-10/new-norms.json").map((n) => [n.key, n]));
  const decision = json("round-10/decisions.json").decisions[0];
  const cases = new Map(["a", "b"].flatMap((p) => json(`round-10/cases-${p}.json`)).map((c) => [c.case, c]));
  const fundstelle = (relation) => norms.get(relation.o.slice(5)).fundstelle;
  const done = { added: [], removed: [], repointed: [], periods: [], fitted: [], concepts: [], addedNorms: [], droppedNorms: [] };

  const remove = (id, reason) => {
    const relation = rows.get(id);
    assert.ok(relation, `${reason}: ${id} is already gone`);
    rows.delete(id);
    assessments.delete(id);
    done.removed.push({ relationId: id, s: relation.s, o: relation.o, reason, relation });
  };
  const add = (row, link, quote) => {
    const key = link.norm.slice(5);
    const s = `concept:${row.concept}`;
    if (!norms.has(key)) {
      const n = newNorms.get(key);
      assert.ok(n && checkQuote(laws, n.fundstelle, n.quote).ok, `New provision ${key}`);
      norms.set(key, {
        key, fundstelle: n.fundstelle, ...(n.title ? { title: n.title } : {}), url: url(n.fundstelle),
        quellenstand: retrieved(n.fundstelle), quote: n.quote, eli: "unresolved",
      });
      done.addedNorms.push(key);
    }
    assert.ok(!rows.has(link.relationId), `${row.case}: the link exists`);
    assert.equal(link.relationId, releaseRelationId(s, "governed_by", link.norm), row.case);
    assert.ok(checkQuote(laws, link.fundstelle, quote).ok, `${row.case}: ${link.fundstelle}`);
    rows.set(link.relationId, {
      id: link.relationId, s, p: "governed_by", o: link.norm, applicability: link.applicability, origin: "authored",
      evidence: [{ kind: "authored", fundstelle: link.fundstelle, quellenstand: retrieved(link.fundstelle), url: url(link.fundstelle), note: `„${quote}“` }],
      evidenceStatus: "ausstehend",
    });
    assessments.set(link.relationId, assessment(link.relationId, row.votes.length, link));
    done.added.push({ case: row.case, ...link });
  };

  const assessment = (relationId, asked, { agree, reject }) => ({
    relationId, profile: `Informierte Prüfung Runde 10 (${asked} Modelle, 2 Anbieter)`, round: "pruefrunde-10",
    asked, answered: agree + reject, agree, carried: 0, reject, counterProposal: 0, agreement: reject ? "disputed" : "agreed",
  });

  for (const row of round9.rows) for (const id of row.remove) remove(id, row.case);

  // § 24 Abs. 1 SGB X has one sentence: keep the paragraph, drop its double, keep all quotes.
  const linkTo = (concept, norm) => releaseRelationId(`concept:${concept}`, "governed_by", `norm:${norm}`);
  const reason = `Entscheidung ${decision.dropNorm}`;
  for (const concept of decision.removeLinks) {
    const kept = rows.get(linkTo(concept, decision.keepNorm));
    for (const e of rows.get(linkTo(concept, decision.dropNorm)).evidence) {
      if (!kept.evidence.some((y) => shows(y, e))) kept.evidence.push(clone(e));
    }
    remove(linkTo(concept, decision.dropNorm), reason);
  }
  {
    const from = linkTo(decision.repointLink, decision.dropNorm);
    const to = linkTo(decision.repointLink, decision.keepNorm);
    const relation = clone(rows.get(from));
    const assessment = assessments.get(from);
    remove(from, reason);
    assert.ok(!rows.has(to));
    rows.set(to, { ...relation, id: to, o: `norm:${decision.keepNorm}` });
    assessments.set(to, { ...assessment, relationId: to });
    done.repointed.push({ from, to });
  }
  assert.ok(![...rows.values()].some((r) => r.o === `norm:${decision.dropNorm}`));
  norms.delete(decision.dropNorm);
  done.droppedNorms.push(decision.dropNorm);

  for (const row of round10.rows) {
    const c = cases.get(row.case);
    for (const link of row.addLinks ?? []) {
      add(row, link, c.kind === "add_link" ? c.proposal.quote : c.linkOffers.find((o) => o.relationId === link.relationId).quote);
    }
    if (row.result !== "change" || !["validity", "definition"].includes(c.kind)) continue;
    const concept = concepts.get(row.concept);
    const next = c.kind === "validity" ? { validity: row.validity }
      : { definition: c.proposal.definition, ...(c.proposal.label ? { label: c.proposal.label } : {}) };
    const changed = Object.keys(next).filter((k) => !same(concept[k], next[k]));
    done.concepts.push({ case: row.case, conceptId: row.concept, changed, before: Object.fromEntries(changed.map((k) => [k, concept[k]])) });
    Object.assign(concept, next);
  }
  for (const row of round10.rows.filter((r) => r.kind === "overlap" && r.remove)) for (const id of row.remove) remove(id, row.case);
  for (const row of round10.rows.filter((r) => r.kind === "period" && r.result === "change")) {
    const relation = rows.get(row.relationId);
    if (!relation) continue; // removed above
    relation.applicability = row.applicability;
    // Earlier votes judged the old period, so only the votes on the new one count; the old counts stay in the record.
    const { asked, answered, agree, reject } = assessments.get(row.relationId);
    assessments.set(row.relationId, assessment(row.relationId, row.votes.length, row));
    done.periods.push({
      case: row.case, relationId: row.relationId, before: row.before, applicability: row.applicability,
      earlierAssessment: { asked, answered, agree, reject },
    });
  }

  // A changed period stays inside the dates of its concepts.
  for (const relation of rows.values()) {
    for (const end of [relation.s, relation.o].filter((x) => x.startsWith("concept:"))) {
      const { validity } = concepts.get(end.slice(8));
      const a = relation.applicability;
      if (!validity || !["open_ended", "bounded"].includes(a.mode)) continue;
      const touched = !same(validity, conceptBefore.get(end.slice(8)).validity) || !same(a, before.rows.get(relation.id)?.applicability);
      const from = later(a.from, validity.from);
      const until = earlier(a.until, validity.until);
      if (!touched || (from === a.from && (until ?? undefined) === a.until)) continue;
      assert.ok(!until || from <= until, `No common period: ${relation.s} ${relation.p} ${relation.o}`);
      relation.applicability = until ? { mode: "bounded", from, until } : { mode: "open_ended", from };
      done.fitted.push({ relationId: relation.id, before: a, applicability: relation.applicability });
    }
  }

  // Quotes of removed links move to the most precise remaining link that covers them; none may get lost.
  for (const gone of done.removed) {
    const links = [...rows.values()].filter((r) => r.s === gone.s && r.p === "governed_by");
    assert.ok(links.length > 0, `${gone.s} lost its last provision`);
    for (const e of gone.relation.evidence) {
      if (links.some((r) => r.evidence.some((y) => shows(y, e)))) continue;
      const target = links.filter((r) => covers(fundstelle(r), e.fundstelle)).sort((a, b) => fundstelle(b).length - fundstelle(a).length)[0];
      assert.ok(target, `No link left for the quote ${e.fundstelle} of ${gone.s}`);
      target.evidence.push(clone(e));
    }
  }
  return done;
}
