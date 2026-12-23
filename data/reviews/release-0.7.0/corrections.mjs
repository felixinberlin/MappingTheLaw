// SPDX-License-Identifier: Apache-2.0
// Corrections made after round 11 and before publication: corrections.json lists every one with its reason.
// They are maintenance, not votes. Votes, periods and definitions stay as they are.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export const corrections = JSON.parse(readFileSync(new URL("corrections.json", import.meta.url), "utf8"));

/** Changes `rows`, `assessments` and `statements` in place. `idOf` maps a case to its relation, `cite` builds a checked citation. */
export function applyCorrections({ rows, assessments, statements }, { idOf, cite }) {
  const done = { withheld: [], evidence: [] };
  for (const { case: key } of corrections.withheld) {
    const relationId = idOf(key);
    assert.ok(rows.delete(relationId), `${key}: nothing to withhold`);
    assessments.delete(relationId);
    statements.delete(relationId);
    done.withheld.push({ case: key, relationId });
  }
  for (const { cases, replace = [], add = [], comments = [] } of corrections.evidence) for (const key of cases) {
    const relation = rows.get(idOf(key));
    for (const place of replace) {
      const kept = relation.evidence.filter((e) => e.fundstelle !== place);
      assert.equal(kept.length, relation.evidence.length - 1, `${key}: ${place}`);
      relation.evidence = kept;
    }
    for (const { fundstelle, comment } of comments) {
      const found = relation.evidence.filter((e) => e.fundstelle === fundstelle && e.note);
      assert.equal(found.length, 1, `${key}: ${fundstelle}`);
      found[0].note += ` — ${comment}`;
    }
    // Quotes that carry the link stand before citations without a quote and before exceptions.
    const fresh = add.map(cite);
    const last = relation.evidence.findLastIndex((e) => e.note?.startsWith("„"));
    relation.evidence.splice(last + 1, 0, ...fresh.filter((e) => e.note.startsWith("„")));
    relation.evidence.push(...fresh.filter((e) => !e.note.startsWith("„")));
    done.evidence.push({ case: key, relationId: relation.id });
  }
  for (const { case: key, note } of corrections.supersededChecks) {
    const { secondCheck } = statements.get(idOf(key));
    assert.ok(secondCheck, `${key}: no earlier check`);
    secondCheck.superseded = { date: corrections.date, note };
  }
  return done;
}
