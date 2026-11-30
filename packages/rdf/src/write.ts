// SPDX-License-Identifier: Apache-2.0
// Writes N-Triples and Turtle. The same graph always gives the same text.
import { checkIri, checkLanguage, type RdfGraph, type RdfTerm } from "./graph.js";

const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const ESCAPES: Readonly<Record<string, string>> = {
  "\\": "\\\\", '"': '\\"', "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b", "\f": "\\f",
};

function quoted(text: string): string {
  if (/[\uD800-\uDFFF]/u.test(text)) throw new Error("Text contains half a Unicode character.");
  const escaped = text.replace(/[\\"\u0000-\u001f\u007f]/g, (c) => ESCAPES[c] ?? `\\u${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  return `"${escaped}"`;
}

function term(value: RdfTerm, iri: (value: string) => string): string {
  if (value.kind === "iri") return iri(value.value);
  if (value.kind === "blank") {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(value.value)) throw new Error("Expected a simple blank node name.");
    return `_:${value.value}`;
  }
  if (value.language !== undefined) {
    if (value.datatype !== undefined) throw new Error("A text has a language or a datatype, not both.");
    return `${quoted(value.value)}@${checkLanguage(value.language)}`;
  }
  return value.datatype !== undefined ? `${quoted(value.value)}^^${iri(value.datatype)}` : quoted(value.value);
}

const fullIri = (value: string) => `<${checkIri(value)}>`;

/** One triple per line. */
export function toNTriples({ triples }: RdfGraph): string {
  return triples.map((t) => `${term(t.subject, fullIri)} ${fullIri(t.predicate)} ${term(t.object, fullIri)} .\n`).join("");
}

/** Grouped by subject, with short names where they are safe. */
export function toTurtle({ prefixes, triples }: RdfGraph): string {
  const namespaces = Object.entries(prefixes);
  if (namespaces.some(([prefix]) => !/^[a-z][a-z0-9]*$/.test(prefix))) throw new Error("Expected simple prefixes.");
  const iri = (value: string) => {
    for (const [prefix, namespace] of namespaces) {
      const local = value.startsWith(namespace) ? value.slice(namespace.length) : "";
      if (/^[A-Za-z_][A-Za-z0-9_-]*$/.test(local)) return `${prefix}:${local}`;
    }
    return fullIri(value);
  };
  const subjects = new Map<string, string[]>();
  for (const t of triples) {
    const subject = term(t.subject, iri);
    const line = `${t.predicate === RDF_TYPE ? "a" : iri(t.predicate)} ${term(t.object, iri)}`;
    const lines = subjects.get(subject);
    if (lines) lines.push(line);
    else subjects.set(subject, [line]);
  }
  return [
    ...namespaces.map(([prefix, namespace]) => `@prefix ${prefix}: ${fullIri(namespace)} .\n`),
    ...[...subjects].map(([subject, lines]) => `\n${subject}\n  ${lines.join(" ;\n  ")} .\n`),
  ].join("");
}
