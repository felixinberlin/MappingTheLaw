// SPDX-License-Identifier: Apache-2.0
// Showing a selection on the canvas: the chosen element and its neighbours stand out, the rest fades, the view zooms in.
import type { Core } from 'cytoscape';
import type { GraphSelection } from '@mappingthelaw/graph-model';

export function applyGraphSelection(cy: Core, selection: GraphSelection) {
  cy.elements().removeClass('active muted near');
  cy.nodes().removeStyle('font-size text-max-width text-margin-y');
  cy.edges().removeStyle('width line-dash-pattern font-size');
  if (!selection) return;
  const element = cy.getElementById(selection.id);
  if (element.empty()) return;
  const neighborhood =
    selection.kind === 'node' ? element.closedNeighborhood() : element.union(element.connectedNodes());
  cy.elements().addClass('muted');
  neighborhood.union(neighborhood.parents()).removeClass('muted');
  element.addClass('active');
  if (selection.kind === 'node') {
    const bounds = neighborhood.boundingBox();
    const position = element.position();
    const width = 2 * Math.max(position.x - bounds.x1, bounds.x2 - position.x, 1);
    const height = 2 * Math.max(position.y - bounds.y1, bounds.y2 - position.y, 1);
    cy.zoom(Math.min((cy.width() - 80) / width, (cy.height() - 80) / height, 1.3));
    cy.pan({ x: cy.width() / 2 - position.x * cy.zoom(), y: cy.height() / 2 - position.y * cy.zoom() });
  } else {
    cy.fit(neighborhood, 70);
    cy.zoom(Math.min(cy.zoom(), 1.6));
    cy.center(neighborhood);
  }
  neighborhood.edges().addClass('near');
  const zoom = cy.zoom();
  if (zoom < 1) {
    neighborhood.nodes('[!side]').style({
      'font-size': 13 / zoom,
      'text-max-width': `${150 / zoom}px`,
      'text-margin-y': 7 / zoom,
    });
    neighborhood.nodes('[side]').style({ 'font-size': Math.min(13 / zoom, 18) });
    neighborhood.edges().style({
      width: 3 / zoom,
      'line-dash-pattern': [8 / zoom, 5 / zoom],
      'font-size': 11 / zoom,
    });
  }
}
