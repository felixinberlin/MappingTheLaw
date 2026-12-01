// SPDX-License-Identifier: Apache-2.0
// Offline resolver matching release norm citations against parsed LegalDocML.de 1.9 documents.
// Distinguishes exact paragraph, exact Absatz, coarser match (e.g. Satz/Nr./Absatz range),
// ambiguous (multi-law or multi-paragraph), and unresolved references. Never invents ELIs.

import { findNormCitations, parseNormTitle, type NormAddress } from "@mappingthelaw/core";
import type { LegalDocMlArticle, LegalDocMlDocument } from "@mappingthelaw/legaldocml";

export interface ReleaseNormInput {
  readonly key: string;
  readonly fundstelle: string;
  readonly quellenstand?: string | null;
}

export type EliMatchStatus =
  | "exact_paragraph"
  | "exact_absatz"
  | "coarser_match"
  | "ambiguous"
  | "unresolved";

export type EliMatchedGranularity = "paragraph" | "absatz";

export interface EliNormResolution {
  readonly key: string;
  readonly fundstelle: string;
  readonly status: EliMatchStatus;
  readonly reason: string;
  readonly workEli?: string;
  readonly expressionEli?: string;
  readonly expressionDate?: string | null;
  readonly manifestationEli?: string | null;
  readonly articleElementId?: string;
  readonly elementId?: string;
  readonly matchedGranularity?: EliMatchedGranularity;
  readonly repealed?: boolean;
  readonly paragraphHtml?: string;
}

export interface EliResolutionSummary {
  readonly total: number;
  readonly exactParagraph: number;
  readonly exactAbsatz: number;
  readonly coarserMatch: number;
  readonly ambiguous: number;
  readonly unresolved: number;
  readonly repealed: number;
}

export interface EliResolutionReport {
  readonly workEli: string;
  readonly expressionEli: string;
  readonly expressionDate: string | null;
  readonly manifestationEli: string | null;
  readonly abbreviations: readonly string[];
  readonly summary: EliResolutionSummary;
  readonly results: readonly EliNormResolution[];
}

export interface ResolveOptions {
  /** Optional portal origin (e.g. https://testphase.rechtsinformationen.bund.de) for paragraph HTML links. */
  readonly portalBase?: string;
}

export interface CorpusStatuteSummary {
  readonly workEli: string;
  readonly expressionEli: string;
  readonly expressionDate: string | null;
  readonly abbreviations: readonly string[];
  readonly articleCount: number;
  readonly matchedTotal: number;
  readonly exactParagraph: number;
  readonly exactAbsatz: number;
  readonly coarserMatch: number;
  readonly ambiguous: number;
  readonly repealed: number;
}

export interface CorpusEliResolutionReport {
  readonly totalNorms: number;
  readonly resolvedTotal: number;
  readonly coverageRatio: number;
  readonly summary: EliResolutionSummary;
  readonly statutes: readonly CorpusStatuteSummary[];
  readonly unresolvedByPrefix: Readonly<Record<string, number>>;
  readonly results: readonly EliNormResolution[];
}

const STATUS_RANK: Readonly<Record<EliMatchStatus, number>> = {
  exact_absatz: 5,
  exact_paragraph: 4,
  coarser_match: 3,
  ambiguous: 2,
  unresolved: 1,
};

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function normalizeLawName(raw: string): string {
  const parsed = parseNormTitle(`§ 1 ${raw.trim()}`);
  if (parsed.length > 0 && parsed[0]!.law) {
    return parsed[0]!.law.toUpperCase();
  }
  return raw.replace(/\s+/g, " ").trim().toUpperCase();
}

function buildDocumentLaws(doc: LegalDocMlDocument): Set<string> {
  const laws = new Set<string>();
  for (const abbr of doc.abbreviations) {
    laws.add(abbr.replace(/\s+/g, " ").trim().toUpperCase());
    laws.add(normalizeLawName(abbr));
  }
  return laws;
}

function buildParagraphHtml(manifestationEli: string | null, articleId: string, elementId: string, portalBase?: string): string | undefined {
  if (!portalBase || !manifestationEli) return undefined;
  let base: URL;
  let manifest: URL;
  try {
    base = new URL(portalBase);
    manifest = new URL(manifestationEli);
  } catch {
    return undefined;
  }
  if (base.protocol !== "https:") return undefined;
  const manifestPath = manifest.pathname.replace(/\.xml$/i, "");
  const fragment = elementId === articleId ? "" : `#${encodeURIComponent(elementId)}`;
  return `${base.origin}/v1/legislation${manifestPath}/${encodeURIComponent(articleId)}.html${fragment}`;
}

