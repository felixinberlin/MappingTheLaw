// SPDX-License-Identifier: Apache-2.0
// Map and details side by side, on request on the whole screen.
import { useFullscreen } from "@mappingthelaw/fullscreen";
import type { CanvasHook } from "@mappingthelaw/graph-canvas";
import type { GraphGrouping } from "@mappingthelaw/graph-layout";
import type { ViewEdge } from "@mappingthelaw/graph-model";
import { useEffect, useRef } from "preact/hooks";
import { GraphInspector, type GraphInspectorProps } from "./GraphInspector.js";
import { GraphMap, type GraphMapProps } from "./GraphMap.js";
import type { GraphViewState } from "./useGraphView.js";

export interface GraphWorkspaceProps<E extends ViewEdge> extends GraphInspectorProps<E> {
  /** Keep the same object between renders. */
  path?: GraphMapProps["path"];
  grouping?: GraphGrouping;
  /** Attaches a tool of the application to the canvas; see GraphCanvas. */
  onCanvas?: CanvasHook | undefined;
}

export function GraphWorkspace<E extends ViewEdge>({ grouping, onCanvas, path, ...inspector }: GraphWorkspaceProps<E>) {
  const { state } = inspector;
  const fullscreen = useFullscreen<HTMLDivElement>();
  // The canvas changes size when full screen opens or closes; fit the graph to the new area once it has settled.
  const run = useRef(state.run);
  run.current = state.run;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // The browser's own full screen grows the element only after its transition, so wait briefly.
    const timer = setTimeout(() => run.current("fit"), 200);
    return () => clearTimeout(timer);
  }, [fullscreen.active]);
  return (
    <div ref={fullscreen.ref} class={`mtl-graph-workspace${fullscreen.active ? " mtl-graph-fullscreen" : ""}`}>
      {/* The map never calls back with statements of its own, so the wider type is safe here. */}
      <GraphMap path={path} state={state as unknown as GraphViewState} grouping={grouping} onCanvas={onCanvas} fullscreen={fullscreen} />
      <GraphInspector {...inspector} />
    </div>
  );
}
