// SPDX-License-Identifier: Apache-2.0
// The canvas stylesheet: colours from CSS custom properties (see README), relation looks, and the marks for selection, focus,
// value (line width) and entering elements.
import type { StylesheetJson } from 'cytoscape';
import { RELATION_LOOK } from './look.js';

export function graphStyle(): StylesheetJson {
  const css = getComputedStyle(document.documentElement);
  // The application defines every colour for its themes; the canvas only reads them.
  const color = (name: string) => css.getPropertyValue(name).trim();
  const ink = color('--ink'), surface = color('--surface');
  const accent = color('--accent'), law = color('--law'), ink2 = color('--ink-2'), line = color('--line');
  return [
    { selector: 'node', style: { label: 'data(shortLabel)', width: 30, height: 30, 'background-color': accent,
      color: ink, 'font-size': 12, 'text-valign': 'bottom', 'text-margin-y': 7, 'text-wrap': 'wrap', 'text-max-width': '125px',
      'text-background-color': surface, 'text-background-opacity': 0.88, 'text-background-padding': '3px', 'min-zoomed-font-size': 8,
      'border-width': 2, 'border-color': surface } },
    { selector: 'node[kind = "norm"]', style: { shape: 'round-rectangle', 'background-color': law, width: 36, height: 28 } },
    // Group boxes: their names stay readable when the whole graph is in view; the members' names appear on zooming in.
    { selector: ':parent', style: { label: 'data(label)', shape: 'round-rectangle', 'background-color': ink2, 'background-opacity': 0.05,
      'border-width': 1, 'border-color': line, padding: '28px', color: ink2, 'font-size': 52, 'font-weight': 700, 'text-valign': 'top',
      'text-halign': 'center', 'text-margin-y': -12, 'text-background-opacity': 0, 'compound-sizing-wrt-labels': 'exclude', 'min-zoomed-font-size': 0, 'text-max-width': '900px' } },
    { selector: ':parent[kind = "norm"]', style: { 'background-color': law, 'background-opacity': 0.07, 'border-color': law, color: law } },
    // Lines stay quiet until a node is hovered or chosen; with hundreds of them, full strength hides the structure.
    { selector: 'edge', style: { width: 1.5, 'line-color': accent, 'target-arrow-color': accent, 'target-arrow-shape': 'triangle',
      'curve-style': 'bezier', 'arrow-scale': 1.1, 'line-opacity': 0.3, 'overlay-padding': 9 } },
    ...Object.entries(RELATION_LOOK).map(([predicate, look]) => ({ selector: `edge[predicate = "${predicate}"]`, style: {
      'line-color': color(look.color), 'target-arrow-color': color(look.color), 'target-arrow-shape': look.arrow,
      'source-arrow-color': color(look.color), 'source-arrow-shape': look.arrow === 'circle' ? 'circle' as const : 'none' as const } })),
    // A line is as strong as its statement's value, so changing a model's weight shows on the map.
    { selector: 'edge[truth]', style: { width: 'mapData(truth, 0.3, 1, 0.8, 3)' } },
    { selector: 'edge[human = 1]', style: { width: 2.5 } },
    { selector: 'edge[validity != "agreed"]', style: { 'line-style': 'dashed' } },
    // A statement a person rejected or replaced: dotted and faint; the inspector says why.
    { selector: 'edge[decision]', style: { 'line-style': 'dotted', 'line-opacity': 0.55 } },
    // Focus: one concept in the middle, names beside its neighbours (outwards) and the relation written on each line.
    { selector: 'node.focus', style: { width: 46, height: 46, 'font-size': 15, 'font-weight': 700, 'min-zoomed-font-size': 0 } },
    { selector: 'node[side]', style: { 'font-size': 13, 'text-max-width': '190px' } },
    { selector: 'node[side = "left"]', style: { 'text-valign': 'center', 'text-halign': 'left', 'text-margin-x': -10, 'text-margin-y': 0, 'min-zoomed-font-size': 0 } },
    { selector: 'node[side = "right"]', style: { 'text-valign': 'center', 'text-halign': 'right', 'text-margin-x': 10, 'text-margin-y': 0, 'min-zoomed-font-size': 0 } },
    { selector: 'edge[outer]', style: { 'font-size': 11, color: ink2, 'text-background-color': surface,
      'text-background-opacity': 0.9, 'text-background-padding': '2px', 'line-opacity': 0.85, 'min-zoomed-font-size': 0 } },
    // At the neighbour's end of the line, where the lines are apart; in the middle they would pile up.
    { selector: 'edge[outer = "source"][relation]', style: { 'source-label': 'data(relation)', 'source-text-offset': 95, 'source-text-rotation': 'autorotate' } },
    { selector: 'edge[outer = "target"][relation]', style: { 'target-label': 'data(relation)', 'target-text-offset': 95, 'target-text-rotation': 'autorotate' } },
    { selector: 'edge.hover, edge.near', style: { width: 3, 'line-opacity': 1, 'z-index': 4 } },
    { selector: '.entering', style: { opacity: 0 } },
    { selector: '.muted', style: { opacity: 0.13 } },
    { selector: '.active', style: { opacity: 1, 'z-index': 5 } },
    { selector: 'node.active', style: { 'border-width': 4, 'border-color': ink, width: 38, height: 38 } },
    { selector: 'edge.active', style: { width: 4, 'line-opacity': 1 } },
  ];
}
