// SPDX-License-Identifier: Apache-2.0
// Moving the graph instead of redrawing it. When the
// statements change (a weight, a filter), elements that stay keep their place and glide to the new one, new ones fade
// in where they belong and removed ones fade out, so the reader can follow what changed (the "mental map"). The network
// view is a force layout (cytoscape-fcose: spectral start, then springs) whose springs are set by each statement's
// value (springFor) and which starts from the current positions after the first drawing.
// With reduced motion everything jumps to its place.
import cytoscape, { type Core, type ElementDefinition, type LayoutOptions } from 'cytoscape';
import fcose from 'cytoscape-fcose';
import { springFor } from '@mappingthelaw/core';

const DURATION = 450, EASING = 'ease-in-out-cubic' as const;
let registered = false;

export const prefersMotion = () => typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Brings the canvas to these elements without starting over: removes what is gone (fading), adds what is new (fading
 * in at its given position) and updates the data of what stays. Positions of staying nodes are left to `placeNodes`.
 */
export function syncElements(cy: Core, elements: readonly ElementDefinition[], animate: boolean): void {
  const next = new Map(elements.map(e => [String(e.data.id), e]));
  const leaving = cy.elements().filter(el => !next.has(el.id()));
  const fresh = elements.filter(e => cy.getElementById(String(e.data.id)).empty());
  cy.batch(() => {
    for (const e of elements) {
      const el = cy.getElementById(String(e.data.id));
      if (el.empty()) continue;
      // A node's group (parent) never changes within one arrangement; the data that can change is copied over.
      const data: Record<string, unknown> = { ...e.data };
      delete data.parent;
      el.data(data);
    }
  });
  if (animate) {
    leaving.animate({ style: { opacity: 0 } }, { duration: DURATION / 2, complete: () => { cy.remove(leaving); } });
    // `entering` (opacity 0, in the canvas stylesheet) hides them until the fade has started.
    const added = cy.add(fresh.map(e => ({ ...e, classes: `${typeof e.classes === 'string' ? e.classes : ''} entering`.trim() })));
    added.style('opacity', 0).removeClass('entering');
    added.animate({ style: { opacity: 1 } }, { duration: DURATION, complete: () => { added.removeStyle('opacity'); } });
  } else {
    cy.remove(leaving);
    cy.add([...fresh]);
  }
}

/** Moves every placed node to its position, gliding when `animate`; `fit` frames the whole graph afterwards. */
export function placeNodes(cy: Core, positions: ReadonlyMap<string, { x: number; y: number }>, { animate, fit }: { animate: boolean; fit: boolean }): void {
  cy.layout({ name: 'preset', positions: Object.fromEntries(positions), fit, padding: 35,
    animate, animationDuration: DURATION, animationEasing: EASING }).run();
}

/**
 * The network view: a force layout with springs from the statements' values. `warm` starts from where the nodes are
 * (only the changed parts move); otherwise fcose first places them by the graph's spectrum, so the start is not random.
 */
export function networkLayout(cy: Core, { animate, fit, warm }: { animate: boolean; fit: boolean; warm: boolean }): void {
  if (!registered) { cytoscape.use(fcose); registered = true; }
  const spring = (edge: { data: (key: string) => unknown }) => {
    const truth = edge.data('truth');
    return springFor(typeof truth === 'number' ? truth : null);
  };
  // fcose's options are not in cytoscape's types; the object is checked here field by field instead.
  const options: LayoutOptions & Record<string, unknown> = {
    name: 'fcose', quality: 'default', randomize: !warm, animate: animate ? 'end' : false, animationDuration: DURATION,
    animationEasing: EASING, fit, padding: 35, nodeDimensionsIncludeLabels: true, packComponents: true,
    nodeRepulsion: () => 6500, idealEdgeLength: (edge: { data: (key: string) => unknown }) => spring(edge).length,
    edgeElasticity: (edge: { data: (key: string) => unknown }) => spring(edge).elasticity, numIter: 2500, tile: true,
  };
  cy.layout(options).run();
}
