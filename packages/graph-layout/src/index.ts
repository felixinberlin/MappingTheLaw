// SPDX-License-Identifier: Apache-2.0
// Arranges graph nodes for the grouped and the focus view; layout stays separate from rendering.
import { linkWeight, weightedBarycentre, weightedPageRank } from '@mappingthelaw/core';
import { isSymmetric, nodeKey, type ViewEdge, type ViewNode } from '@mappingthelaw/graph-model';

/**
 * How the grouped view sorts nodes into boxes: laws in the middle column, concepts in columns to its left and right.
 * A group that no column names is placed in the fallback group of its kind, so no node is ever lost.
 */
export interface GraphGrouping {
  conceptGroup: (node: ViewNode) => string;
  lawGroup: (node: ViewNode) => string;
  left: readonly string[];
  laws: readonly string[];
  right: readonly string[];
}

/** The group for everything the grouping's columns do not name. */
export const FALLBACK_GROUP = { concept: 'OTHER', norm: 'other' } as const;

const SOCIAL_LAWS = ['sgb2', 'sgb1', 'sgb10', 'sgg'];

/** The code of a norm key such as "sgb2_11b_2" or "sgg86b"; laws without their own box share one. */
export function lawGroup(node: Pick<ViewNode, 'id'>): string {
  const code = node.id.split('_')[0] ?? '';
  return code.startsWith('sgg') ? 'sgg' : SOCIAL_LAWS.includes(code) ? code : FALLBACK_GROUP.norm;
}

/**
 * Concepts by category. The left side holds what a person brings and does, the right side what the office decides and
 * grants. Without categories every concept is in the fallback group.
 */
export const categoryGrouping = (categories: Readonly<Record<string, string | undefined>> = {}): GraphGrouping => ({
  conceptGroup: node => (Object.hasOwn(categories, node.id) ? categories[node.id] : undefined) ?? FALLBACK_GROUP.concept,
  lawGroup,
  left: ['FACT', 'EVIDENCE', 'DOCUMENT_TYPE', 'PROCEDURE'],
  laws: SOCIAL_LAWS,
  right: ['DEADLINE', 'ADMINISTRATIVE_ACTION', 'LEGAL_CONSEQUENCE', 'BENEFIT', 'LEGAL_CONCEPT'],
});

const CELL = { concept: { width: 175, height: 100, columns: 6 }, norm: { width: 160, height: 70, columns: 4 } };
const COLUMN_GAP = 360, BOX_GAP = 230;

export interface GraphGroup { id: string; kind: 'concept' | 'norm'; name: string }
export interface GroupedLayout { groups: GraphGroup[]; parent: Map<string, string>; positions: Map<string, { x: number; y: number }> }

function groupOf(node: ViewNode, grouping: GraphGrouping): string {
  if (node.kind === 'norm') {
    const law = grouping.lawGroup(node);
    return `norm:${grouping.laws.includes(law) ? law : FALLBACK_GROUP.norm}`;
  }
  const group = grouping.conceptGroup(node);
  return `concept:${grouping.left.includes(group) || grouping.right.includes(group) ? group : FALLBACK_GROUP.concept}`;
}

const withFallback = (names: readonly string[], fallback: string) => [...new Set([...names, fallback])];

