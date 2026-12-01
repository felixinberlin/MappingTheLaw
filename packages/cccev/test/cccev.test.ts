// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { toTurtle } from "@mappingthelaw/rdf";
import {
  cccevRequirementsToGraph,
  checkCccevRequirement,
  type CccevRequirementInput,
} from "../src/index.js";

const syntheticRequirement: CccevRequirementInput = {
  id: "https://example.invalid/requirement/uebungsnachweis",
  name: "Vorlage eines Übungsnachweises",
  description: "Synthetische Anforderung für das Übungsbeispiel „Mitwirkung“.",
  synthetic: true,
  review: {
    status: "reviewed",
    reviewedBy: "exp-demo-sozial",
    reviewedAt: "2026-12-01",
    mappingId: "link:synthetic:01",
  },
  referenceFramework: {
    id: "https://example.invalid/framework/sgb1-60",
    label: "§ 60 Abs. 1 SGB I (synthetisches Beispiel)",
  },
  evidenceTypeLists: [
    {
      id: "https://example.invalid/etl/nachweise",
      name: "Mögliche Nachweise",
      description: "Liste zulässiger Nachweisarten im Beispiel.",
      evidenceTypes: [
        {
          id: "https://example.invalid/evidence-type/bescheinigung",
          classificationId: "https://example.invalid/concept/attestation",
        },
      ],
    },
  ],
};

describe("@mappingthelaw/cccev", () => {
  it("exports a reviewed synthetic requirement deterministically", () => {
    const res = cccevRequirementsToGraph([syntheticRequirement]);
    expect(res.findings).toEqual([]);
    expect(res.emittedRequirements).toBe(1);
    expect(res.skippedRequirements).toBe(0);

    const ttl = toTurtle(res.graph);
    expect(ttl).toContain("a m8g:Requirement");
    expect(ttl).toContain('skos:prefLabel "Vorlage eines Übungsnachweises"');
    expect(ttl).not.toContain('skos:prefLabel "Vorlage eines Übungsnachweises"@de');
    expect(ttl).toContain("a m8g:ReferenceFramework");
    expect(ttl).toContain("a m8g:EvidenceTypeList");
    expect(ttl).toContain("a m8g:EvidenceType");
    expect(toTurtle(cccevRequirementsToGraph([syntheticRequirement]).graph)).toBe(ttl);
  });

  it("refuses unreviewed or proposed requirements and emits nothing for them", () => {
    const proposed: CccevRequirementInput = {
      ...syntheticRequirement,
      review: { status: "proposed" },
    };
    const res = cccevRequirementsToGraph([proposed]);
    expect(res.emittedRequirements).toBe(0);
    expect(res.skippedRequirements).toBe(1);
    expect(res.graph.triples).toEqual([]);
    expect(res.findings.map((f) => f.code)).toEqual(["unreviewed_requirement"]);
  });

  it("handles umlauts, quotes, line breaks, and empty lists safely", () => {
    expect(cccevRequirementsToGraph([]).graph.triples).toEqual([]);
    const res = cccevRequirementsToGraph([{
      ...syntheticRequirement,
      name: "Nachweis „Einkommen“ — äöüß\nZeile 2",
    }]);
    expect(res.emittedRequirements).toBe(1);
    const ttl = toTurtle(res.graph);
    expect(ttl).toContain("äöüß");
    expect(ttl).toContain("\\nZeile 2");
  });

  it("rejects missing lists, missing framework, invalid dates, and unsafe IRIs without echoing input", () => {
    const bad: CccevRequirementInput = {
      id: "bad iri <secret>",
      name: "",
      description: "",
      review: { status: "reviewed", reviewedBy: "", reviewedAt: "2026-02-30" },
      evidenceTypeLists: [],
    };
    const codes = checkCccevRequirement(bad).map((f) => f.code);
    expect(codes).toEqual(
      expect.arrayContaining([
        "invalid_iri",
        "missing_name",
        "missing_description",
        "missing_reviewer",
        "invalid_review_date",
        "missing_reference_framework",
        "missing_evidence_type_list",
      ]),
    );
    expect(checkCccevRequirement(bad).every((f) => !f.message.includes("<secret>"))).toBe(true);
  });
});
