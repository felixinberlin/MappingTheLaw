// SPDX-License-Identifier: Apache-2.0
// The exchange schemas against the shapes of the real graph and the rules for
// citations: an empty citation list only while the check is pending, and a
// checked status only with a checked citation.
import { describe, expect, it } from "vitest";
import { createValidators } from "../scripts/schema-validator.mjs";

const validator = createValidators(new URL("../schemas", import.meta.url).pathname);
const valid = (name, value) => validator(name)(value);
const relation = (extra = {}) => ({
  id: `rel:sha256:${"a".repeat(64)}`,
  s: "concept:decision.versagung__ROW_270",
  p: "requires",
  o: "concept:procedure.mitwirkung.request__ROW_263",
  origin: "imported",
  applicability: { mode: "atemporal" },
  evidence: [],
  evidenceStatus: "ausstehend",
  ...extra,
});
const cited = { kind: "model_cited", fundstelle: "§ 66 Abs. 3 SGB I (Hinweis)", url: "https://www.gesetze-im-internet.de/sgb_1/__66.html", quellenstand: null };
const authored = { fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23" };

describe("relation citations", () => {
  it("allow an empty list only while the check is pending", () => {
    expect(valid("relation", relation())).toBe(true);
    expect(valid("relation", relation({ evidenceStatus: "geprueft" }))).toBe(false);
  });

  it("require a checked citation for the checked status", () => {
    expect(valid("relation", relation({ evidence: [cited], evidenceStatus: "geprueft" }))).toBe(false);
    expect(valid("relation", relation({ evidence: [cited, authored], evidenceStatus: "geprueft" }))).toBe(true);
    expect(valid("relation", relation({ evidence: [{ ...authored, kind: "authored" }], evidenceStatus: "geprueft" }))).toBe(true);
  });

  it("require an evidence status", () => {
    const { evidenceStatus: _status, ...withoutStatus } = relation();
    expect(valid("relation", withoutStatus)).toBe(false);
  });

  it("accept knowledge ids as legacy ids and concept ids with dots", () => {
    expect(valid("relation", relation({ legacyId: "ADM_ACT_DUTY_COOP_SGBI_60|related_to|CONCEPT_X" }))).toBe(true);
    expect(valid("concept", { id: "decision.versagung__ROW_270", label: "Versagungsbescheid", definition: null, validity: null })).toBe(true);
  });
});

describe("evidence", () => {
  it("may lack a source date only when it is not a checked citation", () => {
    expect(valid("evidence", cited)).toBe(true);
    expect(valid("evidence", { ...cited, kind: "concept_norm" })).toBe(true);
    expect(valid("evidence", { fundstelle: "§ 66 SGB I", quellenstand: null })).toBe(false);
    expect(valid("evidence", { kind: "authored", fundstelle: "§ 66 SGB I", quellenstand: null })).toBe(false);
  });

  it("refuses an unknown kind and a link outside gesetze-im-internet.de", () => {
    expect(valid("evidence", { ...cited, kind: "rumour" })).toBe(false);
    expect(valid("evidence", { ...cited, url: "https://example.org/66" })).toBe(false);
  });
});

describe("norms", () => {
  it("may have an unknown link and source date", () => {
    expect(valid("norm", { key: "asylg_16", fundstelle: "§ 16 AsylG", url: null, quellenstand: null })).toBe(true);
  });
});
