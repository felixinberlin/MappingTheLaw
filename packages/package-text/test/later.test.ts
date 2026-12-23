// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { releaseToPackage, type ReleaseFiles } from "@mappingthelaw/core";
import { describe, expect, it } from "vitest";
import { modelLater, modelsDisagree } from "../src/index.js";

const counts = { asked: 3, answered: 3, agree: 3, carried: 0, reject: 0, counterProposal: 0 };

describe("a later review round", () => {
  it("counts as disagreement unless every reviewer supported the relation", () => {
    expect(modelsDisagree(counts)).toBe(false);
    expect(modelsDisagree({ ...counts, later: { round: "pruefrunde-11", asked: 2, agree: 1 } })).toBe(true);
    expect(modelsDisagree({ ...counts, later: { round: "pruefrunde-11", asked: 2, agree: 2 } })).toBe(false);
  });
  it("is named with its number, or without one", () => {
    expect(modelLater(counts)).toBeNull();
    expect(modelLater({ ...counts, later: { round: "pruefrunde-11", asked: 2, agree: 0 } })).toBe("Runde 11: 0 von 2 Prüfern für diese Verbindung");
    expect(modelLater({ ...counts, later: { round: "extern", asked: 2, agree: 1 } })).toBe("Spätere Prüfung: 1 von 2 Prüfern für diese Verbindung");
  });
  it("survives null from a hand-written file, and is refused when it cannot be read", () => {
    const none = { ...counts, later: null } as never;
    expect(modelsDisagree(none)).toBe(false);
    expect(modelLater(none)).toBeNull();
    const read = (name: string) => JSON.parse(readFileSync(new URL(`../../../data/releases/0.1.0/${name}.json`, import.meta.url), "utf8"));
    const release = { manifest: read("manifest"), concepts: read("concepts"), norms: read("norms"), relations: read("relations"), modelAssessments: read("model-assessments") } as ReleaseFiles;
    const broken = { ...release, modelAssessments: release.modelAssessments.map((m, i) => (i === 0 ? { ...m, later: { round: "x", asked: 1, agree: 2 } } : m)) };
    expect(() => releaseToPackage(release)).not.toThrow();
    expect(() => releaseToPackage(broken)).toThrow(/later review round/);
  });
});
