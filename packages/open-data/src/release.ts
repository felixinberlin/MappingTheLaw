// SPDX-License-Identifier: Apache-2.0
// What the exports read: a release with the derived expert status of every
// relation. Nothing is exported without it.
import { requireNotUncleared, type ReleaseFiles } from "@mappingthelaw/core";

export interface ExpertStatusEntry {
  relationId: string;
  status: string;
}

export interface ExportRelease extends ReleaseFiles {
  expertStatus: readonly ExpertStatusEntry[];
}

type Relation = ReleaseFiles["relations"][number];
type Assessment = ReleaseFiles["modelAssessments"][number];

export interface ExportStatement {
  relation: Relation;
  expertStatus: string;
  models: Assessment | undefined;
}

/** For all exports: stops when rights are not cleared. Every relation with its expert status. Stops when one has none, instead of assuming a status. */
export function statements(release: ExportRelease): ExportStatement[] {
  requireNotUncleared(release.manifest);
  const status = new Map(release.expertStatus.map((s) => [s.relationId, s.status]));
  const models = new Map(release.modelAssessments.map((m) => [m.relationId, m]));
  return release.relations.map((relation) => {
    const expertStatus = status.get(relation.id);
    if (!expertStatus) throw new Error(`No expert status for ${relation.id}`);
    return { relation, expertStatus, models: models.get(relation.id) };
  });
}

/** "model result, no expert review": stated wherever a format shows a model value. */
export const MODEL_NOTE = "Modellergebnis, keine Fachprüfung und keine Wahrscheinlichkeit";
