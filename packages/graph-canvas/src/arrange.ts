// SPDX-License-Identifier: Apache-2.0
// Where the nodes go for an arrangement (focus, network, groups); the moves themselves are motion.ts.
import type { Core } from 'cytoscape';
import { focusLayout, groupedLayout, type GraphGrouping } from '@mappingthelaw/graph-layout';
import { nodeKey, type ViewEdge, type ViewNode } from '@mappingthelaw/graph-model';
import { networkLayout, placeNodes } from './motion.js';
import type { GraphArrangement } from './types.js';

/** Places the graph for its arrangement; after the first drawing it glides there instead of jumping (motion.ts). */
export function arrangeGraph(
  cy: Core,
  nodes: ViewNode[],
  edges: ViewEdge[],
  arrangement: GraphArrangement,
  focus: string,
  grouping: GraphGrouping | undefined,
  { animate = false, fit = true, warm = false }: { animate?: boolean; fit?: boolean; warm?: boolean } = {}
) {
  if (focus && nodes.some((node) => nodeKey(node) === focus)) {
    placeNodes(cy, focusLayout(focus, edges).positions, { animate, fit });
    return;
  }
  if (arrangement === 'network') {
    networkLayout(cy, { animate, fit, warm });
    return;
  }
  placeNodes(cy, groupedLayout(nodes, edges, grouping).positions, { animate, fit });
}
