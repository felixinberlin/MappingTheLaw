// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { jsonLdToGraph, toNTriples, toTurtle, type RdfGraph, type RdfTerm } from "../src/index.js";

const context = { ex: "https://example.invalid/", xsd: "http://www.w3.org/2001/XMLSchema#" };
const one = (value: unknown) => jsonLdToGraph({ "@context": context, "@graph": [{ "@id": "ex:a", "ex:p": value }] });

describe("writing values", () => {
  it("cannot be broken out of by a text", () => {
    const text = 'a" . <x:y> <x:z> "\\\n\r\t\b\f\u0001 ä 😀';
    for (const write of [toNTriples, toTurtle]) {
      expect(write(one(text))).toContain('"a\\" . <x:y> <x:z> \\"\\\\\\n\\r\\t\\b\\f\\u0001 ä 😀"');
    }
    expect(toNTriples(one(text)).trimEnd().split("\n")).toHaveLength(1);
    expect(() => toNTriples(one("\ud800"))).toThrow("half a Unicode character");
  });

  it("keeps types, languages and nested nodes", () => {
    expect(toNTriples(one([true, 3, { "@value": "x", "@language": "de" }, { "@value": "2026-10-11", "@type": "xsd:date" }, { "ex:q": "y" }]))).toBe([
      '<https://example.invalid/a> <https://example.invalid/p> "true"^^<http://www.w3.org/2001/XMLSchema#boolean> .',
      '<https://example.invalid/a> <https://example.invalid/p> "3"^^<http://www.w3.org/2001/XMLSchema#integer> .',
      '<https://example.invalid/a> <https://example.invalid/p> "x"@de .',
      '<https://example.invalid/a> <https://example.invalid/p> "2026-10-11"^^<http://www.w3.org/2001/XMLSchema#date> .',
      '_:b0 <https://example.invalid/q> "y" .',
      "<https://example.invalid/a> <https://example.invalid/p> _:b0 .",
      "",
    ].join("\n"));
  });

  it.each([
    ["a decimal", 0.5], ["null", null], ["an unknown keyword", { "@list": [] }], ["an unknown prefix", { "@id": "foo:bar" }],
    ["an unsafe address", { "@id": "https://example.invalid/> <x:y" }], ["a script address", { "@id": "javascript:alert(1)" }],
    ["type and language together", { "@value": "x", "@type": "xsd:string", "@language": "de" }],
  ])("stops at %s instead of leaving it out", (_, value) => {
    expect(() => one(value)).toThrow();
  });
});

describe("graphs made by hand", () => {
  const hand = (object: RdfTerm, prefixes = {}): RdfGraph => ({
    prefixes, triples: [{ subject: { kind: "iri", value: "urn:example:a" }, predicate: "urn:example:p", object }],
  });
  it.each([
    ["a language", { kind: "literal", value: "x", language: 'de> . <urn:x> <urn:y> "z"' }],
    ["an empty language", { kind: "literal", value: "x", language: "" }],
    ["a language with a datatype", { kind: "literal", value: "x", language: "de", datatype: "urn:example:d" }],
    ["a blank node name", { kind: "blank", value: "b . <urn:x> <urn:y> <urn:z>" }],
    ["an address", { kind: "iri", value: "urn:x> <urn:y> <urn:z" }],
    ["a datatype", { kind: "literal", value: "x", datatype: "urn:d> . <urn:x> <urn:y> <urn:z" }],
  ] as [string, RdfTerm][])("cannot be broken out of by %s", (_, object) => {
    for (const write of [toNTriples, toTurtle]) expect(() => write(hand(object))).toThrow();
  });
  it("checks prefix names", () => {
    expect(() => toTurtle(hand({ kind: "literal", value: "x" }, { "a: <urn:x> .\n@prefix b": "urn:y:" }))).toThrow("simple prefixes");
  });
});
