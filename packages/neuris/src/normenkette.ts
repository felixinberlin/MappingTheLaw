// SPDX-License-Identifier: Apache-2.0
// Deterministic linker mapping NeuRIS court decision `normenkette` entries to MappingTheLaw norm keys.
// Informational linking only: never changes expert review status or human votes.

export interface NeurisDecisionDetail {
  readonly dokumentNummer: string;
  readonly ecli: string | null;
  readonly aktenzeichen: string | null;
  readonly datum: string | null;
  readonly gericht: string | null;
  readonly spruchkoerper: string | null;
  readonly leitsatz: string | null;
  readonly normenkette: readonly string[];
}

export interface ParsedNormenketteRef {
  readonly raw: string;
  readonly lawRaw: string;
  readonly lawSlug: string;
  readonly section: string;
  readonly absatz: string | null;
  readonly candidateKeys: readonly string[];
}

export interface LinkedDecisionMatch {
  readonly dokumentNummer: string;
  readonly ecli: string | null;
  readonly aktenzeichen: string | null;
  readonly datum: string | null;
  readonly gericht: string | null;
  readonly leitsatz: string | null;
  readonly matchedNormKeys: readonly string[];
  readonly matchedCitations: readonly string[];
}

const ROMAN_BOOK_TO_ARABIC: Readonly<Record<string, string>> = {
  I: "1",
  II: "2",
  III: "3",
  IV: "4",
  V: "5",
  VI: "6",
  VII: "7",
  VIII: "8",
  IX: "9",
  X: "10",
  XI: "11",
  XII: "12",
  XIV: "14",
};

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function normalizeLawToSlug(lawRaw: string): string {
  const cleaned = lawRaw.trim().replace(/\s+/g, " ");
  const sgbMatch = cleaned.match(/^SGB\s+([0-9]+|XIV|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)$/i);
  if (sgbMatch) {
    const book = sgbMatch[1]!.toUpperCase();
    const num = ROMAN_BOOK_TO_ARABIC[book] ?? book;
    return `sgb${num}`;
  }
  const baseLaw = cleaned.replace(/\s+\d{1,4}$/, "");
  return baseLaw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Parses a NeuRIS `/v1/rechtsprechung` `normenkette` string such as
 * `"SGB 2 § 22 Abs 1 S 4"`, `"SGB 10 § 50 Abs 1 S 1"`, or `"SGG § 86b Abs 2"`
 * into deterministic candidate norm keys.
 */
export function parseNeurisNormenketteEntry(entry: string): ParsedNormenketteRef | null {
  const trimmed = entry.trim();
  if (!trimmed) return null;
  const match = trimmed.match(
    /^([A-Za-zÄÖÜäöüß0-9-]+(?:\s+(?:[0-9]{1,2}|XIV|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I))?)\s+(?:§|Art\.?|Artikel)\s*(\d+[a-z]?)(?:\s+Abs\.?\s*(\d+[a-z]?))?/i,
  );
  if (!match) return null;

  const lawRaw = match[1]!.trim();
  const section = match[2]!.toLowerCase();
  const absatz = match[3] ? match[3].toLowerCase() : null;
  const lawSlug = normalizeLawToSlug(lawRaw);

  const candidates = new Set<string>();
  if (absatz) {
    candidates.add(`${lawSlug}_${section}_${absatz}`);
    candidates.add(`${lawSlug}_${section}${absatz}`);
  }
  candidates.add(`${lawSlug}_${section}`);
  candidates.add(`${lawSlug}${section}`);

  return {
    raw: trimmed,
    lawRaw,
    lawSlug,
    section,
    absatz,
    candidateKeys: [...candidates],
  };
}

/** Deterministically maps court decisions via `normenkette` to known norm keys (informational links only). */
export function linkNeurisDecisionsToNormKeys(
  decisions: readonly NeurisDecisionDetail[],
  knownNormKeys: ReadonlySet<string>,
): LinkedDecisionMatch[] {
  const linked: LinkedDecisionMatch[] = [];
  for (const decision of decisions) {
    const matchedNormKeys = new Set<string>();
    const matchedCitations = new Set<string>();
    for (const rawEntry of decision.normenkette) {
      const parsed = parseNeurisNormenketteEntry(rawEntry);
      if (!parsed) continue;
      let hit = false;
      for (const candidate of parsed.candidateKeys) {
        if (knownNormKeys.has(candidate)) {
          matchedNormKeys.add(candidate);
          hit = true;
        }
      }
      if (hit) matchedCitations.add(rawEntry.trim());
    }
    if (matchedNormKeys.size > 0) {
      linked.push({
        dokumentNummer: decision.dokumentNummer,
        ecli: decision.ecli,
        aktenzeichen: decision.aktenzeichen,
        datum: decision.datum,
        gericht: decision.gericht,
        leitsatz: decision.leitsatz,
        matchedNormKeys: [...matchedNormKeys].sort(compareText),
        matchedCitations: [...matchedCitations].sort(compareText),
      });
    }
  }
  return linked.sort((a, b) => compareText(a.dokumentNummer, b.dokumentNummer));
}
