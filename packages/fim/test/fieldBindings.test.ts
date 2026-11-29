// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { proposeFieldBinding, readFimCatalogue, type FimReference } from "../src/index.js";

const records = readFimCatalogue("field", JSON.stringify([
  { namespace: "beispiel", fim_id: "BEISPIEL-1", fim_version: "1.0", name: "Beginn der Änderung", freigabe_status: 1 },
]), { url: "https://example.invalid/fields", retrievedAt: "2026-11-29" });
const field: FimReference = { kind: "field", namespace: "beispiel", id: "BEISPIEL-1", version: "1.0", name: "Beginn der Änderung" };
const proposal = { conceptId: "BEISPIEL_BEGRIFF", field, reason: " Beide nennen den Tag der Änderung. " };

describe("proposing a field for a concept", () => {
  it("is always a proposal and keeps the draft status and the source of the field", () => {
    expect(proposeFieldBinding(proposal, records)).toEqual({
      format: "mapping-the-law-fim-field-binding-v1", conceptId: "BEISPIEL_BEGRIFF", field: records[0],
      reason: "Beide nennen den Tag der Änderung.", status: "proposed",
    });
    expect(records[0]!.releaseStatus).toBe(1);
  });
  it("cannot be marked as reviewed or used for submission", () => {
    const binding = proposeFieldBinding({ ...proposal, status: "reviewed", submissionSupported: true } as typeof proposal, records);
    expect(binding.status).toBe("proposed");
    expect(binding).not.toHaveProperty("submissionSupported");
  });
  it("stops for an unconfirmed field, another kind, or missing information", () => {
    expect(() => proposeFieldBinding({ ...proposal, field: { ...field, name: "Geburtsname" } }, records)).toThrow("other_name");
    expect(() => proposeFieldBinding(proposal, [])).toThrow("not_in_file");
    expect(() => proposeFieldBinding({ ...proposal, field: { ...field, kind: "schema" } }, records)).toThrow("Only a FIM field");
    expect(() => proposeFieldBinding({ ...proposal, reason: " " }, records)).toThrow("needs a concept and a reason");
    expect(() => proposeFieldBinding({ ...proposal, conceptId: "" }, records)).toThrow("needs a concept and a reason");
  });
});
