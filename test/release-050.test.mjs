// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { releaseRelationId } from "@mappingthelaw/core";
import review from "../data/releases/0.5.0/review.json";
import relations from "../data/releases/0.5.0/relations.json";
import statuses from "../data/releases/0.5.0/expert-status.json";
import assessments from "../data/releases/0.5.0/model-assessments.json";
import diff from "../data/releases/0.5.0/diff-from-0.4.0.json";
import base from "../data/releases/0.4.0/relations.json";
import blind from "../data/reviews/release-0.5.0/blind.json";

it("publishes only the proposals selected in the blind comparison", () => {
  const { entries, packetSha256 } = review.roundSix;
  expect(packetSha256).toBe(blind.packetSha256);
  expect(entries.map(e => e.secondCheck.case)).toEqual(blind.answers.map(a => a.case));
  expect(entries.filter(e => !e.adopted).map(e => e.key)).toEqual(["r6:urkunden", "r6:direktzahlung"]);
  const byId = new Map(relations.map(r => [r.id, r]));
  expect(byId.size).toBe(730);
  expect(relations.filter(r => r.p === "related_to")).toHaveLength(136);
  for (const [i, e] of entries.entries()) {
    const { s, p, o } = e.proposal;
    const id = releaseRelationId(s, p, o);
    expect(e.secondCheck).toMatchObject(blind.answers[i]);
    expect(byId.has(id)).toBe(e.adopted);
    if (e.previousId) expect(byId.has(e.previousId)).toBe(!e.adopted);
    if (!e.adopted) continue;
    expect(byId.get(id)).toMatchObject(e.proposal);
    expect(assessments.find(a => a.relationId === id)).toMatchObject({ agree: 2, carried: 0, asked: 2 });
    expect(byId.get(id).evidence.some(x => x.note.includes(e.secondCheck.fragment))).toBe(true);
  }
  expect(diff.added).toEqual(entries.filter(e => e.adopted).map(e => e.relationId).sort());
  expect(diff.removed).toEqual(entries.filter(e => e.adopted && e.previousId).map(e => e.previousId).sort());
  expect(diff.changed).toEqual([]);
  for (const r of base) if (!diff.removed.includes(r.id)) expect(byId.get(r.id)).toEqual(r);
  expect(statuses.every(a => a.status === "offen")).toBe(true);
});
