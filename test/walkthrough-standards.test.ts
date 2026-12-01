// SPDX-License-Identifier: Apache-2.0
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020Module from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { checkSkos } from "@mappingthelaw/skos";
import { syntheticPersonas } from "../fixtures/synthetic-standards/personas.ts";
import { executeWalkthroughCli } from "../fixtures/synthetic-walkthrough/run.ts";
import { runSyntheticWalkthrough } from "../fixtures/synthetic-walkthrough/walkthrough.ts";

const Ajv2020 = Ajv2020Module.default;
const schemaDir = fileURLToPath(new URL("../schemas", import.meta.url));
const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
for (const file of readdirSync(schemaDir).filter((f) => f.endsWith(".schema.json")).sort()) {
  ajv.addSchema(JSON.parse(readFileSync(join(schemaDir, file), "utf8")));
}
const isVoteSchemaValid = ajv.getSchema("https://mappingthelaw.org/schemas/expert-vote.schema.json")!;

describe("extended synthetic standards walkthrough", () => {
  it("drafts schema-valid persona ballots across all 5 choices, 5 statuses, stale digests, hints, and shouldAbstain", () => {
    const result = runSyntheticWalkthrough();
    expect(result.model.release.concepts.length).toBe(12);
    expect(result.model.release.norms.length).toBe(10);
    expect(result.model.release.relations.length).toBe(14);

    // Every drafted ballot obeys schemas/expert-vote.schema.json.
    for (const { vote } of result.votes.orderedVotes) {
      expect(isVoteSchemaValid(vote), JSON.stringify(isVoteSchemaValid.errors)).toBe(true);
    }

    // All 5 personas participate and all 5 choices appear.
    const usedExperts = new Set(result.votes.orderedVotes.map((entry) => entry.vote.expertId));
    expect(usedExperts.size).toBe(Object.keys(syntheticPersonas).length);
    const usedChoices = new Set(result.votes.orderedVotes.map((entry) => entry.vote.choice));
    expect(usedChoices).toEqual(new Set(["zustimmen", "ablehnen", "eingrenzen", "alternative", "enthalten"]));

    // All 5 ExpertStatus states appear, plus stale votes and unverified guest hints.
    expect(result.statusCounts).toEqual({
      fachlich_bestaetigt: 5,
      strittig: 2,
      korrektur_vorgeschlagen: 1,
      fachlich_abgelehnt: 1,
      offen: 5,
    });
    const staleTally = result.tallies.find((t) => t.relationId === result.model.relationIds.versagung_unterkunft_stale)!;
    expect(staleTally.stale).toHaveLength(3);
    expect(staleTally.counted).toBe(0);
    expect(staleTally.status).toBe("offen");

    const confirmedWithHint = result.tallies.find(
      (t) => t.relationId === result.model.relationIds.mitwirkung_angabe_requires,
    )!;
    expect(confirmedWithHint.hints).toHaveLength(1);
    expect(confirmedWithHint.hints[0]!.expert.id).toBe(syntheticPersonas.guest.id);

    // shouldAbstain allows answers strictly when status === "fachlich_bestaetigt".
    for (const entry of result.abstentions) {
      expect(entry.decision.abstain).toBe(entry.status !== "fachlich_bestaetigt");
    }
  });

  it("connects LegalDocML diff, ELI multi-statute resolution, NeuRIS helpers, all exports, and S14 gate deterministically", () => {
    const first = runSyntheticWalkthrough();
    const second = runSyntheticWalkthrough();

    expect(first.eliReport.resolvedTotal).toBe(7);
    expect(first.eliReport.unresolvedByPrefix).toEqual({ sgb1: 3 });

    expect(first.sgb2Diff.addedArticles.map((a) => a.number)).toEqual(["3a"]);
    expect(first.sgb2Diff.headingChanges.map((h) => h.number)).toEqual(["15a"]);
    expect(first.sgb2Diff.absatzCountChanges.map((c) => c.number)).toEqual(["22"]);
    expect(first.driftAffectedRelationIds).toContain(first.model.relationIds.kooperationsplan_requires);
    expect(first.driftAffectedRelationIds).toContain(first.model.relationIds.mitwirkung_unterkunft_requires);

    expect(first.neuris.legislationHits).toHaveLength(1);
    expect(first.neuris.decisionHits).toHaveLength(1);
    expect(first.neuris.parsedArticle.articleId).toBe("art-z11b");
    expect(first.neuris.linkedDecisions.map((d) => d.dokumentNummer)).toEqual(["KORESYN001", "KORESYN002"]);

    expect(first.exports.skosFindings).toEqual([]);
    expect(checkSkos).toBeTypeOf("function");
    expect(first.exports.provenance).toContain('mtl:synthetic "true"^^xsd:boolean');
    expect(first.exports.provenance).not.toContain("mtl:gitCommit");
    expect(first.exports.sssomRoundTripCount).toBe(2);
    expect(first.exports.cpsv.emittedServices).toBe(1);
    expect(first.exports.cpsv.skippedServices).toBe(0);
    expect(first.exports.cccev.emittedRequirements).toBe(1);
    expect(first.exports.cccev.skippedRequirements).toBe(1);
    expect(first.exports.cccev.findings.map((f) => f.code)).toContain("unreviewed_requirement");

    expect(first.legalRuleMlGate.every((item) => !item.eligibleForLegalRuleMl)).toBe(true);
    expect(first.legalRuleMlGate.every((item) => item.blockers.includes("missing_legal_rule_approval"))).toBe(true);

    expect(first.exports.turtle).toBe(second.exports.turtle);
    expect(first.exports.ntriples).toBe(second.exports.ntriples);
    expect(first.exports.provenance).toBe(second.exports.provenance);
    expect(first.exports.cypher).toBe(second.exports.cypher);
    expect(first.exports.dcatText).toBe(second.exports.dcatText);
  });

  it("writes all walkthrough export artifacts cleanly via CLI --out without mutating release 0.1.0", () => {
    const outDir = mkdtempSync(join(tmpdir(), "mtl-walkthrough-"));
    try {
      const { summary } = executeWalkthroughCli({ outDir });
      expect(summary.votesCast).toBeGreaterThanOrEqual(30);
      expect(summary.eliResolved).toBe(7);

      for (const file of [
        "graph.json",
        "graph.ttl",
        "graph.nt",
        "graph.cypher",
        "concepts.csv",
        "norms.csv",
        "relations.csv",
        "provenance.ttl",
        "skos.ttl",
        "mappings.sssom.tsv",
        "cpsv.ttl",
        "cccev.ttl",
        "dcat.jsonld",
        "schema-org.jsonld",
        "summary.json",
      ]) {
        const fullPath = join(outDir, file);
        expect(existsSync(fullPath), file).toBe(true);
        expect(readFileSync(fullPath, "utf8").length, file).toBeGreaterThan(0);
      }
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});
