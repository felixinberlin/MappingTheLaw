// SPDX-License-Identifier: Apache-2.0
// Both the local Explorer and the offline export use this same review graph.
import { relationDigest, releaseRelationId, releaseToPackage, type GraphPackage, type ReleaseFiles } from "@mappingthelaw/core";
import manifest from "../../releases/0.1.0/manifest.json" with { type: "json" };
import concepts from "../../releases/0.1.0/concepts.json" with { type: "json" };
import norms from "../../releases/0.1.0/norms.json" with { type: "json" };
import relations from "../../releases/0.1.0/relations.json" with { type: "json" };
import modelAssessments from "../../releases/0.1.0/model-assessments.json" with { type: "json" };
import expertStatus from "../../releases/0.1.0/expert-status.json" with { type: "json" };
import { conceptChanges, date, newConcepts, newNorms, proposals, replace } from "./statements.ts";

type Relation = ReleaseFiles["relations"][number];
const draft = "brennholz-pruefstand";
const baseline = { manifest, concepts, norms, relations, modelAssessments } as ReleaseFiles;

function ordered<T>(items: T[], key: (item: T) => string): T[] {
  return items.sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
}

export function reviewGraph() {
  const replacedIds = new Set(replace.map(({ s, p, o }) => releaseRelationId(`concept:${s}`, p, `concept:${o}`)));
  const settledIds = new Set(expertStatus.filter(row => row.status !== "offen").map(row => row.relationId));
  for (const id of replacedIds) {
    if (!baseline.relations.some(relation => relation.id === id) || settledIds.has(id)) {
      throw new Error(`The targeted relation is missing or has expert review: ${id}`);
    }
  }
  const changes = new Map(conceptChanges.map(change => [change.id, change]));
  for (const id of changes.keys()) {
    if (!baseline.concepts.some(concept => concept.id === id)) throw new Error(`Unknown concept: ${id}`);
  }
  const kept = baseline.relations.filter(row => !replacedIds.has(row.id));
  const added = proposals.map(row => ({ ...row, id: releaseRelationId(row.s, row.p, row.o) }));
  const addedStatus = added.map(row => ({
    relationId: row.id,
    relationDigest: relationDigest({
      ...row,
      evidence: row.evidence.map(e => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })),
    }),
    status: "offen",
  }));
  const affected = new Set(conceptChanges.map(row => `concept:${row.id}`));
  const applicableModels = new Set(kept.filter(row => !affected.has(row.s) && !affected.has(row.o)).map(row => row.id));
  const candidateRelations = ordered<Relation>([...kept, ...added], r => r.id);
  return {
    manifest: { release: draft, basedOn: manifest.release, knownAt: date, domain: manifest.domain },
    concepts: ordered([...baseline.concepts.map(row => ({ ...row, ...changes.get(row.id) })), ...newConcepts], row => row.id),
    norms: ordered([...baseline.norms, ...newNorms], row => row.key),
    relations: candidateRelations,
    modelAssessments: baseline.modelAssessments.filter(a => applicableModels.has(a.relationId)),
    expertStatus: ordered([...expertStatus.filter(row => !replacedIds.has(row.relationId)), ...addedStatus], row => row.relationId),
  };
}

export function reviewPackage(): GraphPackage {
  return {
    ...releaseToPackage(reviewGraph()),
    package: "Prüfgraph Brennholz",
    source: { repository: "Mapping the Law", commit: `Release ${manifest.release} + ${draft}` },
    note: "Lokaler Prüfstand. Neue Verbindungen sind fachlich offen. Lieferkosten, Einlagerung und wiederkehrende Hilfe werden einzeln geprüft.",
  };
}
