// SPDX-License-Identifier: Apache-2.0
// Three-valued (strong Kleene) evaluation of a RUML rule map: which nodes are decided, which questions still matter.
// Pure and offline. Idea and first version from the AI Studio letter engine (graph-studio c4e9c8f, briefCompiler.ts).

export type Truth = 'true' | 'false' | 'unknown';

/** Operators evaluated here. XOR, DELEGATED and any other operator yield 'unknown'. */
export type Operator = 'AND' | 'OR' | 'NOT_AND' | 'NOT_OR' | (string & {});

export interface DecisionNode {
  label?: string;
  operator?: Operator;
  children?: readonly string[];
}

/** The `rulemap` of a RUML document, or any map of nodes in that shape. */
export interface DecisionMap {
  nodes: Readonly<Record<string, DecisionNode>>;
}

export type LeafValues = Readonly<Record<string, Truth | undefined>>;

const not = (v: Truth): Truth => (v === 'true' ? 'false' : v === 'false' ? 'true' : 'unknown');

function and(values: readonly Truth[]): Truth {
  if (values.includes('false')) return 'false';
  return values.every(v => v === 'true') ? 'true' : 'unknown';
}

function or(values: readonly Truth[]): Truth {
  if (values.includes('true')) return 'true';
  return values.every(v => v === 'false') ? 'false' : 'unknown';
}

/** Strong Kleene combination of child values. No children or an unknown operator gives 'unknown'. */
export function combine(operator: Operator | undefined, values: readonly Truth[]): Truth {
  if (values.length === 0) return 'unknown';
  switch (operator) {
    case 'AND': return and(values);
    case 'OR': return or(values);
    case 'NOT_AND': return not(and(values));
    case 'NOT_OR': return not(or(values));
    default: return 'unknown';
  }
}

const isLeaf = (node: DecisionNode) => !node.children || node.children.length === 0;

/** Value of every node reachable from `root`. A leaf takes its value from `leaves`; a missing value is 'unknown'. */
export function evaluate(map: DecisionMap, leaves: LeafValues, root = '1'): Record<string, Truth> {
  const result: Record<string, Truth> = {};
  const visiting = new Set<string>();
  const visit = (id: string): Truth => {
    const known = result[id];
    if (known) return known;
    const node = map.nodes[id];
    if (!node) throw new Error(`RUML-Entscheidung: Knoten ${id} fehlt`);
    if (visiting.has(id)) throw new Error(`RUML-Entscheidung: Zyklus bei Knoten ${id}`);
    visiting.add(id);
    const value = isLeaf(node) ? leaves[id] ?? 'unknown' : combine(node.operator, node.children!.map(visit));
    visiting.delete(id);
    return (result[id] = value);
  };
  visit(root);
  return result;
}

/** Undecided leaves below undecided nodes, in tree order. A leaf below a decided node cannot change the result. */
export function openLeaves(map: DecisionMap, leaves: LeafValues, root = '1'): string[] {
  const values = evaluate(map, leaves, root);
  const open: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id) || values[id] !== 'unknown') return;
    seen.add(id);
    const node = map.nodes[id]!;
    if (isLeaf(node)) open.push(id);
    else node.children!.forEach(visit);
  };
  visit(root);
  return open;
}

/**
 * How much answering `leaf` can decide: 2 if one answer decides the root, 1 if one answer decides a node
 * directly above the leaf, otherwise 0. A leaf that already has a value, or a decided root, gives 0.
 */
export function leafWeight(map: DecisionMap, leaves: LeafValues, leaf: string, root = '1'): 0 | 1 | 2 {
  const base = evaluate(map, leaves, root);
  if (base[root] !== 'unknown' || (leaves[leaf] ?? 'unknown') !== 'unknown') return 0;
  const probes = (['true', 'false'] as const).map(value => evaluate(map, { ...leaves, [leaf]: value }, root));
  if (probes.some(p => p[root] !== 'unknown')) return 2;
  const parents = Object.keys(base).filter(id => map.nodes[id]!.children?.includes(leaf));
  return parents.some(id => base[id] === 'unknown' && probes.some(p => p[id] !== 'unknown')) ? 1 : 0;
}

/** Open leaves, the most decisive first; equal weights keep tree order. */
export function nextQuestions(map: DecisionMap, leaves: LeafValues, root = '1'): { leaf: string; weight: 0 | 1 | 2 }[] {
  return openLeaves(map, leaves, root)
    .map(leaf => ({ leaf, weight: leafWeight(map, leaves, leaf, root) }))
    .sort((a, b) => b.weight - a.weight);
}
