// SPDX-License-Identifier: Apache-2.0
// ELI markers: for every norm of a release, where it stands in an official LegalDocML.de file a person saved, and
// whether the norm's quote is in exactly that element. Pure: no files, no network, no clock. The caller reads the
// files and passes their SHA-256, so the same inputs always give the same markers.
//
// A marker is an address with a check, not a review. It never fills `eli` in norms.json: how an ELI for a single
// provision is written, and whether the RIS metadata may be published, are still open (docs/integrations/eli-legaldocml.md).

import { excerptFragments, missingFragments } from "@mappingthelaw/core";
import type { LegalDocMlDocument } from "@mappingthelaw/legaldocml";
import { resolveNormsAcrossCorpus, type EliMatchedGranularity, type EliMatchStatus } from "./resolve.js";

export const ELI_MARKERS_FORMAT = "mapping-the-law-eli-markers-v1";

export interface EliMarkerNormInput {
  readonly key: string;
  readonly fundstelle: string;
  readonly quote?: string;
}

export interface EliMarkerDocumentInput {
  readonly document: LegalDocMlDocument;
  /** SHA-256 (hex) of the unchanged file the document was parsed from. */
  readonly sha256: string;
}

/** found: every verbatim piece of the quote is in the element. not_found: a person should look. */
export type EliQuoteCheck = "found" | "not_found" | "not_checked";

export interface EliMarkerSource {
  readonly sha256: string;
  readonly workEli: string;
  readonly expressionEli: string;
  readonly expressionDate: string | null;
  readonly manifestationEli: string | null;
  readonly abbreviations: readonly string[];
  readonly articles: number;
}

export interface EliMarker {
  readonly key: string;
  readonly fundstelle: string;
  readonly status: EliMatchStatus;
  readonly reason: string;
  readonly quote: EliQuoteCheck;
  /** Only for a match (exact_paragraph, exact_absatz, coarser_match). */
  readonly sourceSha256?: string;
  readonly expressionEli?: string;
  readonly articleElementId?: string;
  readonly elementId?: string;
  readonly matchedGranularity?: EliMatchedGranularity;
  readonly repealed?: boolean;
}

export interface EliMarkersSummary {
  readonly norms: number;
  readonly exactParagraph: number;
  readonly exactAbsatz: number;
  readonly coarserMatch: number;
  readonly ambiguous: number;
  readonly unresolved: number;
  readonly quoteFound: number;
  readonly quoteNotFound: number;
  readonly quoteNotChecked: number;
}

export interface EliMarkersFile {
  readonly format: typeof ELI_MARKERS_FORMAT;
  readonly release: string;
  readonly sources: readonly EliMarkerSource[];
  readonly summary: EliMarkersSummary;
  readonly markers: readonly EliMarker[];
}

const SHA256 = /^[0-9a-f]{64}$/;
const RELEASE = /^\d+\.\d+\.\d+$/;
const MATCHED: ReadonlySet<EliMatchStatus> = new Set(["exact_paragraph", "exact_absatz", "coarser_match"]);

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function checkQuote(quote: string | undefined, text: string | undefined): EliQuoteCheck {
  if (!quote || !text || excerptFragments(quote).length === 0) return "not_checked";
  return missingFragments(quote, text).length === 0 ? "found" : "not_found";
}

/**
 * Markers for the norms of one release. Throws when the inputs could mix versions or sources: two files of the same
 * law (one expression per law), the same file twice, a malformed checksum or release number, or duplicate norm keys.
 */
export function buildEliMarkers(
  release: string,
  norms: readonly EliMarkerNormInput[],
  documents: readonly EliMarkerDocumentInput[],
): EliMarkersFile {
  if (!RELEASE.test(release)) throw new Error("The release must be a version such as 0.3.0.");
  const keys = new Set<string>();
  for (const norm of norms) {
    if (keys.has(norm.key)) throw new Error(`Duplicate norm key: ${norm.key}`);
    keys.add(norm.key);
  }
  const works = new Set<string>();
  const digests = new Set<string>();
  for (const { document, sha256 } of documents) {
    if (!SHA256.test(sha256)) throw new Error("Every file needs its SHA-256 as 64 lowercase hex digits.");
    if (digests.has(sha256)) throw new Error("The same file was given twice.");
    if (works.has(document.workEli)) {
      throw new Error(`Two files of the same law (${document.workEli}): use one expression per law.`);
    }
    digests.add(sha256);
    works.add(document.workEli);
  }

  const sorted = [...documents].sort((a, b) => compareText(a.document.expressionEli, b.document.expressionEli));
  const digestByExpression = new Map(sorted.map(({ document, sha256 }) => [document.expressionEli, sha256]));
  const texts = new Map<string, Map<string, string>>();
  for (const { document } of sorted) {
    const elements = new Map<string, string>();
    for (const article of document.articles) {
      elements.set(article.eId, article.text);
      for (const paragraph of article.paragraphs) elements.set(paragraph.eId, paragraph.text);
    }
    texts.set(document.expressionEli, elements);
  }

  const quotes = new Map(norms.map((norm) => [norm.key, norm.quote]));
  const report = resolveNormsAcrossCorpus(
    norms.map(({ key, fundstelle }) => ({ key, fundstelle })),
    sorted.map(({ document }) => document),
  );

  const markers: EliMarker[] = report.results.map((result) => {
    const base = { key: result.key, fundstelle: result.fundstelle, status: result.status, reason: result.reason };
    if (!MATCHED.has(result.status) || !result.expressionEli || !result.elementId) {
      return { ...base, quote: "not_checked" as const };
    }
    const text = texts.get(result.expressionEli)?.get(result.elementId);
    return {
      ...base,
      quote: checkQuote(quotes.get(result.key), text),
      sourceSha256: digestByExpression.get(result.expressionEli)!,
      expressionEli: result.expressionEli,
      ...(result.articleElementId ? { articleElementId: result.articleElementId } : {}),
      elementId: result.elementId,
      ...(result.matchedGranularity ? { matchedGranularity: result.matchedGranularity } : {}),
      repealed: result.repealed === true,
    };
  });

  const count = (test: (marker: EliMarker) => boolean) => markers.filter(test).length;
  return {
    format: ELI_MARKERS_FORMAT,
    release,
    sources: sorted.map(({ document, sha256 }) => ({
      sha256,
      workEli: document.workEli,
      expressionEli: document.expressionEli,
      expressionDate: document.expressionDate,
      manifestationEli: document.manifestationEli,
      abbreviations: [...document.abbreviations],
      articles: document.articles.length,
    })),
    summary: {
      norms: markers.length,
      exactParagraph: count((m) => m.status === "exact_paragraph"),
      exactAbsatz: count((m) => m.status === "exact_absatz"),
      coarserMatch: count((m) => m.status === "coarser_match"),
      ambiguous: count((m) => m.status === "ambiguous"),
      unresolved: count((m) => m.status === "unresolved"),
      quoteFound: count((m) => m.quote === "found"),
      quoteNotFound: count((m) => m.quote === "not_found"),
      quoteNotChecked: count((m) => m.quote === "not_checked"),
    },
    markers,
  };
}
