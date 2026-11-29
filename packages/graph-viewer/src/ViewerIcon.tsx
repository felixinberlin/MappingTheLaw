// SPDX-License-Identifier: Apache-2.0
// The few icons of the controls. Always decorative: the button carries the text.
const PATHS = {
  back: "M10 3 5 8l5 5",
  forward: "m6 3 5 5-5 5",
  maximize: "M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4",
  minimize: "M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4",
} as const;

export function ViewerIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg class="mtl-graph-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none"
      stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
