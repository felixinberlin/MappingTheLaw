// SPDX-License-Identifier: Apache-2.0
// Search, relation type and day. `children`: further filters of the application.
import type { ComponentChildren } from "preact";
import { useGraphText } from "./text.js";
import type { GraphViewState } from "./useGraphView.js";

type State = Pick<GraphViewState, "query" | "setQuery" | "predicate" | "chooseType" | "validAt" | "setValidAt" | "clearSelection" | "predicates" | "dateFilter">;

export function GraphFilters({ state, children }: { state: State; children?: ComponentChildren }) {
  const text = useGraphText();
  return (
    <div class="mtl-graph-filters">
      <div class="mtl-graph-filters-fields">
        <label>
          {text("search")}
          <input type="search" value={state.query} placeholder={text("searchHint")}
            onInput={(e) => { state.setQuery(e.currentTarget.value); state.clearSelection(); }} />
        </label>
        <label>
          {text("relationType")}
          <select value={state.predicate} onChange={(e) => {
            state.chooseType(e.currentTarget.value);
            // Leaves the field, so the arrow keys step through the relations.
            e.currentTarget.blur();
          }}>
            <option value="">{text("allTypes")}</option>
            {state.predicates.map((p) => <option key={p} value={p}>{text(`predicateNames.${p}`)}</option>)}
          </select>
        </label>
        {state.dateFilter && (
          <label>
            {text("legalDate")}
            <input type="date" value={state.validAt}
              onInput={(e) => { state.setValidAt(e.currentTarget.value); state.clearSelection(); }} />
          </label>
        )}
      </div>
      {children}
    </div>
  );
}