export function groupedLayout(
  nodes: readonly ViewNode[],
  edges: readonly ViewEdge[],
  grouping: GraphGrouping = categoryGrouping(),
): GroupedLayout {
  const parent = new Map(nodes.map(node => [nodeKey(node), `group:${groupOf(node, grouping)}`]));
  const neighbours = new Map<string, { id: string; weight: number }[]>();
  for (const edge of edges) {
    const [a, b] = [nodeKey(edge.subject), nodeKey(edge.object)], weight = linkWeight(edge.truth);
    neighbours.set(a, [...neighbours.get(a) ?? [], { id: b, weight }]); neighbours.set(b, [...neighbours.get(b) ?? [], { id: a, weight }]);
  }
  // The start order is centrality by weighted PageRank, most central first, so changing a
  // model's weight re-sorts the boxes; the label breaks ties, so the same graph always gets the same order.
  const rank = weightedPageRank(nodes.map(nodeKey), edges.map(e => ({ a: nodeKey(e.subject), b: nodeKey(e.object), weight: linkWeight(e.truth) })));
  const members = new Map<string, ViewNode[]>();
  const central = (a: ViewNode, b: ViewNode) => (rank.get(nodeKey(b)) ?? 0) - (rank.get(nodeKey(a)) ?? 0) || a.label.localeCompare(b.label, 'de', { numeric: true });
  for (const node of [...nodes].sort(central)) {
    const group = parent.get(nodeKey(node))!;
    members.set(group, [...members.get(group) ?? [], node]);
  }
  const column = (ids: readonly string[], kind: 'concept' | 'norm') => ids.map(id => `group:${kind}:${id}`).filter(id => members.has(id));
  const columns = [
    column(grouping.left.filter(id => id !== FALLBACK_GROUP.concept), 'concept'),
    column(withFallback(grouping.laws, FALLBACK_GROUP.norm), 'norm'),
    column(withFallback(grouping.right, FALLBACK_GROUP.concept), 'concept'),
  ];
  const widthOf = (group: string) => {
    const cell = CELL[group.startsWith('group:norm') ? 'norm' : 'concept'];
    return Math.min(cell.columns, members.get(group)!.length) * cell.width;
  };
  const heightOf = (group: string) => {
    const cell = CELL[group.startsWith('group:norm') ? 'norm' : 'concept'];
    return Math.ceil(members.get(group)!.length / cell.columns) * cell.height;
  };
  const columnWidth = columns.map(groups => Math.max(0, ...groups.map(widthOf)));
  const columnHeight = columns.map(groups => groups.reduce((sum, group) => sum + heightOf(group), 0) + Math.max(0, groups.length - 1) * BOX_GAP);
  const tallest = Math.max(...columnHeight);
  const positions = new Map<string, { x: number; y: number }>();
  const place = () => {
    let left = 0;
    columns.forEach((groups, index) => {
      let top = (tallest - columnHeight[index]!) / 2;
      for (const group of groups) {
        const cell = CELL[group.startsWith('group:norm') ? 'norm' : 'concept'];
        const offset = left + (columnWidth[index]! - widthOf(group)) / 2;
        members.get(group)!.forEach((node, at) => positions.set(nodeKey(node),
          { x: offset + (at % cell.columns + 0.5) * cell.width, y: top + (Math.floor(at / cell.columns) + 0.5) * cell.height }));
        top += heightOf(group) + BOX_GAP;
      }
      left += columnWidth[index]! + COLUMN_GAP;
    });
  };
  place();
  // Order each box by where its connections sit (top to bottom, then towards the side they lie on), so lines stay short;
  // each connection counts by its statement's value, so strong statements pull their ends closer (weighted barycentre).
  for (let round = 0; round < 3; round++) {
    const centre = new Map(nodes.map(node => {
      const key = nodeKey(node);
      const around = (neighbours.get(key) ?? []).flatMap(({ id, weight }) => { const p = positions.get(id); return p ? [{ ...p, weight }] : []; });
      return [key, weightedBarycentre(positions.get(key)!, around)] as const;
    }));
    for (const [group, list] of members) {
      const columnsInBox = CELL[group.startsWith('group:norm') ? 'norm' : 'concept'].columns;
      const rows = [...list].sort((a, b) => centre.get(nodeKey(a))!.y - centre.get(nodeKey(b))!.y);
      const ordered: ViewNode[] = [];
      for (let start = 0; start < rows.length; start += columnsInBox)
        ordered.push(...rows.slice(start, start + columnsInBox).sort((a, b) => centre.get(nodeKey(a))!.x - centre.get(nodeKey(b))!.x));
      members.set(group, ordered);
    }
    place();
  }
  const groups = columns.flat().map(id => {
    const norm = id.startsWith('group:norm:');
    return { id, kind: norm ? 'norm' as const : 'concept' as const, name: id.slice((norm ? 'group:norm:' : 'group:concept:').length) };
  });
  return { groups, parent, positions };
}

export type FocusSide = 'left' | 'right';

/**
 * One concept in the middle and its direct connections around it: what only points to it on the left, what it only points
 * to on the right; undirected and two-way neighbours fill the shorter side. The same relation types sit together, so a
 * side reads as a list.
 */
export function focusLayout(focus: string, edges: readonly ViewEdge[]) {
  const other = (edge: ViewEdge) => nodeKey(edge.subject) === focus ? edge.object : edge.subject;
  const byNeighbour = new Map<string, { node: ViewNode; edges: ViewEdge[] }>();
  for (const edge of edges) {
    const node = other(edge), key = nodeKey(node);
    if (key === focus) continue;
    byNeighbour.set(key, { node, edges: [...byNeighbour.get(key)?.edges ?? [], edge] });
  }
  const left: ViewNode[] = [], right: ViewNode[] = [], either: ViewNode[] = [];
  const sortKey = (entry: { node: ViewNode; edges: ViewEdge[] }) => entry.edges.map(e => e.predicate).sort().join(' ');
  const entries = [...byNeighbour.values()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || a.node.label.localeCompare(b.node.label, 'de'));
  for (const { node, edges: own } of entries) {
    const directions = new Set(own.filter(e => !isSymmetric(e.predicate)).map(e => nodeKey(e.object) === focus ? 'in' : 'out'));
    (directions.size !== 1 ? either : directions.has('in') ? left : right).push(node);
  }
  for (const node of either) (left.length < right.length ? left : right).push(node);
  // All in one direction (a law, for example, is only pointed to): both sides, so the names have room.
  if (left.length + right.length > 6 && (!left.length || !right.length)) {
    const all = [...left, ...right], half = Math.ceil(all.length / 2);
    left.splice(0, left.length, ...all.slice(0, half)); right.splice(0, right.length, ...all.slice(half));
  }
  // The relation's name once, where a run of the same type starts on a side; colour and line end carry it onwards.
  const labelled = new Set<string>();
  for (const list of [left, right]) {
    let previous = '';
    for (const node of list) {
      const own = byNeighbour.get(nodeKey(node))!.edges, key = sortKey({ node, edges: own });
      if (own.length > 1 || key !== previous) for (const edge of own) labelled.add(edge.taskKey);
      previous = key;
    }
  }
  const positions = new Map<string, { x: number; y: number }>([[focus, { x: 0, y: 0 }]]);
  const side = new Map<string, FocusSide>();
  const ROW = 95, GAP = 340, BULGE = 140;
  for (const [list, sign, name] of [[left, -1, 'left'], [right, 1, 'right']] as const) {
    list.forEach((node, index) => {
      const t = list.length === 1 ? 0 : index / (list.length - 1) * 2 - 1; // -1 at the top, 1 at the bottom
      const key = nodeKey(node);
      positions.set(key, { x: sign * (GAP + BULGE * (1 - t * t)), y: t * (list.length - 1) * ROW / 2 });
      side.set(key, name);
    });
  }
  return { positions, side, labelled };
}
