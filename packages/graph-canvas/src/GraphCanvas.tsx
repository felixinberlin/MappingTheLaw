// SPDX-License-Identifier: Apache-2.0
// Render and control the graph canvas while preserving accessible selection and layout behavior.
// Parts: stylesheet (style.ts), elements (elements.ts), selection (selection.ts), arrangement (arrange.ts) and
// motion (motion.ts).
import cytoscape, { type Core, type EventObject, type NodeSingular, type SingularElementArgument } from 'cytoscape';
import { groupedLayout, type GraphGrouping } from '@mappingthelaw/graph-layout';
import type { GraphSelection, ViewEdge, ViewNode } from '@mappingthelaw/graph-model';
import { useEffect, useRef } from 'preact/hooks';
import { arrangeGraph } from './arrange.js';
import { buildGraphElements, type CanvasLabels } from './elements.js';
import { prefersMotion, syncElements } from './motion.js';
import { applyGraphSelection } from './selection.js';
import { graphStyle } from './style.js';
import type { GraphArrangement, GraphCommand } from './types.js';

// Cytoscape types an event's target as `any`; these read it as `unknown` and check what the handlers need from it.
const hasMethod = (value: unknown, name: string): boolean => typeof value === 'object' && value !== null && name in value && typeof Reflect.get(value, name) === 'function';
const isElement = (value: unknown): value is SingularElementArgument => hasMethod(value, 'id');
const isNode = (value: unknown): value is NodeSingular => isElement(value) && hasMethod(value, 'connectedEdges');
const elementId = (event: EventObject): string => { const target: unknown = event.target; return isElement(target) ? target.id() : ''; };
const withIncidentEdges = (event: EventObject, action: (edges: ReturnType<NodeSingular['connectedEdges']>) => void) => { const target: unknown = event.target; if (isNode(target)) action(target.connectedEdges()); };

/** Attaches a tool to the canvas and returns how to detach it. */
export type CanvasHook = (cy: Core) => () => void;

export interface GraphCanvasProps {
  nodes: ViewNode[];
  edges: ViewEdge[];
  selection: GraphSelection;
  onSelect: (selection: GraphSelection) => void;
  command: GraphCommand;
  labels: CanvasLabels;
  arrangement?: GraphArrangement;
  /** Keep the same object between renders: a new one draws the graph again. */
  grouping?: GraphGrouping;
  /** The concept in the middle; a double click on a node puts it there, on the empty canvas returns to the whole graph. */
  focus?: string;
  onFocus?: (focus: string) => void;
  /**
   * Called once with the canvas when it exists, for tools of the application (e.g. drawing). The returned function runs
   * before the canvas is removed. Cytoscape extensions must be registered on the same copy of Cytoscape.
   */
  onCanvas?: CanvasHook;
}

/** Canvas is a pointer interface; an application must also offer the same nodes and edges as keyboard controls. */
export function GraphCanvas({ nodes, edges, selection, onSelect, command, labels, arrangement = 'groups', grouping, focus = '', onFocus, onCanvas }: GraphCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const graph = useRef<Core | undefined>(undefined);
  const select = useRef(onSelect); select.current = onSelect;
  const refocus = useRef(onFocus); refocus.current = onFocus;
  const attach = useRef(onCanvas); attach.current = onCanvas;
  useEffect(() => {
    if (!container.current) return;
    const cy = cytoscape({ container: container.current, elements: [], style: graphStyle(), layout: { name: 'preset' },
      minZoom: 0.08, maxZoom: 3, wheelSensitivity: 0.2, boxSelectionEnabled: false });
    graph.current = cy;
    cy.on('tap', 'node:childless', event => select.current({ kind: 'node', id: elementId(event) }));
    cy.on('tap', 'edge', event => select.current({ kind: 'edge', id: elementId(event) }));
    cy.on('tap', event => { if (event.target === cy) select.current(null); });
    cy.on('dbltap', 'node:childless', event => refocus.current?.(elementId(event)));
    cy.on('dbltap', event => { if (event.target === cy) refocus.current?.(''); });
    cy.on('mouseover', 'node:childless', event => { withIncidentEdges(event, near => { near.addClass('hover'); }); });
    cy.on('mouseout', 'node:childless', event => { withIncidentEdges(event, near => { near.removeClass('hover'); }); });
    const resize = new ResizeObserver(() => cy.resize()); resize.observe(container.current);
    const recolor = () => cy.style(graphStyle());
    const scheme = matchMedia('(prefers-color-scheme: dark)'); scheme.addEventListener('change', recolor);
    const theme = new MutationObserver(recolor); theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const detach = attach.current?.(cy);
    return () => { detach?.(); resize.disconnect(); theme.disconnect(); scheme.removeEventListener('change', recolor); cy.destroy(); graph.current = undefined; };
  }, []);
  // A new arrangement, focus or grouping is drawn afresh (moving elements never changes a node's box); any other change (a weight, a filter) moves what is already there.
  const drawn = useRef<{ view: string; grouping: GraphGrouping | undefined }>({ view: '', grouping: undefined });
  useEffect(() => {
    const cy = graph.current; if (!cy) return;
    const elements = buildGraphElements(nodes, edges, arrangement, focus, labels, grouping), view = `${arrangement}|${focus}`;
    if (drawn.current.view !== view || drawn.current.grouping !== grouping || cy.elements().empty()) {
      drawn.current = { view, grouping };
      cy.batch(() => { cy.elements().remove(); cy.add(elements); });
      if (nodes.length) arrangeGraph(cy, nodes, edges, arrangement, focus, grouping);
      return;
    }
    const animate = prefersMotion();
    syncElements(cy, elements, animate);
    if (nodes.length) arrangeGraph(cy, nodes, edges, arrangement, focus, grouping, { animate, fit: false, warm: true });
  }, [nodes, edges, arrangement, focus, grouping]);
  // Group names follow the language without rebuilding the graph.
  const groupNames = arrangement === 'groups' ? groupedLayout(nodes, [], grouping).groups.map(group => [group.id, labels.group(group)] as const) : [];
  const relationNames = focus ? [...new Set(edges.map(edge => edge.predicate))].map(p => [p, labels.predicate(p)] as const) : [];
  const groupNamesKey = JSON.stringify([groupNames, relationNames]);
  useEffect(() => {
    const cy = graph.current; if (!cy) return;
    for (const [id, label] of groupNames) cy.getElementById(id).data('label', label);
    for (const [predicate, name] of relationNames) cy.edges(`[predicate = "${predicate}"][relation]`).data('relation', name);
  }, [groupNamesKey]);
  useEffect(() => {
    const cy = graph.current; if (!cy) return;
    applyGraphSelection(cy, selection);
  }, [selection, nodes, edges, arrangement, focus]);
  useEffect(() => {
    const cy = graph.current; if (!cy || command.sequence === 0) return;
    if (command.action === 'layout') arrangeGraph(cy, nodes, edges, arrangement, focus, grouping);
    else if (command.action === 'fit') cy.fit(undefined, 35);
    else cy.zoom({ level: cy.zoom() * (command.action === 'in' ? 1.35 : 1 / 1.35), renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  }, [command]);
  return <div class="mtl-graph-canvas" ref={container} role="img" aria-label={labels.canvas} />;
}
