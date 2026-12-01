// SPDX-License-Identifier: Apache-2.0
// Offline checks for S14 LegalRuleML specification and synthetic XML fixture.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assertKeinVersprechen } from "../packages/core/src/index.ts";

const spec = readFileSync(new URL("../docs/notes/s14-legalruleml-rules.md", import.meta.url), "utf8");
const xml = readFileSync(new URL("../fixtures/legalruleml/synthetic-example.lrml.xml", import.meta.url), "utf8");

describe("S14 LegalRuleML specification and synthetic example", () => {
  it("documents prerequisites, stop-conditions, and passes wording rules", () => {
    assertKeinVersprechen(spec);
    for (const term of [
      "fachlich_bestaetigt",
      "geprueft",
      "Ermessen",
      "Unbestimmte Rechtsbegriffe",
      "Overrides",
      "unspecified",
      "synthetic-example.lrml.xml",
    ]) {
      expect(spec).toContain(term);
    }
  });

  it("uses safe synthetic LegalRuleML 1.0 XML with Overrides and no Release 0.1.0 relations", () => {
    expect(xml).not.toMatch(/<!(?:DOCTYPE|ENTITY|ELEMENT|ATTLIST)\b/i);
    expect(xml).toContain('xmlns:lrml="http://docs.oasis-open.org/legalruleml/ns/v1.0/"');
    expect(xml).toContain('xmlns:ruleml="http://ruleml.org/spec"');
    for (const element of [
      "<lrml:LegalSources>",
      "<lrml:References>",
      "<lrml:TemporalCharacteristics",
      "<lrml:PrescriptiveStatement",
      "<lrml:Overrides ",
    ]) {
      expect(xml).toContain(element);
    }
    expect(xml).toContain("https://example.invalid/");
    expect(xml).not.toContain("rel:sha256:");
    expect(xml).not.toContain("mappingthelaw.org");
  });
});
