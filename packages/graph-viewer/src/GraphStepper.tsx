// SPDX-License-Identifier: Apache-2.0
// Buttons to browse the connections of the chosen relation type.
import { useGraphText } from "./text.js";
import type { GraphViewState } from "./useGraphView.js";
import { ViewerIcon } from "./ViewerIcon.js";

export function GraphStepper({ state }: { state: Pick<GraphViewState, "predicate" | "model" | "position" | "step"> }) {
  const text = useGraphText();
  const total = state.model.edges.length;
  if (!state.predicate || total === 0) return null;
  return (
    <div class="mtl-graph-stepper" role="group" aria-label={text("stepper")}>
      <button type="button" onClick={() => state.step(-1)}><ViewerIcon name="back" />{text("previous")}</button>
      <span>{state.position >= 0 ? text("position", { index: state.position + 1, total }) : text("stepStart", { total })}</span>
      <button type="button" onClick={() => state.step(1)}>{text("next")}<ViewerIcon name="forward" /></button>
      <span class="mtl-graph-note">{text("arrowHint")}</span>
    </div>
  );
}
