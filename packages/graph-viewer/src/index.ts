// SPDX-License-Identifier: Apache-2.0
// The graph viewer. `useGraphView` holds the state of a screen, the components
// show it. An application supplies the statements, the details and, where it
// has other languages, the texts.

export { GraphAccessibleList, type GraphAccessibleListProps } from "./GraphAccessibleList.js";
export { GraphFilters } from "./GraphFilters.js";
export { GraphInspector, type GraphInspectorProps, type GraphInspectorSlots } from "./GraphInspector.js";
export { GraphMap, type GraphMapProps } from "./GraphMap.js";
export { GraphStatusBar } from "./GraphStatusBar.js";
export { GraphStepper } from "./GraphStepper.js";
export { GraphWorkspace, type GraphWorkspaceProps } from "./GraphWorkspace.js";
export { germanText, GRAPH_TEXT_KEYS, GraphTextContext, useGraphText, type GraphText, type GraphTextKey } from "./text.js";
export { SELECTION_PANEL_ID, useGraphView, type GraphViewOptions, type GraphViewState } from "./useGraphView.js";
export { nextIndex, useRelationStepper } from "./useRelationStepper.js";
