// SPDX-License-Identifier: Apache-2.0
import {
  relationDigest, releaseRelationId, tallyRelation,
  type ExpertProfile, type OrderedExpertVote,
} from "@mappingthelaw/core";
import { assessConnection, type ReferenceRelease } from "./mitwirkung.ts";

const s = "concept:test-nachweisabgabe";
const p = "requires";
const o = "concept:test-deckblatt";
const relation = {
  id: releaseRelationId(s, p, o),
  s, p, o,
  applicability: { mode: "atemporal" },
  evidenceStatus: "geprueft",
  evidence: [{
    fundstelle: "Fiktiver Übungsablauf, Schritt 1",
    quellenstand: "2026-11-20",
  }],
} satisfies ReferenceRelease["relations"][number];

// These invented profiles and votes are never read from or written to a release.
const profiles: ExpertProfile[] = [
  { id: "test-a", role: "sozialberatung", verified: true },
  { id: "test-b", role: "wissenschaft", verified: true },
  { id: "test-c", role: "verwaltung", verified: true },
];

export function fictionalJobcenter() {
  const digest = relationDigest(relation);
  const votes: OrderedExpertVote[] = profiles.map(({ id }, index) => ({
    order: index + 1,
    vote: {
      id: `test-stimme-${index + 1}`,
      expertId: id,
      relationId: relation.id,
      relationDigest: digest,
      choice: "zustimmen",
      statement: "Testregel zur Abgabe eines Übungsnachweises",
    },
  }));
  const experts = Object.fromEntries(profiles.map((profile) => [profile.id, profile]));
  const tally = tallyRelation(relation, votes, experts);

  return {
    subject: "Die Abgabe eines Übungsnachweises",
    object: "ein Deckblatt mit der Aufschrift „Nur Übung“",
    approvals: tally.agree,
    ...assessConnection(relation, tally, new Map()),
  };
}
