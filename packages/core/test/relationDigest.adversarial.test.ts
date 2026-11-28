// SPDX-License-Identifier: Apache-2.0
// Attempts to break relationDigest: a digest must change exactly when what an
// expert judged changes, and never for presentation noise.
import { describe, expect, it } from "vitest";
import { relationDigest, type VoteRelation } from "../src/voting/relationDigest.js";

const base: VoteRelation = {
  id: "r",
  s: "DEC_REFUSAL_SGBI_66",
  p: "requires",
  o: "CONCEPT_HINWEIS",
  applicability: { mode: "open_ended", from: "1976-01-01" },
  evidence: [
    { fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23" },
    { fundstelle: "§ 60 Abs. 1 SGB I", quellenstand: "2026-11-22" },
  ],
};
const d = relationDigest;

describe("relationDigest ignores presentation noise", () => {
  it("does not depend on the order of the citations", () => {
    expect(d({ ...base, evidence: [...base.evidence].reverse() })).toBe(d(base));
  });

  it("treats a missing and a null date as the same", () => {
    const atemporal: VoteRelation = { ...base, applicability: { mode: "atemporal" } };
    expect(d({ ...atemporal, applicability: { mode: "atemporal", from: null, until: null } })).toBe(d(atemporal));
  });

  it("treats a non-breaking space and repeated spaces like a single space", () => {
    const nbsp = { ...base, evidence: [{ fundstelle: "§ 66  Abs. 3 SGB I", quellenstand: "2026-11-23" }, base.evidence[1]!] };
    expect(d(nbsp)).toBe(d(base));
  });

  it("treats decomposed and composed umlauts the same", () => {
    const withUmlaut = { ...base, scope: "nur für Mitwirkung" };
    const decomposed = { ...base, scope: "nur für Mitwirkung" };
    expect(d(decomposed)).toBe(d(withUmlaut));
  });

  it("ignores an empty scope", () => {
    expect(d({ ...base, scope: "" })).toBe(d(base));
  });

  it("ignores the same citation listed twice", () => {
    expect(d({ ...base, evidence: [...base.evidence, base.evidence[0]!] })).toBe(d(base));
  });
});

describe("relationDigest still changes for every real change", () => {
  it.each([
    ["relation type", { p: "triggers" }],
    ["object", { o: "OTHER" }],
    ["start date", { applicability: { mode: "open_ended", from: "2023-01-01" } }],
    ["scope", { scope: "nur nach schriftlichem Hinweis" }],
    ["citation text", { evidence: [{ fundstelle: "§ 66 Abs. 1 SGB I", quellenstand: "2026-11-23" }, base.evidence[1]!] }],
    ["source date", { evidence: [{ fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2027-01-01" }, base.evidence[1]!] }],
    ["a removed citation", { evidence: [base.evidence[0]!] }],
  ] as const)("changes when the %s changes", (_, change) => {
    expect(d({ ...base, ...change } as VoteRelation)).not.toBe(d(base));
  });
});
