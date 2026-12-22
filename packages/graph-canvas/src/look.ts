// SPDX-License-Identifier: Apache-2.0
/**
 * Each relation type has its own colour and line end, so the type never depends on colour alone; the legend names both.
 * Line style stays for validity (dashed: open or disputed), thickness for a person's review.
 */
export type RelationArrow = 'none' | 'triangle' | 'vee' | 'square' | 'diamond' | 'tee' | 'circle' | 'chevron' | 'triangle-cross' | 'triangle-backcurve' | 'triangle-tee';
export const RELATION_LOOK: Record<string, { color: string; arrow: RelationArrow }> = {
  governed_by: { color: '--law', arrow: 'square' },
  requires: { color: '--info', arrow: 'triangle' },
  triggers: { color: '--warn', arrow: 'vee' },
  part_of: { color: '--good', arrow: 'diamond' },
  broader_than: { color: '--accent', arrow: 'chevron' },
  supersedes: { color: '--crit', arrow: 'tee' },
  related_to: { color: '--ink-2', arrow: 'none' },
  close_match: { color: '--accent', arrow: 'circle' },
  exact_match: { color: '--accent', arrow: 'circle' },
  identifies: { color: '--ink', arrow: 'triangle-cross' },
  evidence_for: { color: '--good', arrow: 'triangle-backcurve' },
  asks_for: { color: '--info', arrow: 'triangle-backcurve' },
  exception_to: { color: '--crit', arrow: 'triangle-tee' },
};
