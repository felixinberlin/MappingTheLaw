// SPDX-License-Identifier: Apache-2.0
// Stepping through the connections of one relation type, with the arrow keys or buttons.
import type { ViewEdge } from "@mappingthelaw/graph-model";
import { useEffect, useRef } from "preact/hooks";

function useArrowKeys(active: boolean, step: (by: 1 | -1) => void) {
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (event.altKey || event.ctrlKey || event.metaKey || target?.closest('input, select, textarea, [contenteditable="true"]')) return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        stepRef.current(event.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);
}

/** The index after a step; from no position, the first or the last one. Wraps around. */
export function nextIndex(position: number, by: 1 | -1, total: number): number {
  if (position < 0) return by > 0 ? 0 : total - 1;
  return (position + by + total) % total;
}

export function useRelationStepper<E extends ViewEdge>(predicate: string, edges: readonly E[], edge: E | undefined, onChooseEdge: (edge: E) => void) {
  const position = edge ? edges.indexOf(edge) : -1;
  const step = (by: 1 | -1) => {
    const next = edges[nextIndex(position, by, edges.length)];
    if (next) onChooseEdge(next);
  };
  useArrowKeys(Boolean(predicate), step);
  return { position, step };
}
