// SPDX-License-Identifier: Apache-2.0
// Every node and relation of the view as native buttons, for keyboard and screen reader use.
import { isSymmetric, nodeKey } from "@mappingthelaw/graph-model";
import { useGraphText } from "./text.js";
import type { GraphViewState } from "./useGraphView.js";

export interface GraphAccessibleListProps {
  state: Pick<GraphViewState, "model" | "chooseNode" | "chooseEdge">;
  /** Language of the labels in the data, where it differs from the page. */
  labelLang?: string | undefined;
}

export function GraphAccessibleList({ state, labelLang }: GraphAccessibleListProps) {
  const text = useGraphText();
  return (
    <details class="mtl-graph-accessible">
      <summary>{text("accessible")}</summary>
      <h2>{text("nodes")}</h2>
      <div class="mtl-graph-node-list">
        {state.model.nodes.map((n) => (
          <button type="button" key={nodeKey(n)} lang={labelLang} onClick={() => state.chooseNode(n)}>{n.label}</button>
        ))}
      </div>
      <h2>{text("relations")}</h2>
      <ul class="mtl-graph-connections">
        {state.model.edges.map((e) => (
          <li key={e.taskKey}>
            <button type="button" onClick={() => state.chooseEdge(e)}>
              <span lang={labelLang}>
                {e.subject.label} <span aria-hidden="true">{isSymmetric(e.predicate) ? "↔" : "→"}</span>
                <span class="mtl-graph-sr-only">, </span>{e.object.label}
              </span>
              <span class="mtl-graph-sr-only">: </span>
              <span>{text(`predicateNames.${e.predicate}`)}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
