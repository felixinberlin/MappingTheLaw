// SPDX-License-Identifier: Apache-2.0
import {
  relationDigest, releaseRelationId, tallyRelation,
  type ExpertProfile, type OrderedExpertVote,
} from "@mappingthelaw/core";
import { evaluate, nextQuestions, type DecisionMap, type LeafValues, type Truth } from "@mappingthelaw/ruml";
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

// An invented rule for the same practice case, in the shape of a RUML rule map: what is still missing, most decisive first.
const practiceRule: DecisionMap = { nodes: {
  "1": { label: "Übungsnachweis vollständig", operator: "AND", children: ["2", "3", "4"] },
  "2": { label: "Deckblatt „Nur Übung“" },
  "3": { label: "Unterschrift oder Stempel", operator: "OR", children: ["5", "6"] },
  "4": { label: "Abgabedatum" },
  "5": { label: "Unterschrift" },
  "6": { label: "Stempel" },
} };
const practiceAnswers: LeafValues = { "2": "true" };

const labelOf = (id: string) => practiceRule.nodes[id]?.label ?? id;
const parentOf = (id: string) =>
  Object.keys(practiceRule.nodes).find((node) => practiceRule.nodes[node]?.children?.includes(id));

export interface PracticeQuestion {
  readonly label: string;
  /** "result": one answer can decide the whole rule; "part": it can decide `part`; undefined: it decides nothing alone. */
  readonly decides?: "result" | "part";
  readonly part?: string;
}

/** Every question that can still change the result, the most decisive first. */
export function practiceChecklist(): { given: string[]; result: Truth; questions: PracticeQuestion[] } {
  return {
    given: Object.keys(practiceAnswers).map(labelOf),
    result: evaluate(practiceRule, practiceAnswers)["1"]!,
    questions: nextQuestions(practiceRule, practiceAnswers).map(({ leaf, weight }): PracticeQuestion => {
      const parent = parentOf(leaf);
      if (weight === 2) return { label: labelOf(leaf), decides: "result" };
      if (weight === 1 && parent) return { label: labelOf(leaf), decides: "part", part: labelOf(parent) };
      return { label: labelOf(leaf) };
    }),
  };
}
