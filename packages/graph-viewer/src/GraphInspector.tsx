// SPDX-License-Identifier: Apache-2.0
// The details panel: names, connections and navigation. What a source knows
// about a node or a relation (definition, evidence, status) is the
// application's and goes into the slots.
import { isSymmetric, nodeKey, type ViewEdge, type ViewNode } from "@mappingthelaw/graph-model";
import type { ComponentChildren } from "preact";
import { useGraphText } from "./text.js";
import { SELECTION_PANEL_ID, type GraphViewState } from "./useGraphView.js";

export interface GraphInspectorSlots<E extends ViewEdge = ViewEdge> {
  nodeDetails: (node: ViewNode) => ComponentChildren;
  edgeDetails: (edge: E) => ComponentChildren;
  /** Explains how to choose something, while nothing is selected. */
  hint: ComponentChildren;
  /** Language of the labels in the data, where it differs from the page. */
  labelLang?: string | undefined;
}

export interface GraphInspectorProps<E extends ViewEdge> extends GraphInspectorSlots<E> {
  state: GraphViewState<E>;
}

function NodePanel<E extends ViewEdge>({ node, state, nodeDetails, labelLang }: GraphInspectorProps<E> & { node: ViewNode }) {
  const text = useGraphText();
  return (
    <>
      <p class="mtl-graph-eyebrow">{text(node.kind === "norm" ? "norm" : "concept")}</p>
      <h2 lang={labelLang}>{node.label}</h2>
      {nodeDetails(node)}
      <button type="button" onClick={() => state.setFocus(nodeKey(node))}>{text("neighborhood")}</button>
      <h3>{text("connections", { count: state.neighbors.length })}</h3>
      <ul class="mtl-graph-connections">
        {state.neighbors.map((e) => (
          <li key={e.taskKey}>
            <button type="button" onClick={() => state.chooseEdge(e)}>
              <span>{text(`predicateNames.${e.predicate}`)}</span>
              <span lang={labelLang}>{nodeKey(e.subject) === nodeKey(node) ? e.object.label : e.subject.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function EdgePanel<E extends ViewEdge>({ edge, state, edgeDetails, labelLang }: GraphInspectorProps<E> & { edge: E }) {
  const text = useGraphText();
  return (
    <>
      <p class="mtl-graph-eyebrow">{text("relation")}</p>
      <h2>{text(`predicateNames.${edge.predicate}`)}</h2>
      <div class="mtl-graph-endpoints">
        <button type="button" lang={labelLang} onClick={() => state.chooseNode(edge.subject)}>{edge.subject.label}</button>
        <span aria-hidden="true">{isSymmetric(edge.predicate) ? "↔" : "→"}</span>
        <button type="button" lang={labelLang} onClick={() => state.chooseNode(edge.object)}>{edge.object.label}</button>
      </div>
      {edgeDetails(edge)}
    </>
  );
}

export function GraphInspector<E extends ViewEdge>(props: GraphInspectorProps<E>) {
  const text = useGraphText();
  const { node, edge } = props.state;
  return (
    <aside id={SELECTION_PANEL_ID} class="mtl-graph-inspector" aria-label={text("selection")} aria-live="polite" tabIndex={-1}>
      {node ? <NodePanel {...props} node={node} />
        : edge ? <EdgePanel {...props} edge={edge} />
        : (
          <div class="mtl-graph-welcome">
            <span aria-hidden="true">◎</span>
            <h2>{text("choose")}</h2>
            <p>{props.hint}</p>
          </div>
        )}
    </aside>
  );
}
