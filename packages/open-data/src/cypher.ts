// SPDX-License-Identifier: Apache-2.0
// Cypher statements for Neo4j and compatible databases. The idea comes from
// the MIT-licensed AI Studio prototype (NOTICE); this version writes no
// identifiers of its own making and no values without their status.
import { statements, type ExportRelease } from "./release.js";

const ESCAPES: Readonly<Record<string, string>> = { "\\": "\\\\", "'": "\\'", "\n": "\\n", "\r": "\\r", "\t": "\\t" };

function value(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return "null";
  if (typeof v !== "string") return String(v);
  return `'${v.replace(/[\\'\n\r\t]/g, (c) => ESCAPES[c]!)}'`;
}

const properties = (entries: Record<string, string | number | boolean | null | undefined>) =>
  `{${Object.entries(entries).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => `${k}: ${value(v)}`).join(", ")}}`;

/** Labels and types cannot be quoted as values, so only known forms are written. */
function typeName(predicate: string): string {
  if (!/^[a-z]+(_[a-z]+)*$/.test(predicate)) throw new Error("Relation type cannot be used as a Cypher type");
  return predicate.toUpperCase();
}

function node(end: string): { label: string; id: string } {
  const kind = end.slice(0, end.indexOf(":"));
  if (kind !== "concept" && kind !== "norm") throw new Error("Unknown kind of relation end");
  return { label: kind === "norm" ? "Norm" : "Concept", id: end.slice(end.indexOf(":") + 1) };
}

export function releaseToCypher(release: ExportRelease): string {
  return [
    `// Mapping the Law, release ${release.manifest.release.replace(/[^\w.-]/g, "")}, CC BY 4.0`,
    "// expertStatus is the only expert review. modelScore is a model result: no expert review and no probability.",
    "CREATE CONSTRAINT concept_id IF NOT EXISTS FOR (c:Concept) REQUIRE c.id IS UNIQUE;",
    "CREATE CONSTRAINT norm_id IF NOT EXISTS FOR (n:Norm) REQUIRE n.id IS UNIQUE;",
    ...release.concepts.map((c) => `MERGE (n:Concept {id: ${value(c.id)}}) SET n += ${properties({ label: c.label, definition: c.definition })};`),
    ...release.norms.map((n) => `MERGE (n:Norm {id: ${value(n.key)}}) SET n += ${properties({ citation: n.fundstelle, url: n.url, sourceCheckedOn: n.quellenstand })};`),
    ...statements(release).map(({ relation: r, expertStatus, models }) => {
      const [from, to] = [node(r.s), node(r.o)];
      return `MATCH (a:${from.label} {id: ${value(from.id)}}), (b:${to.label} {id: ${value(to.id)}}) `
        + `MERGE (a)-[r:${typeName(r.p)} {id: ${value(r.id)}}]->(b) `
        + `SET r += ${properties({
          expertStatus, evidenceStatus: r.evidenceStatus, curatedByProject: Boolean(r.curation),
          validityMode: r.applicability.mode, validFrom: r.applicability.from, validUntil: r.applicability.until, modelScore: models?.score,
        })};`;
    }),
    "",
  ].join("\n");
}
