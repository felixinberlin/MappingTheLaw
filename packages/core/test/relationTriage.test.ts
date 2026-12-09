// SPDX-License-Identifier: Apache-2.0
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  buildCentralityReviewQueue,
  discoverUngroundedNormCandidates,
  triageRelatedToRelations,
  type RelationTriageRelease,
} from "../src/knowledge/index.js";

const edge = (id: string, s: string, o: string, p = "related_to") =>
  ({ id, s: `concept:${s}`, p, o: `concept:${o}` });
const ground = (s: string, key: string) =>
  ({ id: `${s}-${key}`, s: `concept:${s}`, p: "governed_by", o: `norm:${key}` });
const assessment = (relationId: string, counterProposal = 0, reject = 0) =>
  ({ relationId, asked: 1, answered: 1, agree: 0, carried: 0, counterProposal, reject });
const norms = [
  { key: "sgb2_7", fundstelle: "§ 7 SGB II", quote: "Der Wortlaut." },
  { key: "sgb10_24", fundstelle: "§ 24 SGB X" },
];

function fixture(release: Partial<RelationTriageRelease> = {}): RelationTriageRelease {
  return {
    concepts: ["A", "B", "C", "D"].map(id => ({ id, label: id })),
    norms,
    relations: [],
    ...release,
  };
}

function freeze(value: unknown): void {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
}

