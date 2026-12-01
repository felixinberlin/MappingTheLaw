// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toTurtle } from "@mappingthelaw/rdf";
import {
  checkCpsvService,
  cpsvServicesToGraph,
  fimExampleToCpsvInput,
  type CpsvServiceInput,
  type FimServiceExample,
} from "../src/index.js";

const validAuthority = {
  id: "https://example.invalid/org/musterbehoerde",
  name: "Musterbehörde für Sozialleistungen",
  spatial: { id: "https://example.invalid/atu/de" },
};

const validService: CpsvServiceInput = {
  id: "https://example.invalid/service/99007030000000",
  identifier: "99007030000000",
  name: "Einstiegsgeld zur Eingliederung in Arbeit",
  description: "Synthetische Beschreibung einer Leistung nach § 16b SGB II.",
  competentAuthority: validAuthority,
  legalResources: [{ id: "https://example.invalid/norm/sgb2_16b", label: "§ 16b SGB II" }],
  releaseStatus: 6,
};

describe("@mappingthelaw/cpsv", () => {
  it("exports valid CPSV-AP 3.1.0 Turtle deterministically", () => {
    const first = cpsvServicesToGraph([validService]);
    expect(first.findings).toEqual([]);
    expect(first.emittedServices).toBe(1);
    expect(first.skippedServices).toBe(0);

    const ttl = toTurtle(first.graph);
    expect(ttl).toContain("a cpsv:PublicService");
    expect(ttl).toContain('dct:identifier "99007030000000"');
    expect(ttl).toContain('dct:title "Einstiegsgeld zur Eingliederung in Arbeit"@de');
    expect(ttl).toContain("m8g:hasCompetentAuthority <https://example.invalid/org/musterbehoerde>");
    expect(ttl).toContain("a m8g:PublicOrganisation");
    expect(ttl).toContain("a eli:LegalResource");
    expect(toTurtle(cpsvServicesToGraph([validService]).graph)).toBe(ttl);
  });

  it("reports missing authority and description on real FIM examples without inventing them", () => {
    const raw = JSON.parse(
      readFileSync(new URL("../../../data/links/fim-beispiele.json", import.meta.url), "utf8"),
    ) as { links: FimServiceExample[] };
    expect(raw.links).toHaveLength(3);

    const inputs = raw.links.map((entry) => fimExampleToCpsvInput(entry));
    const result = cpsvServicesToGraph(inputs);
    expect(result.emittedServices).toBe(0);
    expect(result.skippedServices).toBe(3);
    expect(result.graph.triples).toEqual([]);

    const codes = new Set(result.findings.map((f) => f.code));
    expect(codes).toEqual(new Set(["missing_description", "missing_competent_authority"]));

    // When explicit synthetic metadata is supplied, all 3 FIM examples emit cleanly.
    const enriched = raw.links.map((entry) =>
      fimExampleToCpsvInput(entry, {
        description: `Synthetische Beschreibung zu ${entry.key}.`,
        competentAuthority: validAuthority,
      }),
    );
    const ok = cpsvServicesToGraph(enriched);
    expect(ok.emittedServices).toBe(3);
    expect(ok.skippedServices).toBe(0);
    expect(ok.findings).toEqual([]);
  });

  it("handles umlauts, quotes, line breaks, and empty lists safely", () => {
    expect(cpsvServicesToGraph([]).graph.triples).toEqual([]);
    const result = cpsvServicesToGraph([{
      ...validService,
      name: "Leistung „Mitwirkung“ — Prüfung\nZeile 2",
      description: "Beschreibung mit Umlauten äöüß und „Anführungszeichen“.",
    }]);
    expect(result.emittedServices).toBe(1);
    const ttl = toTurtle(result.graph);
    expect(ttl).toContain("äöüß");
    expect(ttl).toContain("\\nZeile 2");
  });

  it("warns on non-gold FIM releaseStatus and rejects missing spatial or bad IRIs without echoing input", () => {
    const draftFindings = checkCpsvService({ ...validService, releaseStatus: 1 });
    expect(draftFindings).toHaveLength(1);
    expect(draftFindings[0]!.severity).toBe("warning");
    expect(draftFindings[0]!.code).toBe("unreleased_service");

    const badInput: CpsvServiceInput = {
      id: "not a safe iri <secret>",
      identifier: "",
      name: "",
      competentAuthority: { id: "bad iri", name: "" },
    };
    const errors = checkCpsvService(badInput);
    expect(errors.map((f) => f.code)).toContain("invalid_iri");
    expect(errors.map((f) => f.code)).toContain("missing_authority_spatial");
    expect(errors.every((f) => !f.message.includes("<secret>"))).toBe(true);
  });
});