function matchedResult(
  norm: ReleaseNormInput,
  doc: LegalDocMlDocument,
  article: LegalDocMlArticle,
  elementId: string,
  matchedGranularity: EliMatchedGranularity,
  status: "exact_paragraph" | "exact_absatz" | "coarser_match",
  reason: string,
  portalBase?: string,
): EliNormResolution {
  const paragraphHtml = buildParagraphHtml(doc.manifestationEli, article.eId, elementId, portalBase);
  return {
    key: norm.key,
    fundstelle: norm.fundstelle,
    status,
    reason,
    workEli: doc.workEli,
    expressionEli: doc.expressionEli,
    expressionDate: doc.expressionDate,
    manifestationEli: doc.manifestationEli,
    articleElementId: article.eId,
    elementId,
    matchedGranularity,
    repealed: article.repealed,
    ...(paragraphHtml !== undefined ? { paragraphHtml } : {}),
  };
}

function hasFinerQualifiers(address: NormAddress): boolean {
  return Boolean(address.satz || address.nummer || address.buchstabe);
}

function resolveSingleNorm(
  norm: ReleaseNormInput,
  doc: LegalDocMlDocument,
  docLaws: ReadonlySet<string>,
  articlesByNumber: ReadonlyMap<string, readonly LegalDocMlArticle[]>,
  portalBase?: string,
): EliNormResolution {
  const spans = findNormCitations([{ page: 1, text: norm.fundstelle }]);
  const parsedAddresses = spans.flatMap((span) => span.addresses);
  const addresses = parsedAddresses.length > 0 ? parsedAddresses : parseNormTitle(norm.fundstelle);
  const following = spans.some((span) => span.following);

  if (addresses.length === 0) {
    return { key: norm.key, fundstelle: norm.fundstelle, status: "unresolved", reason: "Citation could not be parsed" };
  }

  const lawNames = new Set(addresses.map((a) => (a.law ? normalizeLawName(a.law) : "")));
  const matchesDocLaw = [...lawNames].some((name) => name !== "" && docLaws.has(name));
  if (!matchesDocLaw) {
    return {
      key: norm.key,
      fundstelle: norm.fundstelle,
      status: "unresolved",
      reason: "Citation targets another statute",
    };
  }

  if (lawNames.size > 1 || lawNames.has("")) {
    return {
      key: norm.key,
      fundstelle: norm.fundstelle,
      status: "ambiguous",
      reason: "Citation links multiple statutes",
    };
  }

  const paragraphNumbers = new Set(addresses.map((a) => a.paragraph.toLowerCase()));
  if (paragraphNumbers.size > 1 || following) {
    return {
      key: norm.key,
      fundstelle: norm.fundstelle,
      status: "ambiguous",
      reason: following ? "Citation uses open range (ff.)" : "Citation spans multiple paragraphs",
    };
  }

  const paragraphNumber = [...paragraphNumbers][0]!;
  const matchingArticles = articlesByNumber.get(paragraphNumber) ?? [];
  if (matchingArticles.length === 0) {
    return {
      key: norm.key,
      fundstelle: norm.fundstelle,
      status: "unresolved",
      reason: "Paragraph not found in document",
    };
  }
  if (matchingArticles.length > 1) {
    return {
      key: norm.key,
      fundstelle: norm.fundstelle,
      status: "ambiguous",
      reason: "Multiple articles share this paragraph number",
    };
  }
  const article = matchingArticles[0]!;

  const distinctAbsaetze = new Set(addresses.map((a) => a.absatz?.toLowerCase() ?? ""));
  const anyFiner = addresses.some(hasFinerQualifiers);

  // Single paragraph, no Absatz, no finer qualifiers -> exact paragraph match.
  if (addresses.length === 1 && !addresses[0]!.absatz && !anyFiner) {
    return matchedResult(
      norm,
      doc,
      article,
      article.eId,
      "paragraph",
      "exact_paragraph",
      "Exact paragraph match",
      portalBase,
    );
  }

  // Single Absatz cited (possibly with finer Satz/Nr./Buchstabe qualifiers).
  if (distinctAbsaetze.size === 1 && !distinctAbsaetze.has("")) {
    const absNum = [...distinctAbsaetze][0]!;
    const matchingParagraphs = article.paragraphs.filter((p) => p.number === absNum);
    if (matchingParagraphs.length === 1) {
      const targetParagraph = matchingParagraphs[0]!;
      if (addresses.length === 1 && !anyFiner) {
        return matchedResult(
          norm,
          doc,
          article,
          targetParagraph.eId,
          "absatz",
          "exact_absatz",
          "Exact Absatz match",
          portalBase,
        );
      }
      return matchedResult(
        norm,
        doc,
        article,
        targetParagraph.eId,
        "absatz",
        "coarser_match",
        "Citation specifies Satz, Nummer, or Buchstabe; matched at Absatz element",
        portalBase,
      );
    }
    return {
      key: norm.key,
      fundstelle: norm.fundstelle,
      status: "unresolved",
      reason: "Cited Absatz not found in article",
    };
  }

  // Single paragraph with multiple Absätze or Satz/Nr. without Absatz -> paragraph-level coarser match.
  return matchedResult(
    norm,
    doc,
    article,
    article.eId,
    "paragraph",
    "coarser_match",
    "Citation spans multiple Absätze or sub-paragraph units; matched at paragraph element",
    portalBase,
  );
}

