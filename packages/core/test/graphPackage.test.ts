// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { applyEdition, readGraphFile, readGraphPackage, releaseToPackage, type GraphPackage } from "../src/index.js";

const counts = { asked: 9, answered: 8, agree: 7, carried: 1, reject: 0, counterProposal: 0 };
const pkg: GraphPackage = {
  format: "mappingthelaw-sample-v0",
  package: "Test",
  scope: "§ 59 SGB II, § 66 SGB I",
  knownAt: "2026-11-23",
  source: { repository: "test", commit: "0000000" },
  note: "Synthetisch.",
  concepts: [
    { id: "A", label: "Meldeaufforderung", definition: null, paragraphs: ["SGB II § 59"] },
    { id: "B", label: "Versagung", definition: null, paragraphs: ["SGB I § 66"] },
  ],
  norms: [
    { paragraph: "SGB II § 59", label: "§ 59 SGB II", citation: "§ 59 SGB II", title: null, url: "https://www.gesetze-im-internet.de/sgb_2/__59.html", checkedAt: "2026-11-23" },
    { paragraph: "SGB I § 66", label: "§ 66 SGB I", citation: "§ 66 SGB I", title: null, url: null, checkedAt: null },
  ],
  relations: [
    { id: "r1", s: "A", p: "related_to", o: "B", applicability: { mode: "atemporal" }, modelAssessment: counts, curation: null, expertStatus: "offen" },
    { id: "r2", s: "B", p: "requires", o: "A", applicability: { mode: "open_ended", from: "2005-01-01" }, modelAssessment: counts, curation: "maintainer", expertStatus: "offen" },
  ],
  normLinks: [
    { id: "g1", concept: "A", paragraph: "SGB II § 59", applicability: { mode: "atemporal" }, modelAssessment: counts, curation: null, expertStatus: "offen" },
  ],
};
const snapshot = (statements: string[]) => ({
  format: "semantic-graph-snapshot-v1",
  id: "test-edition",
  source: { file: "relations.json", sha256: "0".repeat(64), madeAt: "2026-11-23" },
  statements,
  notHeld: { unknownStatement: 0, unknownNode: 0, otherPredicate: 0 },
});

describe("readGraphPackage", () => {
  it("accepts norms of any law and norms without a known link", () => {
    expect(readGraphPackage(structuredClone(pkg)).norms).toHaveLength(2);
  });

  it.each([
    ["a link that is not gesetze-im-internet.de", (p: GraphPackage) => (p.norms[0]!.url = "https://example.org/59")],
    ["a claimed expert status", (p: GraphPackage) => ((p.relations[0] as { expertStatus: string }).expertStatus = "fachlich_bestaetigt")],
    ["a relation to an unknown concept", (p: GraphPackage) => (p.relations[0]!.o = "Z")],
    ["model counts that do not add up", (p: GraphPackage) => (p.relations[0]!.modelAssessment = { ...counts, carried: 5 })],
    ["a norm link outside the package", (p: GraphPackage) => (p.normLinks[0]!.paragraph = "SGB III § 1")],
    ["a duplicate concept", (p: GraphPackage) => p.concepts.push({ ...p.concepts[0]! })],
    ["an impossible validity date format", (p: GraphPackage) => (p.relations[1]!.applicability = { mode: "open_ended", from: "1.1.2005" })],
    ["a value outside 0..1", (p: GraphPackage) => (p.relations[0]!.modelAssessment = { ...counts, score: 1.5 })],
    ["an unknown band", (p: GraphPackage) => (p.relations[0]!.modelAssessment = { ...counts, band: "verified" as never })],
    ["a checked status without an authored citation", (p: GraphPackage) => {
      p.relations[0]!.evidence = [{ kind: "model_cited", fundstelle: "§ 59 SGB II", url: null, quellenstand: null }];
      p.relations[0]!.evidenceStatus = "geprueft";
    }],
    ["an unknown evidence kind", (p: GraphPackage) => (p.relations[0]!.evidence = [{ kind: "rumour" as never, fundstelle: "§ 59 SGB II", url: null, quellenstand: null }])],
    ["evidence linking elsewhere", (p: GraphPackage) => (p.relations[0]!.evidence = [{ kind: "model_cited", fundstelle: "§ 59 SGB II", url: "https://example.org", quellenstand: null }])],
  ])("rejects %s", (_, breakIt) => {
    const broken = structuredClone(pkg);
    breakIt(broken);
    expect(() => readGraphPackage(broken)).toThrow(/Invalid sample/);
  });

  it("rejects something that is not a package at all", () => {
    expect(() => readGraphPackage("hello")).toThrow(/format: unexpected value/);
    expect(() => readGraphPackage({ format: "mappingthelaw-sample-v0", knownAt: "2026-11-23" })).toThrow(/concepts: not a list/);
  });
});

