// SPDX-License-Identifier: Apache-2.0
// How much is shown, the way back from a focus and the way to the details.
import { useGraphText } from "./text.js";
import { SELECTION_PANEL_ID, type GraphViewState } from "./useGraphView.js";

type State = Pick<GraphViewState, "model" | "focus" | "setFocus" | "selection" | "clearSelection" | "node" | "edge">;

export function GraphStatusBar({ state }: { state: State }) {
  const text = useGraphText();
  const found = Boolean(state.node || state.edge);
  return (
    <>
      <p class="mtl-graph-status" role="status">
        {text("count", { nodes: state.model.nodes.length, edges: state.model.edges.length })}
        {state.focus && (
          <button type="button" onClick={() => { state.setFocus(""); state.clearSelection(); }}>{text("removeFocus")}</button>
        )}
        {found && (
          <button type="button" onClick={() => {
            const panel = document.getElementById(SELECTION_PANEL_ID);
            panel?.scrollIntoView({ block: "start" });
            panel?.focus();
          }}>
            {text("showSelection")}
          </button>
        )}
      </p>
      {state.selection && !found && <p role="status">{text("unavailable")}</p>}
    </>
  );
}