describe("release relation triage", () => {
  it("partitions every related_to edge exactly once in waterfall order", () => {
    const release = fixture({
      relations: [
        edge("missing", "A", "D"), edge("cross", "A", "C"), edge("shared", "A", "B"),
        edge("contested", "B", "C"), edge("subsumed", "C", "D"), edge("sharper", "C", "D", "requires"),
        ground("A", "sgb2_7"), ground("B", "sgb2_7"), ground("C", "sgb10_24"),
      ],
      modelAssessments: [assessment("contested", 1), assessment("subsumed", 0, 1)],
    });
    const result = triageRelatedToRelations(release);
    expect(result.items.map(item => item.relationId)).toEqual(["subsumed", "contested", "shared", "cross", "missing"]);
    expect(Object.values(result.bucketCounts)).toEqual([1, 1, 1, 1, 1]);
    expect(Object.values(result.bucketCounts).reduce((sum, count) => sum + count, 0)).toBe(result.relatedToTotal);
  });

  it("finds sharper edges in both orientations", () => {
    const result = triageRelatedToRelations(fixture({
      relations: [edge("related", "A", "B"), edge("r", "B", "A", "requires"), edge("p", "A", "B", "part_of")],
    }));
    expect(result.items[0]).toMatchObject({
      bucket: "subsumed_by_sharper_predicate",
      sharperRelations: [
        { relationId: "p", predicate: "part_of", direction: "same" },
        { relationId: "r", predicate: "requires", direction: "reversed" },
      ],
    });
  });

  it("diagnoses symmetric duplicates and self loops without dropping rows", () => {
    const result = triageRelatedToRelations(fixture({
      relations: [edge("ba", "B", "A"), edge("loop", "C", "C"), edge("ab", "A", "B")],
    }));
    expect(result.relatedToTotal).toBe(3);
    expect(result.items.find(item => item.relationId === "loop")?.structuralReach).toBe(2);
    expect(result.diagnostics).toEqual({ symmetricDuplicateRelatedToIds: ["ab", "ba"], selfLoopRelatedToIds: ["loop"] });
    expect(result.items.map(item => item.relationId)).toEqual(["ab", "ba", "loop"]);
  });

  it("prioritizes model contestation over shared norms while retaining the norm and prior model review", () => {
    const [item] = triageRelatedToRelations(fixture({
      relations: [edge("related", "A", "B"), ground("A", "sgb2_7"), ground("B", "sgb2_7")],
      modelAssessments: [assessment("related", 0, 1)],
      priorModelReviews: [{ relationId: "related", verdict: "aendern", proposal: { predicate: "requires" }, adopted: false }],
    })).items;
    expect(item).toMatchObject({
      bucket: "contested_with_counter_proposal",
      sharedNorms: [{ key: "sgb2_7", quoteExcerpt: "Der Wortlaut." }],
      modelSignal: { authority: "non_authoritative", reject: 1 },
      priorModelReview: { verdict: "aendern", proposal: { predicate: "requires" }, adopted: false },
    });
    expect(item).not.toHaveProperty("expertStatus");
  });

  it("normalizes whitespace and caps the quote excerpt at 280 characters", () => {
    const [item] = triageRelatedToRelations(fixture({
      norms: [{ ...norms[0], quote: `  Eins\n\t zwei ${"x".repeat(300)}  ` }],
      relations: [edge("related", "A", "B"), ground("A", "sgb2_7"), ground("B", "sgb2_7")],
    })).items;
    expect(item.sharedNorms[0].quoteExcerpt).toBe(`Eins zwei ${"x".repeat(269)}…`);
  });

  it("finds ungrounded citations in labels and definitions and ranks them by blocked edges and matches", () => {
    const candidates = discoverUngroundedNormCandidates(fixture({
      concepts: [
        { id: "A", label: "§ 24", definition: "Nach § 24 SGB X." },
        { id: "B", label: "Begriff nach § 7 SGB II" },
        { id: "C", label: "§ 24 SGB II" },
        { id: "D", label: "§ 7 SGB II" },
      ],
      relations: [edge("ab", "A", "B"), edge("ac", "A", "C"), edge("aa", "A", "A"), ground("D", "sgb2_7")],
    }));
    expect(candidates.map(({ conceptId, blockedRelatedToCount, matchedNormKeys }) =>
      [conceptId, blockedRelatedToCount, matchedNormKeys])).toEqual([
      ["A", 3, ["sgb10_24"]], ["B", 1, ["sgb2_7"]], ["C", 1, []],
    ]);
    expect(candidates[0].citations).toMatchObject([
      { field: "label", addresses: [{ law: null, matchedNormKeys: [] }] },
      { field: "definition", addresses: [{ law: "SGB X", matchedNormKeys: ["sgb10_24"] }] },
    ]);
  });

  it("prefers exact citations, then narrower fallback candidates within the named law", () => {
    const release = fixture({
      concepts: [
        { id: "exact", label: "§ 7 Abs. 1 Satz 2 SGB II" },
        { id: "subsection", label: "§ 7 Abs. 1 Satz 3 SGB II" },
        { id: "paragraph", label: "§ 7 Abs. 2 SGB II" },
        { id: "siblings", label: "§ 7 Abs. 3 Satz 1 SGB II" },
        { id: "unknown", label: "§ 7 Abs. 2" },
      ],
      norms: [...norms,
        { key: "sub", fundstelle: "§ 7 Abs. 1 SGB II" },
        { key: "sentence", fundstelle: "§ 7 Abs. 1 Satz 2 SGB II" },
        { key: "sibling", fundstelle: "§ 7 Abs. 3 Satz 2 SGB II" },
      ],
    });
    const results = Object.fromEntries(discoverUngroundedNormCandidates(release)
      .map(row => [row.conceptId, row.citations[0].addresses[0]]));
    expect(results).toMatchObject({
      exact: { matchGranularity: "exact", matchedNormKeys: ["sentence"] },
      subsection: { matchGranularity: "fallback", matchedNormKeys: ["sub"] },
      paragraph: { matchGranularity: "fallback", matchedNormKeys: ["sgb2_7"] },
      siblings: { matchGranularity: "fallback", matchedNormKeys: ["sgb2_7", "sibling"] },
      unknown: { matchGranularity: null, matchedNormKeys: [] },
    });
  });

  it("keeps open disagreements and correction proposals in the CLI expert queue", () => {
    const dir = mkdtempSync(join(tmpdir(), "mtl-triage-test-"));
    const statuses = ["offen", "strittig", "korrektur_vorgeschlagen", "fachlich_bestaetigt", "fachlich_abgelehnt"];
    try {
      const release = fixture({ relations: statuses.map(status => edge(status, "A", "B", "requires")) });
      const files = {
        ...release, "model-assessments": [],
        "expert-status": statuses.map(status => ({ relationId: status, status })),
      };
      const inputDir = join(dir, "release");
      // The CLI protects its input directory, so keep its output alongside the fixture.
      mkdirSync(inputDir);
      for (const [name, data] of Object.entries(files)) writeFileSync(join(inputDir, name + ".json"), JSON.stringify(data));
      const output = join(dir, "report.json");
      const cli = fileURLToPath(new URL("../../../scripts/triage-relations.mjs", import.meta.url));
      execFileSync(process.execPath, [cli, "--release", inputDir, "--out", output, "--format", "json"], { stdio: "inherit" });
      const report = JSON.parse(readFileSync(output, "utf8"));
      expect(report.centralityReviewQueue.items.map((row: { relationId: string }) => row.relationId).sort())
        .toEqual(["korrektur_vorgeschlagen", "offen", "strittig"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("ranks deterministically with the cross-book and evidence boosts and excludes reviewed edges", () => {
    const release = fixture({
      relations: [
        ground("A", "sgb2_7"), ground("B", "sgb10_24"), ground("C", "sgb2_7"),
        edge("z", "A", "B", "triggers"), edge("a", "A", "B", "requires"),
        { ...edge("first", "A", "B", "exception_to"), evidence: [{ kind: "authored" }] },
        edge("reviewed", "A", "B", "part_of"), edge("same-book", "A", "C", "requires"),
        edge("related", "A", "B"),
      ],
      priorModelReviews: [{ relationId: "first", verdict: "bestaetigt", adopted: true }],
    });
    const options = { alreadyReviewedRelationIds: new Set(["reviewed"]) };
    const queue = buildCentralityReviewQueue(release, options);
    expect(queue).toEqual(buildCentralityReviewQueue({ ...release, relations: [...release.relations].reverse() }, options));
    expect(queue.items.slice(0, 3).map(item => item.relationId)).toEqual(["first", "a", "z"]);
    expect(queue.items[0]).toMatchObject({
      crossLawBookBridge: true, isDirectionalConceptEdge: true, hasAuthoredEvidence: true,
      score: queue.items[0].endpointDegree + 30,
    });
    expect(queue.items.find(item => item.relationId === "same-book")?.crossLawBookBridge).toBe(false);
    expect(queue.items.map(item => item.relationId)).not.toContain("reviewed");
    expect(queue.items.map(item => item.relationId)).not.toContain("related");
    expect(buildCentralityReviewQueue(release, { includeRelatedTo: true }).items.map(item => item.relationId)).toContain("related");
    expect(queue.disclaimerDe).toBe("Strukturelle Reichweite im Graphen — keine fachliche Gewichtung, keine Wahrscheinlichkeit und keine Rechtsprüfung.");
  });

  it("uses frozen release inputs without mutation", () => {
    const release = fixture({
      relations: [edge("z", "A", "B"), edge("a", "B", "A", "requires"), ground("A", "sgb2_7")],
      modelAssessments: [assessment("z", 1)],
    });
    const before = JSON.stringify(release);
    freeze(release);
    expect(triageRelatedToRelations(release).relatedToTotal).toBe(1);
    expect(discoverUngroundedNormCandidates(release)).toEqual([]);
    expect(buildCentralityReviewQueue(release).items).toHaveLength(2);
    expect(JSON.stringify(release)).toBe(before);
  });

  it("reproduces the read-only 0.2.0 baseline", () => {
    const read = (file: string) => JSON.parse(readFileSync(new URL(`../../../data/releases/0.2.0/${file}.json`, import.meta.url), "utf8"));
    const release = {
      concepts: read("concepts"), norms: read("norms"),
      relations: read("relations"), modelAssessments: read("model-assessments"),
      priorModelReviews: read("review").statements,
    };
    const result = triageRelatedToRelations(release);
    expect(result.relatedToTotal).toBe(221);
    expect(Object.values(result.bucketCounts).reduce((sum, count) => sum + count, 0)).toBe(221);
    expect(Object.values(result.bucketCounts)).toEqual([2, 26, 37, 60, 96]);
    const candidates = discoverUngroundedNormCandidates(release);
    expect(candidates).toHaveLength(28);
    expect(candidates.filter(row => row.matchedNormKeys.length)).toHaveLength(25);
    for (const [id, key] of Object.entries({
      ARBEITSUNFAEHIGKEITSBESCHEINIGUNG: "sgb2_56", CONCEPT_BEWILLIGUNGSZEITRAUM: "sgb2_41",
      CONCEPT_EK_NETTO: "sgb2_11b", CONCEPT_ZUSTELLUNG: "sgb10_37", SONDERREGELUNG_330_SGB_III: "sgb10_48",
      CONCEPT_BEVOLLMAECHTIGTE_PERSON: "sgb10_13", CONCEPT_FIKTIONSBESCHEINIGUNG_SGB2: "sgb2_74",
    })) expect(candidates.find(row => row.conceptId === id)?.matchedNormKeys).toContain(key);
  });
});
