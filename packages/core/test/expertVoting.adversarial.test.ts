// SPDX-License-Identifier: Apache-2.0
// Attempts to break the expert vote rules: votes must never vanish silently,
// legal wording must not count as case data, personal data must.
import { describe, expect, it } from "vitest";
import {
  tallyRelation,
  validateVote,
  type ExpertProfile,
  type ExpertVote,
  type OrderedExpertVote,
  type VoteRelation,
} from "../src/index.js";
import { relationDigest } from "../src/voting/relationDigest.js";

const relation: VoteRelation = {
  id: "rel:test",
  s: "A",
  p: "requires",
  o: "B",
  applicability: { mode: "atemporal" },
  evidence: [{ fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23" }],
};
const digest = relationDigest(relation);
const experts: Record<string, ExpertProfile> = {
  "exp-a": { id: "exp-a", role: "sozialberatung", verified: true },
  "exp-b": { id: "exp-b", role: "anwaltschaft", verified: true },
};
let n = 0;
const vote = (expertId: string, extra: Partial<ExpertVote> = {}): OrderedExpertVote => ({
  order: ++n,
  vote: {
    id: `vote-${n}`,
    relationId: relation.id,
    relationDigest: digest,
    expertId,
    choice: "zustimmen",
    statement: "allgemeine-einschaetzung-v1",
    ...extra,
  },
});
const comment = (text: string) => validateVote({ choice: "zustimmen", comment: text }, relation);

describe("votes never vanish silently", () => {
  it("reports a vote from an expert who is not in the register", () => {
    const tally = tallyRelation(relation, [vote("exp-a"), vote("exp-ghost")], experts);
    expect(tally.invalid).toEqual([{ voteId: "vote-" + n, problems: ["unknown_expert"] }]);
    expect(tally.counted).toBe(1);
  });
});

describe("legal wording is not case data", () => {
  it.each([
    "Ein Arbeitsweg 2,5 Stunden täglich ist nach § 140 SGB III zumutbar.",
    "Der Rechtsweg 2. Instanz führt zum Landessozialgericht.",
    "Fahrtweg 10 km gilt nach den fachlichen Weisungen als zumutbar.",
    "Nach § 66 Abs. 3 SGB I ist ein schriftlicher Hinweis nötig, Stand 2026-11-23.",
  ])("accepts: %s", (text) => {
    expect(comment(text)).not.toContain("case_data_suspected");
  });
});

describe("personal data is caught", () => {
  it.each([
    ["street and house number", "Wohnt in der Musterstraße 12."],
    ["abbreviated street", "Hauptstr. 5a, Hinterhaus"],
    ["mobile number", ["Rückruf unter 0176", "1234567"].join(" ")],
    ["international number", ["Telefon +49", "30", "1234567"].join(" ")],
    ["date of birth", ["geboren am", "1.2.1980"].join(" ")],
    ["customer number", ["Kundennummer:", "123D456789"].join(" ")],
  ])("flags %s", (_, text) => {
    expect(comment(text)).toContain("case_data_suspected");
  });
});
