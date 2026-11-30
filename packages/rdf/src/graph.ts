// SPDX-License-Identifier: Apache-2.0
// Turns the project's own JSON-LD into triples, so that every format has the
// same graph. This is not a general JSON-LD reader: it accepts the forms our
// exports use and stops at anything else instead of leaving it out.

export type RdfTerm =
  | { kind: "iri"; value: string }
  | { kind: "blank"; value: string }
  | { kind: "literal"; value: string; datatype?: string; language?: string };

export interface RdfTriple {
  subject: Exclude<RdfTerm, { kind: "literal" }>;
  /** Full IRI. */
  predicate: string;
  object: RdfTerm;
}

export interface RdfGraph {
  prefixes: Readonly<Record<string, string>>;
  triples: readonly RdfTriple[];
}

type Json = Record<string, unknown>;

const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const XSD = "http://www.w3.org/2001/XMLSchema#";
const NODE_KEYWORDS = new Set(["@id", "@type"]);
const isObject = (value: unknown): value is Json => value !== null && typeof value === "object" && !Array.isArray(value);

/** An absolute IRI without characters that could end it in a file. */
export function checkIri(value: string): string {
  if (!/^[a-z][a-z0-9+.-]*:[^\s]+$/i.test(value) || /[\u0000- <>"{}|^`\\]|[\uD800-\uDFFF]/u.test(value)) {
    throw new Error("Expected a safe absolute IRI.");
  }
  return value;
}

/** A language tag such as "de" or "de-AT". Checks its form, not whether it is registered. */
export function checkLanguage(value: string): string {
  if (!/^[A-Za-z]{1,8}(-[A-Za-z0-9]{1,8})*$/.test(value)) throw new Error("Invalid language tag.");
  return value;
}

export function jsonLdToGraph(document: object): RdfGraph {
  const { "@context": context, "@graph": nodes, ...rest } = document as Json;
  if (!isObject(context) || !Array.isArray(nodes) || Object.keys(rest).length > 0) {
    throw new Error("Expected a JSON-LD document with only @context and @graph.");
  }
  const prefixes: Record<string, string> = {};
  for (const [prefix, iri] of Object.entries(context)) {
    if (!/^[a-z][a-z0-9]*$/.test(prefix) || typeof iri !== "string") throw new Error("Expected only prefixes in @context.");
    prefixes[prefix] = checkIri(iri);
  }

  /** "mtl:Norm" → full IRI. Absolute addresses stay as they are. */
  const expand = (value: unknown): string => {
    if (typeof value !== "string") throw new Error("Expected an IRI.");
    const colon = value.indexOf(":");
    const prefix = value.slice(0, colon);
    if (colon > 0 && !value.startsWith("//", colon + 1) && Object.hasOwn(prefixes, prefix)) {
      return checkIri(prefixes[prefix] + value.slice(colon + 1));
    }
    if (!/^https?:\/\//.test(value)) throw new Error("Expected a known prefix or a web address.");
    return checkIri(value);
  };

  const triples: RdfTriple[] = [];
  let blanks = 0;

  function literal(value: Json): RdfTerm {
    const { "@value": text, "@type": type, "@language": language, ...other } = value;
    if (typeof text !== "string" || Object.keys(other).length > 0 || (type !== undefined && language !== undefined)) {
      throw new Error("Unsupported JSON-LD value.");
    }
    if (language !== undefined) {
      if (typeof language !== "string") throw new Error("Invalid language tag.");
      return { kind: "literal", value: text, language: checkLanguage(language) };
    }
    return { kind: "literal", value: text, ...(type === undefined ? {} : { datatype: expand(type) }) };
  }

  function object(value: unknown): RdfTerm {
    if (typeof value === "string") return { kind: "literal", value };
    if (typeof value === "boolean") return { kind: "literal", value: String(value), datatype: `${XSD}boolean` };
    if (typeof value === "number" && Number.isSafeInteger(value)) {
      return { kind: "literal", value: String(value), datatype: `${XSD}integer` };
    }
    if (!isObject(value)) throw new Error("Unsupported JSON-LD value.");
    if ("@value" in value) return literal(value);
    return node(value);
  }

  function node(value: Json): RdfTriple["subject"] {
    const subject: RdfTriple["subject"] = "@id" in value
      ? { kind: "iri", value: expand(value["@id"]) }
      : { kind: "blank", value: `b${blanks++}` };
    for (const type of value["@type"] === undefined ? [] : [value["@type"]].flat()) {
      triples.push({ subject, predicate: RDF_TYPE, object: { kind: "iri", value: expand(type) } });
    }
    for (const [key, entry] of Object.entries(value)) {
      if (NODE_KEYWORDS.has(key) || entry === undefined) continue;
      if (key.startsWith("@")) throw new Error("Unsupported JSON-LD keyword.");
      const predicate = expand(key);
      for (const item of Array.isArray(entry) ? entry : [entry]) {
        triples.push({ subject, predicate, object: object(item) });
      }
    }
    return subject;
  }

  for (const entry of nodes) {
    if (!isObject(entry) || !("@id" in entry)) throw new Error("Every top-level node needs an @id.");
    node(entry);
  }
  return { prefixes, triples };
}
