// SPDX-License-Identifier: Apache-2.0
// A small RDF graph and two writers. No dependencies, files, network or clock.
export { checkIri, checkLanguage, jsonLdToGraph, type RdfGraph, type RdfTerm, type RdfTriple } from "./graph.js";
export { toNTriples, toTurtle } from "./write.js";
