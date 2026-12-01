// SPDX-License-Identifier: Apache-2.0
// Invented release for the SHACL checks: the "Pfannkuchenverordnung". It is no
// law. Its statuses are made up to show that the rules also accept disputes.
// Prints Turtle: node fixtures/shacl/release.ts
import { releaseRelationId } from "@mappingthelaw/core";
import type { ExportRelease } from "@mappingthelaw/open-data";
import { toTurtle } from "@mappingthelaw/rdf";
import { releaseToRdf } from "@mappingthelaw/release-rdf";

type Relation = ExportRelease["relations"][number];
const relation = (s: string, p: string, o: string, rest: Pick<Relation, "applicability" | "evidence" | "evidenceStatus">): Relation =>
  ({ id: releaseRelationId(s, p, o), s, p, o, ...rest });

const relations: Relation[] = [
  relation("concept:PFANNKUCHEN", "requires", "concept:TEIG", {
    applicability: { mode: "bounded", from: "2026-01-01", until: "2026-12-31" },
    evidence: [{ kind: "authored", fundstelle: "§ 1 Abs. 1 PfannkuchenV (erfunden)", url: null, quellenstand: "2026-11-30" }],
    evidenceStatus: "geprueft",
  }),
  relation("concept:PFANNKUCHEN", "governed_by", "norm:pfannkuchenv_1", {
    applicability: { mode: "open_ended", from: "2026-01-01" }, evidence: [], evidenceStatus: "ausstehend",
  }),
  relation("concept:BACKWARE", "broader_than", "concept:PFANNKUCHEN", {
    applicability: { mode: "atemporal" },
    evidence: [{ kind: "model_cited", fundstelle: "§ 2 PfannkuchenV (erfunden)", url: null, quellenstand: null }],
    evidenceStatus: "ausstehend",
  }),
  relation("concept:TEIG", "related_to", "concept:BACKWARE", {
    applicability: { mode: "unspecified" }, evidence: [], evidenceStatus: "ausstehend",
  }),
];
const statuses = ["strittig", "fachlich_bestaetigt", "offen", "korrektur_vorgeschlagen"];

export const pancakeRelease: ExportRelease = {
  manifest: { release: "0.0.0", knownAt: "2026-11-30", domain: "pfannkuchen" },
  concepts: [
    { id: "BACKWARE", label: "Backware", definition: null },
    { id: "PFANNKUCHEN", label: "Pfannkuchen", definition: "Flach oder rund. Darüber wird gestritten." },
    { id: "TEIG", label: "Teig", definition: null },
  ],
  norms: [{ key: "pfannkuchenv_1", fundstelle: "§ 1 PfannkuchenV (erfunden)", url: null, quellenstand: "2026-11-30" }],
  relations,
  modelAssessments: [{ relationId: relations[0]!.id, asked: 3, answered: 2, agree: 1, carried: 0, reject: 1, counterProposal: 0, score: 0.5, band: "model_uncertain" }],
  expertStatus: relations.map(({ id }, index) => ({ relationId: id, status: statuses[index]! })),
};

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/"))) process.stdout.write(toTurtle(releaseToRdf(pancakeRelease)));