it("accepts pending evidence of every kind and a checked status with an authored citation", () => {
  const p = structuredClone(pkg);
  p.relations[0]!.evidence = [
    { kind: "model_cited", fundstelle: "§ 59 SGB II (Meldepflicht)", url: "https://www.gesetze-im-internet.de/sgb_2/__59.html", quellenstand: "2026-10-16" },
    { kind: "concept_norm", fundstelle: "§ 66 SGB I", url: null, quellenstand: null },
  ];
  p.relations[0]!.evidenceStatus = "ausstehend";
  p.relations[1]!.evidence = [{ kind: "authored", fundstelle: "§ 66 Abs. 3 SGB I", url: null, quellenstand: "2026-11-23" }];
  p.relations[1]!.evidenceStatus = "geprueft";
  expect(() => readGraphPackage(p)).not.toThrow();
});

describe("applyEdition", () => {
  it("keeps only the relations and links the edition holds, and counts what the package lacks", () => {
    const result = applyEdition(pkg, snapshot(["r2", "g1", "elsewhere-1", "elsewhere-2"]));
    expect(result.package.relations.map((r) => r.id)).toEqual(["r2"]);
    expect(result.package.normLinks.map((l) => l.id)).toEqual(["g1"]);
    expect(result.held).toBe(2);
    expect(result.notInPackage).toBe(2);
    expect(result.package.concepts).toHaveLength(2);
    expect(result.package.package).toContain("Fassung test-edition");
  });

  it("does not change the base package", () => {
    applyEdition(pkg, snapshot(["r1"]));
    expect(pkg.relations).toHaveLength(2);
  });

  it("rejects a malformed snapshot", () => {
    expect(() => applyEdition(pkg, { ...snapshot([]), id: "Not A Slug" })).toThrow(/snapshot id/);
  });
});

describe("readGraphFile", () => {
  it("reads a package or applies an edition to a base", () => {
    expect(readGraphFile(structuredClone(pkg)).kind).toBe("package");
    const edition = readGraphFile(snapshot(["r1"]), pkg);
    expect(edition.kind).toBe("edition");
    expect(edition.kind === "edition" && edition.held).toBe(1);
  });

  it("needs a base graph for an edition", () => {
    expect(() => readGraphFile(snapshot(["r1"]))).toThrow(/needs a loaded graph/);
  });
});

describe("releaseToPackage", () => {
  const release = {
    manifest: { release: "0.1.0", knownAt: "2026-11-23", domain: "test" },
    concepts: [
      { id: "A", label: "Meldeaufforderung", definition: null },
      { id: "B", label: "Versagung", definition: null },
    ],
    norms: [{ key: "sgb2_59", fundstelle: "§ 59 SGB II (Meldepflicht)", url: "https://www.gesetze-im-internet.de/sgb_2/__59.html", quellenstand: "2026-11-23" }],
    relations: [
      {
        id: "rel:sha256:" + "a".repeat(64),
        s: "concept:A",
        p: "requires",
        o: "concept:B",
        applicability: { mode: "atemporal" },
        evidence: [{ fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23" }],
        evidenceStatus: "geprueft" as const,
        curation: { by: "maintainer" as const },
      },
      {
        id: "rel:sha256:" + "b".repeat(64),
        s: "concept:A",
        p: "governed_by",
        o: "norm:sgb2_59",
        applicability: { mode: "atemporal" },
        evidence: [],
        evidenceStatus: "ausstehend" as const,
      },
    ],
    modelAssessments: [{ relationId: "rel:sha256:" + "a".repeat(64), ...counts }],
  };

  it("turns relations, governed_by links, norms and assessments into a valid package", () => {
    const p = releaseToPackage(release);
    expect(p.relations).toHaveLength(1);
    expect(p.normLinks).toEqual([expect.objectContaining({ concept: "A", paragraph: "sgb2_59", normKey: "sgb2_59" })]);
    expect(p.concepts.find((c) => c.id === "A")!.paragraphs).toEqual(["sgb2_59"]);
    expect(p.norms[0]).toMatchObject({ label: "§ 59 SGB II", citation: "§ 59 SGB II (Meldepflicht)" });
    expect(p.relations[0]).toMatchObject({ curation: "maintainer", evidenceStatus: "geprueft", modelAssessment: counts });
  });

  it("reads a citation without kind as authored", () => {
    expect(releaseToPackage(release).relations[0]!.evidence![0]!.kind).toBe("authored");
  });

  it("gives a relation without assessment zero counts instead of inventing them", () => {
    const p = releaseToPackage({ ...release, modelAssessments: [] });
    expect(p.relations[0]!.modelAssessment.answered).toBe(0);
  });
});
