// SPDX-License-Identifier: Apache-2.0
/**
 * Visual SVG sample of a relationship line or arrow in the graph.
 */
import type { JSX } from 'preact';
import { RELATION_LOOK } from './look.js';

export interface LineSampleProps {
  predicate?: string;
  dashed?: boolean;
}

/** A drawn sample of a line in the graph: the relation type's colour and line end, or the validity's line style. */
export function LineSample({ predicate, dashed }: LineSampleProps): JSX.Element {
  const look = predicate ? RELATION_LOOK[predicate] : undefined;
  const stroke = look ? `var(${look.color})` : 'var(--ink-2)';
  const end = look?.arrow ?? 'none';

  return (
    <svg
      class="mtl-graph-line-sample"
      width="34"
      height="12"
      viewBox="0 0 34 12"
      aria-hidden="true"
      style={{ color: stroke }}
    >
      <line
        x1={end === 'circle' ? 5 : 1}
        y1="6"
        x2={end === 'none' ? 33 : 25}
        y2="6"
        stroke="currentColor"
        stroke-width="2"
        stroke-dasharray={dashed ? '4 3' : undefined}
      />
      {end === 'circle' && (
        <>
          <circle cx="4" cy="6" r="3" fill="currentColor" />
          <circle cx="29" cy="6" r="3" fill="currentColor" />
        </>
      )}
      {end === 'triangle' && <path d="M24 1 L33 6 L24 11 Z" fill="currentColor" />}
      {end === 'vee' && <path d="M24 1 L33 6 L24 11 L27 6 Z" fill="currentColor" />}
      {end === 'chevron' && (
        <path d="M25 1 L33 6 L25 11" fill="none" stroke="currentColor" stroke-width="2" />
      )}
      {end === 'square' && <rect x="25" y="2" width="8" height="8" fill="currentColor" />}
      {end === 'diamond' && <path d="M29 1 L33 6 L29 11 L25 6 Z" fill="currentColor" />}
      {end === 'triangle-backcurve' && <path d="M23 1 Q27 6 23 11 L33 6 Z" fill="currentColor" />}
      {end === 'triangle-cross' && (
        <>
          <line x1="21" y1="2" x2="21" y2="10" stroke="currentColor" stroke-width="2" />
          <path d="M24 1 L33 6 L24 11 Z" fill="currentColor" />
        </>
      )}
      {end === 'tee' && <line x1="26" y1="1" x2="26" y2="11" stroke="currentColor" stroke-width="3" />}
      {end === 'triangle-tee' && (
        <>
          <line x1="22" y1="1" x2="22" y2="11" stroke="currentColor" stroke-width="2" />
          <path d="M25 1 L33 6 L25 11 Z" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
