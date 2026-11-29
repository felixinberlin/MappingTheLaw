// SPDX-License-Identifier: Apache-2.0
// Links to a selection. Only stable graph identifiers belong in an address, never case data.

export type GraphSelection = { kind: 'node' | 'edge'; id: string } | null;

export function graphSelectionFromHash(hash: string): GraphSelection {
  const values = new URLSearchParams(hash.replace(/^#/, ''));
  for (const kind of ['concept', 'norm', 'relation']) {
    const id = values.get(kind);
    if (id && id.length <= 1000) return kind === 'relation' ? { kind: 'edge', id: `edge:${id}` } : { kind: 'node', id: `${kind}:${id}` };
  }
  return null;
}

export function graphSelectionHash(selection: GraphSelection): string {
  if (!selection) return '';
  const separator = selection.id.indexOf(':');
  const kind = selection.kind === 'edge' ? 'relation' : selection.id.slice(0, separator);
  return `#${kind}=${encodeURIComponent(selection.id.slice(separator + 1))}`;
}

/** The chosen relation type travels in the same hash (`&type=`), so a reload keeps the filter. */
export function graphTypeFromHash(hash: string): string {
  return new URLSearchParams(hash.replace(/^#/, '')).get('type') ?? '';
}

export function graphHash(selection: GraphSelection, type: string): string {
  const base = graphSelectionHash(selection);
  return type ? `${base || '#'}${base ? '&' : ''}type=${encodeURIComponent(type)}` : base;
}

/** The relation type named in the hash, or none when the graph does not have that type. */
export function knownTypeFromHash(hash: string, predicates: readonly string[]): string {
  const type = graphTypeFromHash(hash);
  return predicates.includes(type) ? type : '';
}
