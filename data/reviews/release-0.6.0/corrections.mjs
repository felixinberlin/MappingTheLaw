// SPDX-License-Identifier: Apache-2.0
// Corrections made after the last round and before publication: corrections.json lists every one with its reason.
// They are maintenance, not votes. A link whose period changes without a vote loses its model count.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lawUrl, parseNormTitle } from "@mappingthelaw/core";
import { containsQuote, findAbsatz, findNorm } from "@mappingthelaw/gii";
import { checkQuote } from "../../../scripts/lib/statutes.mjs";

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
export const corrections = json("corrections.json");

export const quoteOf = (e) => /^„([\s\S]*?)“/.exec(e.note ?? "")?.[1] ?? null;

/** Model count of a link whose period no model has judged. */
const unassessed = (relationId) => ({
  relationId, profile: "Zeitraum nach der Abstimmung angepasst, noch nicht bewertet", round: `korrektur-${corrections.date}`,
  asked: 0, answered: 0, agree: 0, carried: 0, reject: 0, counterProposal: 0, agreement: "unknown",
});

/** Moves a citation to the sentence that holds its quote, if the quote stands in exactly one other sentence. */
function sentenceOf(laws, { fundstelle, note }) {
  const quote = quoteOf({ note });
  const [address, ...more] = parseNormTitle(fundstelle);
  if (!quote || more.length || !address?.satz || !laws.has(address.law)) return null;
  const match = checkQuote(laws, fundstelle, quote);
  if (!match.ok || match.matchedAddresses[0].satz) return null;
  const { sentences } = findAbsatz(findNorm(laws.get(address.law).law, address.paragraph), address.absatz ?? null);
  const hits = sentences.flatMap((s, i) => (containsQuote(s, quote) ? [i + 1] : []));
  return hits.length === 1 ? fundstelle.replace(`Satz ${address.satz}`, `Satz ${hits[0]}`) : null;
}

/** Changes `concepts`, `rows` and `assessments` in place; `fitted` are periods the build adjusted by itself. */
export function applyCorrections(laws, { concepts, norms, rows, assessments }, fitted) {
  const votes = new Map(json("../round-10/votes-b/gpt-6.3-astra.json").answers.map((a) => [a.case, a]));
  const done = { definitions: [], removed: [], periods: [], evidence: [], sentences: [] };

  for (const { conceptId, case: key, wording, definition, validity } of corrections.definitions) {
    const concept = concepts.get(conceptId);
    if (wording === "vote") assert.equal(definition, votes.get(key).definition, `${key}: not the text of the vote`);
    const next = { definition, ...(validity ? { validity } : {}) };
    const changed = Object.keys(next).filter((k) => JSON.stringify(concept[k]) !== JSON.stringify(next[k]));
    assert.ok(changed.includes("definition"), `${conceptId}: nothing to correct`);
    done.definitions.push({ ...(key ? { case: key } : {}), conceptId, changed, before: Object.fromEntries(changed.map((k) => [k, concept[k]])) });
    Object.assign(concept, next);
  }

  for (const { relationId } of corrections.dropLinks) {
    const { s } = rows.get(relationId);
    rows.delete(relationId);
    assessments.delete(relationId);
    assert.ok([...rows.values()].some((r) => r.s === s && r.p === "governed_by"), `${s} lost its last provision`);
    done.removed.push(relationId);
  }

  const reset = (relationId, before) => {
    const { asked, answered, agree, reject } = assessments.get(relationId);
    assessments.set(relationId, unassessed(relationId));
    done.periods.push({ relationId, before, applicability: rows.get(relationId).applicability, earlierAssessment: { asked, answered, agree, reject } });
  };
  for (const { relationId, applicability } of corrections.periods) {
    const relation = rows.get(relationId);
    const before = relation.applicability;
    relation.applicability = applicability;
    reset(relationId, before);
  }
  for (const { relationId, before } of fitted) reset(relationId, before);

  // Links to expired rules quote only words that stood in the old text as well.
  for (const { relationId, replace, quotes } of corrections.evidence) {
    const relation = rows.get(relationId);
    const kept = relation.evidence.filter((e) => !replace.some((place) => e.fundstelle.startsWith(place)) && !quotes.some((q) => q.fundstelle === e.fundstelle));
    const fresh = quotes.map(({ fundstelle, quote }) => {
      assert.ok(checkQuote(laws, fundstelle, quote).ok, `${relationId}: ${fundstelle}`);
      const note = fundstelle.startsWith("§ 86 ") ? `„${quote}“` : `„${quote}“ — ${corrections.evidenceNote}`;
      return { kind: "authored", fundstelle, url: lawUrl(parseNormTitle(fundstelle)[0]), quellenstand: "2026-12-02", note };
    });
    relation.evidence = [...fresh, ...kept];
    done.evidence.push(relationId);
  }

  for (const relation of rows.values()) {
    for (const e of relation.evidence) {
      const fundstelle = sentenceOf(laws, e);
      if (!fundstelle) continue;
      done.sentences.push({ relationId: relation.id, before: e.fundstelle, fundstelle });
      e.fundstelle = fundstelle;
    }
  }
  for (const n of norms.values()) assert.equal(n.quote ? sentenceOf(laws, { fundstelle: n.fundstelle, note: `„${n.quote}“` }) : null, null, n.key);
  return done;
}
