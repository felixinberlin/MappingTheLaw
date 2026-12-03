// SPDX-License-Identifier: Apache-2.0
// The canvas with its toolbar and legend.
import { GraphCanvas, LineSample, type CanvasHook } from "@mappingthelaw/graph-canvas";
import type { GraphGrouping } from "@mappingthelaw/graph-layout";
import { useGraphText } from "./text.js";
import type { GraphViewState } from "./useGraphView.js";
import { ViewerIcon } from "./ViewerIcon.js";

import { useState } from "preact/hooks";
import { PathOverlay, type GraphPath } from "./PathOverlay.js";

export interface GraphMapProps {
  path?: GraphPath | undefined;
  state: GraphViewState;
  grouping?: GraphGrouping | undefined;
  /** Attaches a tool of the application to the canvas; see GraphCanvas. */
  onCanvas?: CanvasHook | undefined;
  fullscreen?: { active: boolean; toggle: () => void };
}

function GraphToolbar({ state, fullscreen }: GraphMapProps) {
  const text = useGraphText();
  return (
    <div class="mtl-graph-toolbar" role="group" aria-label={text("viewControls")}>
      <button type="button" onClick={() => state.run("in")} aria-label={text("zoomIn")}>＋</button>
      <button type="button" onClick={() => state.run("out")} aria-label={text("zoomOut")}>−</button>
      <button type="button" onClick={() => state.run("fit")}>{text("fit")}</button>
      <button type="button" aria-pressed={state.arrangement === "groups"}
        onClick={() => state.setArrangement((a) => (a === "groups" ? "network" : "groups"))}>
        {text("arrangeGroups")}
      </button>
      <button type="button" onClick={() => state.run("layout")}>{text("relayout")}</button>
      <button type="button" onClick={state.reset}>{text("reset")}</button>
      {fullscreen && (
        <button type="button" class="mtl-graph-fullscreen-toggle" aria-pressed={fullscreen.active} onClick={fullscreen.toggle}>
          <ViewerIcon name={fullscreen.active ? "minimize" : "maximize"} />
          {text(fullscreen.active ? "exitFullscreen" : "fullscreen")}
        </button>
      )}
    </div>
  );
}

function GraphLegend({ predicates }: { predicates: readonly string[] }) {
  const text = useGraphText();
  return (
    <div class="mtl-graph-legend">
      <span class="mtl-graph-legend-concept">● {text("concept")}</span>
      <span class="mtl-graph-legend-norm">■ {text("norm")}</span>
      <span><LineSample /> {text("agreed")}</span>
      <span><LineSample dashed /> {text("unsettled")}</span>
      <ul class="mtl-graph-legend-types" aria-label={text("relationType")}>
        {predicates.map((p) => <li key={p}><LineSample predicate={p} /> {text(`predicateNames.${p}`)}</li>)}
      </ul>
    </div>
  );
}

export function GraphMap({ state, grouping, onCanvas, fullscreen, path }: GraphMapProps) {
  const text = useGraphText();
  const [canvas, setCanvas] = useState<Parameters<CanvasHook>[0]>();
  const labels = {
    canvas: text("canvas"),
    group: (group: { kind: string; name: string }) => text(group.kind === "norm" ? `laws.${group.name}` : `groups.${group.name}`),
    predicate: (p: string) => text(`predicateNames.${p}`),
  };
  return (
    <div class="mtl-graph-map">
      <GraphToolbar state={state} {...(fullscreen ? { fullscreen } : {})} />
      <div class="mtl-canvas-frame">
      <GraphCanvas
        nodes={state.model.nodes}
        edges={state.model.edges}
        selection={state.selection}
        onSelect={state.select}
        command={state.command}
        labels={labels}
        arrangement={state.arrangement}
        {...(grouping ? { grouping } : {})}
        focus={state.focus}
        onCanvas={(cy) => {
          setCanvas(cy);
          return onCanvas?.(cy) ?? (() => {});
        }}
        onFocus={(key) => {
          state.setFocus(key);
          state.select(key ? { kind: "node", id: key } : null);
        }}
      />
      {canvas && path && <PathOverlay canvas={canvas} path={path} />}
      </div>
      {!state.model.edges.length && <p class="mtl-graph-empty">{text("empty")}</p>}
      <GraphLegend predicates={state.predicates} />
    </div>
  );
}
