// SPDX-License-Identifier: Apache-2.0
import {
  releaseRelationId, shouldAbstain,
  type ExpertAssessment, type ReleaseFiles,
} from "@mappingthelaw/core";

type Relation = ReleaseFiles["relations"][number] & { scope?: string };
type Norm = ReleaseFiles["norms"][number];

export type ReferenceRelease = Pick<ReleaseFiles, "manifest" | "concepts" | "norms"> & {
  relations: readonly Relation[];
  expertStatus: readonly ExpertAssessment[];
};

// Only these two connections are in scope for the first question.
const relationIds = [
  releaseRelationId("concept:decision.versagung__ROW_270", "requires", "concept:procedure.mitwirkung.request__ROW_263"),
  releaseRelationId("concept:CONCEPT_VERSAGUNG_ENTZIEHUNG", "requires", "concept:CONCEPT_RECHTSFOLGENBELEHRUNG"),
];

function sourceDates(norms: readonly Norm[]) {
  const dates = new Map<string, string>();
  for (const { url, quellenstand } of norms) {
    if (url && quellenstand && quellenstand > (dates.get(url) ?? "")) {
      dates.set(url, quellenstand);
    }
  }
  return dates;
}

export function assessConnection(
  relation: Relation,
  assessment: Readonly<ExpertAssessment> | undefined,
  dates: ReadonlyMap<string, string>,
) {
  const expertDecision = shouldAbstain({
    ...relation,
    evidence: relation.evidence.map(({ fundstelle, quellenstand }) => ({
      fundstelle, quellenstand: quellenstand ?? "",
    })),
  }, assessment);

  // A newer check of the same source is visible even if the relation's digest
  // still matches. The URL identifies the document for this comparison.
  const citations = relation.evidence.map((citation) => {
    const latest = citation.url ? dates.get(citation.url) : undefined;
    const newerSourceDate = latest && citation.quellenstand && latest > citation.quellenstand
      ? latest : null;
    return { ...citation, newerSourceDate };
  });

  return {
    expertDecision,
    citations,
    canAnswer: !expertDecision.abstain && citations.every(({ newerSourceDate }) => !newerSourceDate),
  };
}

export function mitwirkungQuestion(release: ReferenceRelease) {
  const relations = new Map(release.relations.map((relation) => [relation.id, relation]));
  const assessments = new Map(release.expertStatus.map((status) => [status.relationId, status]));
  const labels = new Map(release.concepts.map(({ id, label }) => [`concept:${id}`, label]));
  const dates = sourceDates(release.norms);

  return relationIds.map((id) => {
    const relation = relations.get(id);
    const subject = relation && labels.get(relation.s);
    const object = relation && labels.get(relation.o);
    if (!relation || !subject || !object) throw new Error(`Verbindung zum Mitwirkungsbeispiel fehlt: ${id}`);

    return {
      id, subject, object,
      applicability: relation.applicability,
      evidenceStatus: relation.evidenceStatus,
      ...assessConnection(relation, assessments.get(id), dates),
    };
  });
}
