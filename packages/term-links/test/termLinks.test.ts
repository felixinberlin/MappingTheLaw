// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  createTermLink,
  PREDICATE_TO_SKOS,
  SKOS_TO_PREDICATE,
  validateTermLink,
  type TermLinkInput,
} from "../src/termLinks.js";

function baseInput(overrides: Partial<TermLinkInput> = {}): TermLinkInput {
  return {
    subjectId: "testa:unterlagen-einreichen",
    subjectLabel: "Unterlagen einreichen",
    predicate: "close",
    objectVocabulary: "testvokabular-b",
    objectId: "testb:nachweise-abgeben",
    objectLabel: "Nachweise abgeben",
    objectSourceVersion: "2",
    reason: 'Beide Begriffe beschreiben die Abgabe von Dokumenten; "Unterlagen" ist weiter gefasst.',
    authorId: "mtl:author-1",
    mappingDate: "2026-11-29",
    ...overrides,
  };
}

describe("termLinks", () => {
  it("creates a proposed closeMatch with default justification and SKOS mapping", () => {
    const link = createTermLink(baseInput());
    expect(link.reviewStatus).toBe("proposed");
    expect(link.mappingJustification).toBe("semapv:UnspecifiedMatching");
    expect(PREDICATE_TO_SKOS[link.predicate]).toBe("skos:closeMatch");
    expect(SKOS_TO_PREDICATE["skos:closeMatch"]).toBe("close");
    expect(validateTermLink(link)).toEqual([]);
  });

  it("rejects unreviewed exact matches and requires reviewer metadata when reviewed", () => {
    expect(() => createTermLink(baseInput({ predicate: "exact" }))).toThrow(/exact matches require human review/);
    expect(() => createTermLink(baseInput({ predicate: "exact", reviewStatus: "rejected", reviewedBy: "mtl:rev-1", reviewedAt: "2026-11-29" }))).toThrow(/exact matches require human review/);
    expect(() => createTermLink(baseInput({ reviewStatus: "reviewed" }))).toThrow(/reviewed mappings require reviewedBy and reviewedAt/);

    const reviewedExact = createTermLink(baseInput({
      predicate: "exact",
      reviewStatus: "reviewed",
      reviewedBy: "mtl:rev-1",
      reviewedAt: "2026-11-29",
      reviewedSourceUri: "https://example.invalid/review/1",
    }));
    expect(reviewedExact.mappingJustification).toBe("semapv:ManualMappingCuration");
    expect(validateTermLink(reviewedExact)).toEqual([]);
  });

  it("rejects empty fields, invalid calendar dates, and unsafe URIs without echoing values", () => {
    expect(() => createTermLink(baseInput({ reason: "   " }))).toThrow(/reason is required/);
    expect(() => createTermLink(baseInput({ mappingDate: "2026-02-30" }))).toThrow(/mappingDate must be a valid ISO date/);
    expect(() => createTermLink(baseInput({ objectId: "javascript:alert(1)" }))).toThrow(/objectId must be a CURIE or https URI/);
    expect(() => createTermLink(baseInput({ reviewedSourceUri: "http://example.invalid/insecure" }))).toThrow(/reviewedSourceUri must be an https URI/);
    expect(() => createTermLink(baseInput({ subjectLabel: "Bad\tTab" }))).toThrow(/tabs or line breaks/);
    expect(() => createTermLink(baseInput({ reason: "Line\nBreak" }))).toThrow(/tabs or line breaks/);
  });

  it("blocks personal case data and never echoes it in error messages", () => {
    const syntheticIban = ["DE00", "0000", "0000", "0000", "0000", "00"].join("");
    const hostileValues = [
      "Akte 12345BG1234567",
      "BG-Nummer 355021/0012345",
      `Konto ${syntheticIban}`,
      "Musterstraße 12, Berlin",
    ];
    for (const secret of hostileValues) {
      let message = "";
      try {
        createTermLink(baseInput({ reason: secret }));
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toMatch(/personal case data/);
      expect(message).not.toContain(secret);
    }
  });
});
