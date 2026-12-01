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
    "BSG, Urteil vom 14.5.2020, B 14 AS 28/19 R, Rn. 12",
    "BVerfG, 1 BvL 7/16, ECLI:DE:BVerfG:2019:ls20191105.1bvl000716",
    "ECLI:DE:BSG:2020:140520UB14AS2819R0",
    "eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu",
    "BGBl. 2025 I Nr. 355, BT-Drs. 20/3873, Richtlinie 2014/24/EU",
    "FIM-Leistung 99107066017000, Codeliste 20260703",
    "https://www.gesetze-im-internet.de/sgb_2/__41a.html",
    "Geltung 2026/2027, Bescheid für 01/2026 bis 06/2026",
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
    ["BG number", "Siehe 12345BG1234567."],
    ["BG number in small letters", ["12345", "bg", "1234567"].join("")],
    ["BG number with spaces", ["12345", "BG", "1234567"].join(" ")],
    ["BG number with slashes", "Zeichen 12345//1234567"],
    ["municipal BG number", "Zeichen 123456/1234567"],
    ["German IBAN", ["DE00", "0000", "0000", "0000", "0000", "00"].join("")],
    ["German IBAN with spaces", ["DE00", "0000", "0000", "0000", "0000", "00"].join(" ")],
    ["IBAN from another country", ["AT00", "0000", "0000", "0000", "0000"].join("")],
    ["IBAN in small letters", ["at00", "0000", "0000", "0000", "0000"].join("")],
  ])("flags %s", (_, text) => {
    expect(comment(text)).toContain("case_data_suspected");
  });
});
