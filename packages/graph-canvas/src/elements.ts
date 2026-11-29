// SPDX-License-Identifier: Apache-2.0
// The canvas elements of a view: group boxes, nodes with their start positions and lines with the data the stylesheet
// and the layouts read (predicate, validity, value).
import { focusLayout, groupedLayout, type GraphGroup, type GraphGrouping } from '@mappingthelaw/graph-layout';
import { edgeKey, nodeKey, type ViewEdge, type ViewNode } from '@mappingthelaw/graph-model';
import type { GraphArrangement } from './types.js';

/** The names drawn on the canvas, in the reader's language. */
export interface CanvasLabels {
  /** Accessible name of the canvas. */
  canvas: string;
  group: (group: Pick<GraphGroup, 'kind' | 'name'>) => string;
  predicate: (predicate: string) => string;
}

export function buildGraphElements(
  nodes: ViewNode[],
  edges: ViewEdge[],
  arrangement: GraphArrangement,
  focus: string,
  labels: Omit<CanvasLabels, 'canvas'>,
  grouping?: GraphGrouping
) {
  const centred = focus && nodes.some((node) => nodeKey(node) === focus) ? focusLayout(focus, edges) : undefined;
  const grouped = !centred && arrangement === 'groups' ? groupedLayout(nodes, edges, grouping) : undefined;
  return [
    ...(grouped?.groups ?? []).map((group) => ({
      data: { id: group.id, kind: group.kind, label: labels.group(group) },
    })),
    ...nodes.map((node, index) => ({
      classes: nodeKey(node) === focus && centred ? 'focus' : undefined,
      data: {
        id: nodeKey(node),
        kind: node.kind,
        label: node.label,
        parent: grouped?.parent.get(nodeKey(node)),
        side: centred?.side.get(nodeKey(node)),
        shortLabel: node.label.length > 52 ? `${node.label.slice(0, 49)}…` : node.label,
      },
      position: (centred ?? grouped)?.positions.get(nodeKey(node)) ?? {
        x: (index % 14) * 110,
        y: Math.floor(index / 14) * 110,
      },
    })),
    ...edges.map((edge) => ({
      data: {
        id: edgeKey(edge),
        source: nodeKey(edge.subject),
        target: nodeKey(edge.object),
        predicate: edge.predicate,
        validity: edge.validity,
        human: edge.humanReviewed ? 1 : 0,
        ...(edge.truth === null ? {} : { truth: edge.truth }),
        decision: edge.humanDecision?.verdict,
        relation: centred?.labelled.has(edge.taskKey)
          ? labels.predicate(edge.predicate)
          : undefined,
        outer: centred ? (nodeKey(edge.subject) === focus ? 'target' : 'source') : undefined,
      },
    })),
  ];
}
