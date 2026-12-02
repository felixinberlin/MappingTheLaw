// SPDX-License-Identifier: Apache-2.0
// Finds a quoted passage in statute wording, tolerant of spacing, quote marks and hyphenation only.

/** Normalises wording for comparison: one space, straight quotes, no soft hyphens, unified dashes. */
export function normalizeWording(text: string): string {
  return text
    .normalize("NFC")
    .replace(/­/g, "")
    .replace(/[„“”»«]/g, '"')
    .replace(/[‚‘’]/g, "'")
    .replace(/[‐‑‒–—]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:)])/g, "$1")
    .trim();
}

/**
 * True when the quote occurs in the wording. "[…]" or "..." in the quote stands for an omission: every part must then
 * occur, in order. Case and letters are compared exactly; parts shorter than 12 characters never count as a match on
 * their own, so a quote cannot be "found" by a single common word.
 */
export function containsQuote(wording: string, quote: string): boolean {
  const haystack = normalizeWording(wording);
  const parts = normalizeWording(quote).split(/\s*(?:\[…\]|\[\.\.\.\]|…|\.\.\.)\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0 || parts.every((p) => p.length < 12)) return false;
  let from = 0;
  for (const part of parts) {
    const at = haystack.indexOf(part, from);
    if (at < 0) return false;
    from = at + part.length;
  }
  return true;
}