/** Resolve release norms offline against a parsed LegalDocML.de 1.9 document. */
export function resolveNormsFromLegalDocMl(
  norms: readonly ReleaseNormInput[],
  doc: LegalDocMlDocument,
  options: ResolveOptions = {},
): EliResolutionReport {
  const docLaws = buildDocumentLaws(doc);
  const articlesByNumber = new Map<string, LegalDocMlArticle[]>();
  for (const article of doc.articles) {
    if (!article.number) continue;
    const list = articlesByNumber.get(article.number);
    if (list) list.push(article);
    else articlesByNumber.set(article.number, [article]);
  }

  const results = [...norms]
    .sort((a, b) => compareText(a.key, b.key))
    .map((norm) => resolveSingleNorm(norm, doc, docLaws, articlesByNumber, options.portalBase));

  return {
    workEli: doc.workEli,
    expressionEli: doc.expressionEli,
    expressionDate: doc.expressionDate,
    manifestationEli: doc.manifestationEli,
    abbreviations: doc.abbreviations,
    summary: {
      total: results.length,
      exactParagraph: results.filter((r) => r.status === "exact_paragraph").length,
      exactAbsatz: results.filter((r) => r.status === "exact_absatz").length,
      coarserMatch: results.filter((r) => r.status === "coarser_match").length,
      ambiguous: results.filter((r) => r.status === "ambiguous").length,
      unresolved: results.filter((r) => r.status === "unresolved").length,
      repealed: results.filter((r) => r.repealed === true).length,
    },
    results,
  };
}

/**
 * Resolve release norms across multiple parsed LegalDocML.de 1.9 documents,
 * picking the highest-precision match per norm deterministically.
 */
export function resolveNormsAcrossCorpus(
  norms: readonly ReleaseNormInput[],
  docs: readonly LegalDocMlDocument[],
  options: ResolveOptions = {},
): CorpusEliResolutionReport {
  const sortedNorms = [...norms].sort((a, b) => compareText(a.key, b.key));
  const sortedDocs = [...docs].sort(
    (a, b) => compareText(a.expressionEli, b.expressionEli) || compareText(a.workEli, b.workEli),
  );

  const bestByKey = new Map<string, EliNormResolution>();
  const statutes: CorpusStatuteSummary[] = [];

  for (const doc of sortedDocs) {
    const report = resolveNormsFromLegalDocMl(sortedNorms, doc, options);
    const matchedTotal =
      report.summary.exactParagraph + report.summary.exactAbsatz + report.summary.coarserMatch;
    statutes.push({
      workEli: doc.workEli,
      expressionEli: doc.expressionEli,
      expressionDate: doc.expressionDate,
      abbreviations: doc.abbreviations,
      articleCount: doc.articles.length,
      matchedTotal,
      exactParagraph: report.summary.exactParagraph,
      exactAbsatz: report.summary.exactAbsatz,
      coarserMatch: report.summary.coarserMatch,
      ambiguous: report.summary.ambiguous,
      repealed: report.summary.repealed,
    });

    for (const res of report.results) {
      const prev = bestByKey.get(res.key);
      if (!prev || STATUS_RANK[res.status] > STATUS_RANK[prev.status]) {
        bestByKey.set(res.key, res);
      }
    }
  }

  const results: EliNormResolution[] = sortedNorms.map(
    (norm) =>
      bestByKey.get(norm.key) ?? {
        key: norm.key,
        fundstelle: norm.fundstelle,
        status: "unresolved",
        reason:
          sortedDocs.length === 0
            ? "No LegalDocML documents provided"
            : "No parsed LegalDocML statute in corpus matched this norm",
      },
  );

  const prefixCounts = new Map<string, number>();
  let exactParagraph = 0;
  let exactAbsatz = 0;
  let coarserMatch = 0;
  let ambiguous = 0;
  let unresolved = 0;
  let repealed = 0;

  for (const res of results) {
    if (res.status === "exact_paragraph") exactParagraph += 1;
    else if (res.status === "exact_absatz") exactAbsatz += 1;
    else if (res.status === "coarser_match") coarserMatch += 1;
    else if (res.status === "ambiguous") ambiguous += 1;
    else {
      unresolved += 1;
      const prefix = res.key.split("_")[0] ?? res.key;
      prefixCounts.set(prefix, (prefixCounts.get(prefix) ?? 0) + 1);
    }
    if (res.repealed === true) repealed += 1;
  }

  const unresolvedByPrefix: Record<string, number> = {};
  for (const prefix of [...prefixCounts.keys()].sort(compareText)) {
    unresolvedByPrefix[prefix] = prefixCounts.get(prefix)!;
  }

  const resolvedTotal = exactParagraph + exactAbsatz + coarserMatch;
  return {
    totalNorms: results.length,
    resolvedTotal,
    coverageRatio: results.length > 0 ? resolvedTotal / results.length : 0,
    summary: {
      total: results.length,
      exactParagraph,
      exactAbsatz,
      coarserMatch,
      ambiguous,
      unresolved,
      repealed,
    },
    statutes,
    unresolvedByPrefix,
    results,
  };
}
