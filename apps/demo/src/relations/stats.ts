// SPDX-License-Identifier: Apache-2.0
// Counts the relations of a release for the article. Everything the page says in numbers comes from here.
import { modelsDisagree, PREDICATES, type KnownPredicate } from "@mappingthelaw/package-text";
import type { ModelAssessment } from "@mappingthelaw/core";
import { keyOf, type RelationKey } from "./examples.js";

type Mode = "atemporal" | "open_ended" | "bounded" | "unspecified";

export interface ReleaseRelation {
  id: string;
  s: string;
  p: string;
  o: string;
  applicability: { mode: string };
  evidence: { fundstelle: string; note?: string }[];
}

export interface ReleaseData {
  manifest: { release: string };
  concepts: { id: string; label: string }[];
  norms: { key: string; fundstelle: string }[];
  relations: ReleaseRelation[];
  modelAssessments: (ModelAssessment & { relationId: string })[];
  expertStatus: { relationId: string; status: string }[];
}

export interface TypeStats {
  type: KnownPredicate;
  count: number;
  /** The same type in the first release. */
  first: number;
  /** At least one model that answered did not support the relation. */
  disputed: number;
  /** At least one source is quoted word for word. */
  quoted: number;
  periods: Record<Mode, number>;
  /** The entry with the most relations of this type, when one stands out. */
  top?: { hash: string; label: string; count: number };
}

export interface ExampleRelation {
  id: string;
  type: KnownPredicate;
  subject: string;
  object: string;
  citation?: string;
}

export interface RelationStats {
  release: string;
  firstRelease: string;
  firstTotal: number;
  relations: number;
  concepts: number;
  norms: number;
  /** Relations no expert has decided yet. */
  open: number;
  disputed: number;
  quoted: number;
  /** All known types, most frequent first. */
  types: TypeStats[];
  /** What became of the loose links ("related_to") of the first release. */
  loose: { total: number; kept: number; sharpened: number; dropped: number };
  examples: Record<string, ExampleRelation>;
}

const isQuoted = (relation: ReleaseRelation) => relation.evidence.some((source) => source.note?.includes("„"));
const pairOf = (relation: ReleaseRelation) => [relation.s, relation.o].sort().join("|");

function topEntry(relations: ReleaseRelation[], labels: Map<string, string>): TypeStats["top"] {
  const counts = new Map<string, number>();
  for (const { s, o } of relations) for (const id of [s, o]) counts.set(id, (counts.get(id) ?? 0) + 1);
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  if (!first || first[1] < 3 || first[1] === second?.[1]) return undefined;
  const [id, count] = first;
  const [kind, name] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)];
  return { hash: `#${kind}=${encodeURIComponent(name)}`, label: labels.get(id) ?? name, count };
}

export function relationStats(current: ReleaseData, first: ReleaseData, examples: readonly RelationKey[]): RelationStats {
  const labels = new Map<string, string>([
    ...current.concepts.map((concept) => [`concept:${concept.id}`, concept.label] as const),
    ...current.norms.map((norm) => [`norm:${norm.key}`, norm.fundstelle] as const),
  ]);
  const unknown = current.relations.find((relation) => !Object.hasOwn(PREDICATES, relation.p));
  if (unknown) throw new Error(`relation type without a description: ${unknown.p}`);
  const disputedIds = new Set(current.modelAssessments.filter(modelsDisagree).map((assessment) => assessment.relationId));

  const types = (Object.keys(PREDICATES) as KnownPredicate[]).map((type): TypeStats => {
    const relations = current.relations.filter((relation) => relation.p === type);
    const periods = { atemporal: 0, open_ended: 0, bounded: 0, unspecified: 0 };
    for (const relation of relations) periods[relation.applicability.mode as Mode] += 1;
    const top = topEntry(relations, labels);
    return {
      type,
      count: relations.length,
      first: first.relations.filter((relation) => relation.p === type).length,
      disputed: relations.filter((relation) => disputedIds.has(relation.id)).length,
      quoted: relations.filter(isQuoted).length,
      periods,
      ...(top && { top }),
    };
  }).sort((a, b) => b.count - a.count);

  const typesOfPair = new Map<string, Set<string>>();
  for (const relation of current.relations) {
    const pair = pairOf(relation);
    typesOfPair.set(pair, (typesOfPair.get(pair) ?? new Set()).add(relation.p));
  }
  const loose = { total: 0, kept: 0, sharpened: 0, dropped: 0 };
  for (const relation of first.relations.filter((candidate) => candidate.p === "related_to")) {
    const now = typesOfPair.get(pairOf(relation));
    loose.total += 1;
    loose[!now ? "dropped" : now.has("related_to") ? "kept" : "sharpened"] += 1;
  }

  return {
    release: current.manifest.release,
    firstRelease: first.manifest.release,
    firstTotal: first.relations.length,
    relations: current.relations.length,
    concepts: current.concepts.length,
    norms: current.norms.length,
    open: current.expertStatus.filter((entry) => entry.status === "offen").length,
    disputed: disputedIds.size,
    quoted: current.relations.filter(isQuoted).length,
    types,
    loose,
    examples: Object.fromEntries(examples.map((key) => {
      const [subject, type, object] = key;
      const [s, o] = [`concept:${subject}`, object.startsWith("norm:") ? object : `concept:${object}`];
      const relation = current.relations.find((candidate) => candidate.s === s && candidate.p === type && candidate.o === o);
      if (!relation) throw new Error(`the article names a relation that release ${current.manifest.release} does not have: ${keyOf(key)}`);
      const source = relation.evidence.find((candidate) => candidate.note?.includes("„")) ?? relation.evidence[0];
      return [keyOf(key), { id: relation.id, type, subject: labels.get(s)!, object: labels.get(o)!, ...(source && { citation: source.fundstelle }) }];
    })),
  };
}
