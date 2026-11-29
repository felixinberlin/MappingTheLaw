// SPDX-License-Identifier: Apache-2.0
// The state of a graph screen: filters, selection and their place in the
// address, the arrangement and the actions that change them. The application
// decides which statements there are.
import type { GraphArrangement, GraphCommand } from "@mappingthelaw/graph-canvas";
import {
  edgeKey, filterGraph, graphHash, graphSelectionFromHash, knownTypeFromHash, nodeKey,
  type GraphSelection, type HoldsAt, type ViewEdge, type ViewNode,
} from "@mappingthelaw/graph-model";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { useRelationStepper } from "./useRelationStepper.js";

/** The id of the details panel; a link to it keeps the selection. */
export const SELECTION_PANEL_ID = "graph-selection";

export interface GraphViewOptions<E extends ViewEdge> {
  /** Keep the same array between renders while nothing changed: a new one updates the canvas. */
  edges: readonly E[];
  /** Relation types offered as a filter and accepted from the address. */
  predicates: readonly string[];
  /** Nodes to show without a filter, when some have no statement. Default: the ends of the statements. */
  allNodes?: ViewNode[];
  /** Which statements hold on the chosen day (module-level function). Default: `agreedAt`. */
  holdsAt?: HoldsAt<E>;
  /** False where the statements have no dates to filter by. */
  dateFilter?: boolean;
  /** A node without statements that a link may still open. */
  findNode?: (key: string) => ViewNode | undefined;
  /** Redirects a selection from the address, e.g. from a merged duplicate to its survivor. */
  resolveSelection?: (selection: GraphSelection) => GraphSelection;
  /** Called first when the address changes, for further state the application keeps there. */
  onAddressChange?: () => void;
}

const currentHash = () => (typeof location === "undefined" ? "" : location.hash);

function useViewState<E extends ViewEdge>({ predicates, resolveSelection = (s) => s, onAddressChange }: GraphViewOptions<E>) {
  const [query, setQuery] = useState("");
  const [predicate, setPredicate] = useState(() => knownTypeFromHash(currentHash(), predicates));
  const [validAt, setValidAt] = useState("");
  const [focus, setFocus] = useState("");
  const [selection, setSelection] = useState<GraphSelection>(() => resolveSelection(graphSelectionFromHash(currentHash())));

  const readAddress = useRef(() => {});
  readAddress.current = () => {
    onAddressChange?.();
    const next = resolveSelection(graphSelectionFromHash(location.hash));
    if (!next && location.hash === `#${SELECTION_PANEL_ID}`) return;
    setQuery("");
    setPredicate(knownTypeFromHash(location.hash, predicates));
    setValidAt("");
    setFocus("");
    setSelection(next);
  };
  useEffect(() => {
    const read = () => readAddress.current();
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);

  return { query, setQuery, predicate, setPredicate, validAt, setValidAt, focus, setFocus, selection, setSelection };
}

function useActions(state: ReturnType<typeof useViewState>) {
  const [command, setCommand] = useState<GraphCommand>({ action: "fit", sequence: 0 });
  const show = (next: GraphSelection, type: string) => {
    state.setSelection(next);
    history.replaceState(null, "", `${location.pathname}${location.search}${graphHash(next, type)}`);
  };
  const select = (next: GraphSelection) => show(next, state.predicate);
  const chooseType = (type: string) => {
    state.setPredicate(type);
    show(null, type);
  };
  const run = (action: GraphCommand["action"]) => setCommand((previous) => ({ action, sequence: previous.sequence + 1 }));
  const clearFilters = () => {
    state.setQuery("");
    state.setValidAt("");
    state.setFocus("");
  };
  return {
    command,
    select,
    run,
    chooseType,
    chooseNode: (node: ViewNode) => select({ kind: "node", id: nodeKey(node) }),
    chooseEdge: (edge: ViewEdge) => select({ kind: "edge", id: edgeKey(edge) }),
    clearSelection: () => select(null),
    /** Opens a selection in the whole graph, without any filter. */
    open: (next: GraphSelection) => {
      clearFilters();
      state.setPredicate("");
      show(next, "");
    },
    reset: () => {
      clearFilters();
      chooseType("");
      run("fit");
    },
  };
}

export function useGraphView<E extends ViewEdge>(options: GraphViewOptions<E>) {
  const { edges, allNodes, holdsAt, dateFilter = true, findNode } = options;
  const state = useViewState(options);
  const actions = useActions(state);
  const [arrangement, setArrangement] = useState<GraphArrangement>("groups");
  const { query, predicate, focus, selection } = state;
  const validAt = dateFilter ? state.validAt : "";
  const unfiltered = !query && !predicate && !validAt && !focus;

  const model = useMemo(() => {
    const result = filterGraph(edges, { query, predicate, validAt, focus }, holdsAt);
    return unfiltered && allNodes ? { edges: result.edges, nodes: allNodes } : result;
  }, [edges, allNodes, holdsAt, query, predicate, validAt, focus]);

  const node = selection?.kind === "node"
    ? model.nodes.find((n) => nodeKey(n) === selection.id) ?? (unfiltered ? findNode?.(selection.id) : undefined)
    : undefined;
  const edge = selection?.kind === "edge" ? model.edges.find((e) => edgeKey(e) === selection.id) : undefined;
  const neighbors = node
    ? model.edges.filter((e) => nodeKey(e.subject) === nodeKey(node) || nodeKey(e.object) === nodeKey(node))
    : [];
  const stepper = useRelationStepper(predicate, model.edges, edge, actions.chooseEdge);

  return { ...state, ...actions, ...stepper, predicates: options.predicates, dateFilter, arrangement, setArrangement, model, node, edge, neighbors };
}

export type GraphViewState<E extends ViewEdge = ViewEdge> = ReturnType<typeof useGraphView<E>>;
