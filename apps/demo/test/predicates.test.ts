import { describe, expect, it } from "vitest";
import { PREDICATES, predicateInfo } from "@mappingthelaw/package-text";
import { sample } from "../src/sample/index.js";

// The vocabulary of knowledge as of 12.12.2026 (predicates.json 2.0.0 and
// predicates-reviewer.json 1.3.0, which adds asks_for). If knowledge adds a
// type, this list and PREDICATES change together.
const KNOWLEDGE_VOCABULARY = [
  "asks_for",
  "broader_than",
  "close_match",
  "evidence_for",
  "exact_match",
  "exception_to",
  "governed_by",
  "identifies",
  "part_of",
  "related_to",
  "requires",
  "supersedes",
  "triggers",
];

describe("relation types", () => {
  it("cover exactly the vocabulary of knowledge", () => {
    expect(Object.keys(PREDICATES).sort()).toEqual(KNOWLEDGE_VOCABULARY);
  });

  it("label every relation type used in the sample", () => {
    for (const rel of sample.relations) expect(predicateInfo(rel.p), rel.p).toBeDefined();
  });

  it("use each placeholder exactly once and end each sentence with a full stop", () => {
    for (const [id, info] of Object.entries(PREDICATES)) {
      expect(info.sentence.split("{s}").length - 1, id).toBe(1);
      expect(info.sentence.split("{o}").length - 1, id).toBe(1);
      expect(info.sentence.endsWith("."), id).toBe(true);
    }
  });

  it("mark exactly the three symmetric types", () => {
    const symmetric = Object.entries(PREDICATES)
      .filter(([, info]) => info.symmetric)
      .map(([id]) => id)
      .sort();
    expect(symmetric).toEqual(["close_match", "exact_match", "related_to"]);
  });

  it("let only governed_by point to a norm", () => {
    const toNorm = Object.entries(PREDICATES).filter(([, info]) => info.object === "norm").map(([id]) => id);
    expect(toNorm).toEqual(["governed_by"]);
  });

  it("make no promises about individual cases", () => {
    for (const info of Object.values(PREDICATES)) {
      expect(`${info.short} ${info.sentence} ${info.description}`).not.toMatch(/rechtssicher|garantiert|immer|verifiziert/i);
    }
  });

  it("does not treat inherited object properties as relation types", () => {
    expect(predicateInfo("toString")).toBeUndefined();
    expect(predicateInfo("constructor")).toBeUndefined();
  });
});
