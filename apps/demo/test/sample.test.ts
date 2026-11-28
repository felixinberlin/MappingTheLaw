import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sample } from "../src/sample/index.js";
import { validateSample } from "../src/sample/validate.js";

const rawText = readFileSync(new URL("../src/sample/mitwirkung.json", import.meta.url), "utf8");

describe("sample package Mitwirkung", () => {
  it("passes validation", () => {
    expect(sample.relations.length).toBeGreaterThan(0);
    expect(sample.scope).toBe("§§ 60–67 SGB I");
  });

  it("keeps every expert status open, because no expert has voted", () => {
    expect(new Set(sample.relations.map((r) => r.expertStatus))).toEqual(new Set(["offen"]));
    expect(new Set(sample.normLinks.map((l) => l.expertStatus))).toEqual(new Set(["offen"]));
  });

  it("links concepts only to paragraphs of the package", () => {
    expect(sample.normLinks.length).toBeGreaterThan(0);
    const paragraphs = new Set(sample.norms.map((n) => n.paragraph));
    for (const link of sample.normLinks) expect(paragraphs.has(link.paragraph), link.id).toBe(true);
  });

  it("rejects a norm link to a paragraph outside the package", () => {
    const tampered = structuredClone(sample);
    tampered.normLinks[0]!.paragraph = "99";
    expect(() => validateSample(tampered)).toThrow(/not in the package/);
  });

  it("covers every paragraph of §§ 60–67 SGB I, including § 65a", () => {
    expect(sample.norms.map((n) => n.paragraph)).toEqual(["60", "61", "62", "63", "64", "65", "65a", "66", "67"].map((n) => `SGB I § ${n}`));
    expect(sample.norms[0]!.label).toBe("§ 60 SGB I");
  });

  it("contains no private paths, e-mail addresses or promise words", () => {
    expect(rawText).not.toMatch(/\/home\/|\/mnt\/|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/);
    expect(rawText).not.toMatch(/rechtssicher|garantiert|verifiziert/i);
  });

  it("rejects a snapshot that claims an expert status", () => {
    const tampered = structuredClone(sample) as unknown as { relations: Array<{ expertStatus: string }> };
    tampered.relations[0]!.expertStatus = "fachlich_bestaetigt";
    expect(() => validateSample(tampered)).toThrow(/expert status must be "offen"/);
  });

  it("rejects a relation pointing to an unknown concept", () => {
    const tampered = structuredClone(sample);
    tampered.relations[0]!.o = "CONCEPT_DOES_NOT_EXIST";
    expect(() => validateSample(tampered)).toThrow(/unknown object/);
  });

  it("rejects model counts that do not add up", () => {
    const tampered = structuredClone(sample);
    tampered.relations[0]!.modelAssessment.agree += 1;
    expect(() => validateSample(tampered)).toThrow(/model counts do not add up/);
  });
});
