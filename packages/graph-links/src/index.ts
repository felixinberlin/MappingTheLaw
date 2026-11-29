// SPDX-License-Identifier: Apache-2.0
// Addresses between the list of relations ("#paket") and the graph. The graph
// shows a release, so a link to it always uses the release's ids: those of the
// example differ for relations (computed) and norms (keys of the norm links).
import { releaseForm, type GraphPackage, type PackageNorm, type PackageRelation } from "@mappingthelaw/core";
import { graphSelectionHash } from "@mappingthelaw/graph-model";
import { normsFor } from "@mappingthelaw/package-text";

const node = (kind: "concept" | "norm", id: string) => graphSelectionHash({ kind: "node", id: `${kind}:${id}` });

export interface GraphLinks {
  relation: (relation: PackageRelation) => string;
  concept: (id: string) => string;
  /** One link per norm of the release; a paragraph of the example can stand for several, or for none. */
  norms: (norm: PackageNorm) => { label: string; hash: string }[];
}

/**
 * Hashes for the graph. Only for the example and a published release: the graph
 * does not show a file someone loaded, and its ids should not end up in addresses.
 */
export function graphLinks(graph: GraphPackage, source: "example" | "release"): GraphLinks {
  const keys = new Map<string, Map<string, string>>();
  for (const link of graph.normLinks) {
    if (!link.normKey) continue;
    const found = keys.get(link.paragraph) ?? new Map<string, string>();
    found.set(link.normKey, link.normCitation ?? link.normKey);
    keys.set(link.paragraph, found);
  }
  return {
    relation: (relation) => graphSelectionHash({ kind: "edge", id: `edge:${releaseForm(relation).id}` }),
    concept: (id) => node("concept", id),
    norms: (norm) => (source === "release"
      ? [{ label: norm.label ?? norm.citation, hash: node("norm", norm.paragraph) }]
      : [...keys.get(norm.paragraph) ?? []].map(([key, label]) => ({ label, hash: node("norm", key) }))),
  };
}

/** The graph at a norm, opened so that its FIM services can be seen. */
export const graphFimHash = (normKey: string): string => `${node("norm", normKey)}&fim=1`;

/** The norm whose FIM services an address asks for. */
export function fimNormOfHash(hash: string): string | null {
  const values = new URLSearchParams(hash.replace(/^#/, ""));
  const norm = values.get("norm");
  return values.get("fim") === "1" && norm && norm.length <= 1000 ? norm : null;
}

/** What the list should show: one relation, the relations of one norm, or the form to try out. */
export type ListTarget = { relation: string } | { norm: string } | { form: true };

export function listHash(target: ListTarget): string {
  if ("form" in target) return "#paket&formular";
  return "relation" in target ? `#paket&relation=${encodeURIComponent(target.relation)}` : `#paket&norm=${encodeURIComponent(target.norm)}`;
}

/** The page named in a hash, without its target. */
export const pageOfHash = (hash: string): string => hash.replace(/^#/, "").split("&", 1)[0] ?? "";

export function listTarget(hash: string): ListTarget | null {
  if (pageOfHash(hash) !== "paket") return null;
  const values = new URLSearchParams(hash.slice("#paket&".length));
  const [relation, norm] = [values.get("relation"), values.get("norm")];
  if (relation && relation.length <= 1000) return { relation };
  if (norm && norm.length <= 1000) return { norm };
  return values.has("formular") ? { form: true } : null;
}

/** Relations shown for a norm: those whose concepts it governs or belongs to. */
export function relationsOfNorm(graph: GraphPackage, paragraph: string): PackageRelation[] {
  return graph.relations.filter((relation) => {
    const { governing, other } = normsFor(graph, relation);
    return [...governing, ...other].some((norm) => norm.paragraph === paragraph);
  });
}

export interface ListLinks {
  /** For a relation of the release that is also in the list; otherwise null. */
  relation: (releaseId: string) => string | null;
  /** For a norm of the release with relations in the list; otherwise null. */
  norm: (normKey: string) => string | null;
}

/** Hashes back from the graph of a release to the list, which starts with the example. */
export function listLinks(example: GraphPackage): ListLinks {
  const relations = new Map(example.relations.map((relation) => [releaseForm(relation).id, relation.id]));
  const norms = new Map<string, string>();
  for (const { normKey, paragraph } of example.normLinks)
    if (normKey && relationsOfNorm(example, paragraph).length > 0) norms.set(normKey, paragraph);
  return {
    relation: (id) => {
      const relation = relations.get(id);
      return relation === undefined ? null : listHash({ relation });
    },
    norm: (key) => {
      const norm = norms.get(key);
      return norm === undefined ? null : listHash({ norm });
    },
  };
}
