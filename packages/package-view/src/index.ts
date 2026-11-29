// SPDX-License-Identifier: Apache-2.0
// Turns a graph package into the statements the graph viewer shows. Pure.
// Every relation and every norm link becomes exactly one statement.
import { relationsAt, type GraphPackage, type PackageNormLink, type PackageRelation } from "@mappingthelaw/core";
import { FALLBACK_GROUP, type GraphGrouping } from "@mappingthelaw/graph-layout";
import type { ViewEdge, ViewNode } from "@mappingthelaw/graph-model";

/** The statement's source in the package. Exactly one of the two is set. */
export type PackageEdge = ViewEdge & ({ relation: PackageRelation; normLink?: undefined } | { normLink: PackageNormLink; relation?: undefined });

export interface PackageView {
  edges: PackageEdge[];
  /** Every concept and norm of the package, also those without a statement. */
  nodes: ViewNode[];
  predicates: string[];
  grouping: GraphGrouping;
}

type Statement = PackageRelation | PackageNormLink;

const common = (source: Statement) => ({
  taskKey: source.id,
  // Whether a period is recorded. It says nothing about agreement; the legend must say so.
  validity: source.applicability.mode === "unspecified" ? "unspecified" : "agreed",
  applicability: { mode: source.applicability.mode, from: source.applicability.from ?? null, until: source.applicability.until ?? null },
  // Model results and the project's curation are no expert review, so no line is drawn as reviewed.
  humanReviewed: false,
  truth: source.modelAssessment.score ?? null,
});

/** The law of a citation such as "§ 41a Abs. 3 SGB II" or of an id such as "SGB I § 66". */
export function lawOf(text: string): string | undefined {
  return /\b(SGB (?:XIV|XIII|XII|XI|IX|IV|V?I{1,3}|X|V)|[A-ZÄÖÜ][\p{L}-]*[A-ZÄÖÜ][\p{L}-]*)(?![\p{L}])/u.exec(text)?.[1];
}

/** Laws, the most cited first, so the largest boxes come first; ties by name. */
function byFrequency(laws: Iterable<string>): string[] {
  const counts = new Map<string, number>();
  for (const law of laws) counts.set(law, (counts.get(law) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de")).map(([law]) => law);
}

/** Laws with fewer norms share one box, so a long list of small boxes does not shrink the map. */
const MIN_NORMS = 5;

/** Concepts in boxes by the law of their first norm, beside the laws. Packages carry no concept categories. */
function groupingOf(graph: GraphPackage): GraphGrouping {
  const normLaw = new Map(graph.norms.map((n) => [n.paragraph, lawOf(n.label ?? n.citation) ?? FALLBACK_GROUP.norm]));
  const conceptLaw = new Map(graph.concepts.map((c) => [c.id, c.paragraphs.map((p) => normLaw.get(p)).find((law) => law !== undefined) ?? FALLBACK_GROUP.concept]));
  const conceptLaws = byFrequency([...conceptLaw.values()].filter((law) => law !== FALLBACK_GROUP.concept));
  return {
    conceptGroup: (node) => conceptLaw.get(node.id) ?? FALLBACK_GROUP.concept,
    lawGroup: (node) => normLaw.get(node.id) ?? FALLBACK_GROUP.norm,
    left: conceptLaws.filter((_, i) => i % 2 === 0),
    laws: byFrequency([...normLaw.values()]).filter((law) => law !== FALLBACK_GROUP.norm && [...normLaw.values()].filter((l) => l === law).length >= MIN_NORMS),
    right: conceptLaws.filter((_, i) => i % 2 === 1),
  };
}

export function packageView(graph: GraphPackage): PackageView {
  const concepts = new Map<string, ViewNode>(graph.concepts.map((c) => [c.id, { kind: "concept", id: c.id, label: c.label, definition: c.definition }]));
  const norms = new Map<string, ViewNode>(graph.norms.map((n) => [n.paragraph, { kind: "norm", id: n.paragraph, label: n.label ?? n.citation, definition: n.title, url: n.url }]));
  const end = (nodes: Map<string, ViewNode>, kind: string, id: string): ViewNode => {
    const known = nodes.get(id);
    if (known) return known;
    // Shown under its id, so the statement is not lost.
    const missing: ViewNode = { kind, id, label: id, definition: null };
    nodes.set(id, missing);
    return missing;
  };
  const edges: PackageEdge[] = [
    ...graph.relations.map((relation) => ({
      ...common(relation), subject: end(concepts, "concept", relation.s), predicate: relation.p, object: end(concepts, "concept", relation.o), relation,
    })),
    ...graph.normLinks.map((normLink) => ({
      ...common(normLink), subject: end(concepts, "concept", normLink.concept), predicate: "governed_by", object: end(norms, "norm", normLink.paragraph), normLink,
    })),
  ];
  return {
    edges,
    nodes: [...concepts.values(), ...norms.values()].sort((a, b) => a.label.localeCompare(b.label, "de", { numeric: true })),
    predicates: [...new Set(edges.map((e) => e.predicate))].sort(),
    grouping: groupingOf(graph),
  };
}

/** For a day, only statements that certainly apply; an unknown period is never shown as applying. */
export function appliesAt(edge: ViewEdge, date: string): boolean {
  try {
    return relationsAt({ relations: [edge] }, date)[0]?.status === "applies";
  } catch {
    // Not a calendar date, e.g. while it is being typed.
    return false;
  }
}

/** How many statements have an unknown period on a day, so a view can say what it leaves out. */
export function unknownAt(edges: readonly ViewEdge[], date: string): number {
  try {
    return relationsAt({ relations: edges }, date).filter((r) => r.status === "unknown").length;
  } catch {
    return 0;
  }
}
