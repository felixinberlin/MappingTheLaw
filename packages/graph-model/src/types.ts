// SPDX-License-Identifier: Apache-2.0
// What the viewer reads of a node and a statement. The core's GraphNode and
// GraphEdge fit as they are; other sources are mapped to these fields.
import type { GraphEdge, GraphNode } from "@mappingthelaw/core";

export type ViewNode = GraphNode;
/**
 * `validity`: "agreed" is drawn as a solid line, anything else dashed; the legend says what that means.
 * `humanReviewed`: a person's review, drawn as a thicker line. Never set it from model answers or curation.
 */
export type ViewEdge = Pick<
  GraphEdge,
  "taskKey" | "subject" | "object" | "predicate" | "validity" | "applicability" | "humanReviewed" | "truth" | "humanDecision"
>;

/** Relation types that read the same in both directions. */
export const SYMMETRIC: readonly string[] = ["related_to", "close_match", "exact_match"];
export const isSymmetric = (predicate: string): boolean => SYMMETRIC.includes(predicate);

export const nodeKey = (node: Pick<ViewNode, "kind" | "id">): string => `${node.kind}:${node.id}`;
export const edgeKey = (edge: Pick<ViewEdge, "taskKey">): string => `edge:${edge.taskKey}`;
