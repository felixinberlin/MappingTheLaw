// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseSssomTsv } from "@mappingthelaw/term-links";
import { assessScenario, mappings, scenarios } from "../fixtures/synthetic-standards/fixture.ts";
import { standardsExports } from "../fixtures/synthetic-standards/exports.ts";
import { syntheticPersonas } from "../fixtures/synthetic-standards/personas.ts";

describe("shared synthetic standards example", () => {
  it("uses five personas and applies the production voting rules", () => {
    expect(new Set(Object.values(syntheticPersonas).map(persona => persona.id)).size).toBe(5);
    const [solo, confirmed, disputed, revised] = scenarios.map(assessScenario);
    expect(solo).toMatchObject({ status: "offen", decisive: 1 });
    expect(confirmed).toMatchObject({ status: "fachlich_bestaetigt", decisive: 3, abstain: 1 });
    expect(confirmed!.hints.map(entry => entry.expert.id)).toEqual([syntheticPersonas.guest.id]);
    expect(disputed).toMatchObject({ status: "strittig", agree: 2, reject: 1, abstain: 1 });
    expect(revised).toMatchObject({ status: "offen", counted: 0 });
    expect(revised!.stale).toHaveLength(5);
    for (const tally of [solo, confirmed, disputed, revised]) expect(tally!.invalid).toEqual([]);
  });

  it("preserves mapping predicates and simulated review metadata", () => {
    const { mappingsTsv } = standardsExports();
    expect(parseSssomTsv(mappingsTsv).links).toEqual(
      expect.arrayContaining([...mappings.links]),
    );
    expect(() => parseSssomTsv(mappingsTsv.replace("mtl_review_status=reviewed", "mtl_review_status=proposed")))
      .toThrow(/exact matches require human review/);
  });

  it("exports deterministic, explicitly simulated provenance without claiming Git origin", () => {
    const { provenance } = standardsExports();
    expect(standardsExports().provenance).toBe(provenance);
    expect(provenance.match(/mtl:synthetic "true"\^\^xsd:boolean/g)).toHaveLength(6);
    expect(provenance).not.toContain("mtl:gitCommit");
  });
});
