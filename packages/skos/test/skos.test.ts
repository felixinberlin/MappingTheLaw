// SPDX-License-Identifier: Apache-2.0
import { toNTriples, toTurtle } from "@mappingthelaw/rdf";
import { describe, expect, it } from "vitest";
import { pfannkuchen } from "../../../fixtures/pfannkuchen/vocabulary.ts";
import { checkSkos, skosToGraph, type SkosConcept, type SkosLabel } from "../src/index.js";

const de = (text: string): SkosLabel => ({ text, language: "de" });
const en = (text: string): SkosLabel => ({ text, language: "en" });
const concept = (over: Partial<SkosConcept> = {}): SkosConcept => ({ iri: "urn:example:a", preferred: [en("love")], ...over });
const codes = (...concepts: SkosConcept[]) => checkSkos({ concepts }).map((f) => `${f.level}:${f.code}`);

describe("labels, with examples from the SKOS Reference", () => {
  it.each([
    ["10: several languages and roles", concept({
      preferred: [en("animals"), { text: "animaux", language: "fr" }], alternative: [en("fauna"), { text: "faune", language: "fr" }], hidden: [en("aminals")],
    })],
    ["18: related language tags", concept({ preferred: [en("color"), { text: "color", language: "en-US" }, { text: "colour", language: "en-GB" }] })],
    ["19: the same text in two language tags", concept({ alternative: [{ text: "love", language: "en-GB" }] })],
  ])("accepts example %s", (_, value) => expect(codes(value)).toEqual([]));

  it.each([
    ["12: two preferred labels in one language", concept({ preferred: [en("love"), en("adoration")] }), "several_preferred_labels"],
    ["13: preferred and alternative", concept({ alternative: [en("love")] }), "label_in_two_roles"],
    ["14: alternative and hidden", concept({ preferred: [en("x")], alternative: [en("love")], hidden: [en("love")] }), "label_in_two_roles"],
    ["15: preferred and hidden", concept({ hidden: [en("love")] }), "label_in_two_roles"],
  ])("rejects example %s", (_, value, code) => {
    expect(codes(value)).toEqual([`error:${code}`]);
    expect(() => skosToGraph({ concepts: [value] })).toThrow(code);
  });

  it("only warns about example 17: no preferred label", () => {
    const value = concept({ preferred: [], alternative: [en("adoration"), en("desire")] });
    expect(codes(value)).toEqual(["warning:no_preferred_label"]);
    expect(skosToGraph({ concepts: [value] }).triples).toHaveLength(3);
  });

  it("ignores upper and lower case in language tags, but not in texts", () => {
    expect(codes(concept({ preferred: [de("a"), { text: "b", language: "DE" }] }))).toEqual(["error:several_preferred_labels"]);
    expect(codes(concept({ alternative: [{ text: "love", language: "EN" }] }))).toEqual(["error:label_in_two_roles"]);
    expect(codes(concept({ alternative: [en("Love")] }))).toEqual([]);
    expect(toNTriples(skosToGraph({ concepts: [concept({ preferred: [{ text: "x", language: "de-AT" }] })] }))).toContain('"x"@de-at');
  });

  it("treats labels without a language as their own group", () => {
    expect(codes(concept({ preferred: [{ text: "a" }, de("a")] }))).toEqual([]);
    expect(codes(concept({ preferred: [{ text: "a" }, { text: "b" }] }))).toEqual(["error:several_preferred_labels"]);
  });

  it("writes a repeated label once", () => {
    const graph = skosToGraph({ concepts: [concept({ preferred: [en("love"), en("love")], alternative: [en("x"), { text: "x", language: "EN" }] })] });
    expect(graph.triples).toHaveLength(3);
  });
});

describe("addresses and texts", () => {
  it("uses only the caller's addresses", () => {
    const text = toTurtle(skosToGraph({ scheme: { iri: "urn:example:scheme", titles: [de("Meins")] }, concepts: [concept()] }));
    expect(text).toContain("<urn:example:a>");
    expect(text).toContain("skos:inScheme <urn:example:scheme>");
    expect(text).not.toContain("mappingthelaw");
    expect(toTurtle(skosToGraph({ concepts: [concept()] }))).not.toContain("inScheme");
  });

  it.each(["", "a", "/a", "skos:Concept", "javascript:alert(1)", "file:///etc/passwd", "https://", "urn:x> <urn:y> <urn:z"])("rejects the address %j", (iri) => {
    expect(codes(concept({ iri }))).toEqual(["error:invalid_address"]);
  });

  it("rejects repeated addresses, also between a concept and its scheme", () => {
    expect(checkSkos({ concepts: [concept(), concept({ preferred: [en("other")] })] })).toEqual([{ level: "error", code: "repeated_address", concepts: [0, 1] }]);
    expect(checkSkos({ scheme: { iri: "urn:example:a", titles: [] }, concepts: [concept()] })).toEqual([{ level: "error", code: "repeated_address", concepts: [0] }]);
  });

  it("rejects empty or broken texts and invalid languages, and checks the scheme too", () => {
    expect(codes(concept({ alternative: [en(" ")] }))).toEqual(["error:empty_text"]);
    expect(codes(concept({ notation: "" }))).toEqual(["error:empty_text"]);
    expect(codes(concept({ definitions: [en("\ud800")] }))).toEqual(["error:invalid_text"]);
    expect(codes(concept({ hidden: [{ text: "x", language: 'de> . <urn:x>' }] }))).toEqual(["error:invalid_language"]);
    expect(checkSkos({ scheme: { iri: "x", titles: [en("")], license: "y" }, concepts: [] }).map((f) => f.code)).toEqual(["invalid_address", "invalid_address", "empty_text"]);
  });

  it("never repeats labels or addresses in errors", () => {
    let message = "";
    try {
      skosToGraph({ concepts: [concept({ iri: "urn:secret:address", alternative: [en("secret")], hidden: [en("secret")] })] });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toBe("Invalid SKOS vocabulary: label_in_two_roles (concepts 0)");
  });
});

describe("the great pancake dispute", () => {
  it("warns about the shared word and keeps two separate concepts", () => {
    expect(checkSkos(pfannkuchen)).toEqual([{ level: "warning", code: "shared_preferred_label", concepts: [0, 1] }]);
    const text = toTurtle(skosToGraph(pfannkuchen));
    expect(text.match(/a skos:Concept /g)).toHaveLength(2);
    expect(text).not.toMatch(/skos:(broader|narrower|related|\w+Match)/);
    expect(text).toContain('skos:prefLabel "Krapfen"@de-at');
    expect(toTurtle(skosToGraph(pfannkuchen))).toBe(text);
  });

  it("warns about a shared code only inside a scheme", () => {
    const concepts = pfannkuchen.concepts.map((entry) => ({ ...entry, notation: "P1" }));
    expect(checkSkos({ ...pfannkuchen, concepts }).map((f) => f.code)).toEqual(["shared_preferred_label", "shared_notation"]);
    expect(checkSkos({ concepts }).map((f) => f.code)).toEqual(["shared_preferred_label"]);
  });
});
