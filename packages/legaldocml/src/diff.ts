// SPDX-License-Identifier: Apache-2.0
// Structural comparison between two parsed Expression ELIs of a LegalDocML.de 1.9 statute.
// Pure library helper: detects added, removed, newly repealed, renamed, or Absatz-shifted articles.

import type { LegalDocMlArticle, LegalDocMlDocument } from "./parser.js";

export interface LegalDocMlArticleSummary {
  readonly number: string;
  readonly eId: string;
  readonly heading: string;
}

export interface LegalDocMlHeadingChange {
  readonly number: string;
  readonly eId: string;
  readonly before: string;
  readonly after: string;
}

export interface LegalDocMlAbsatzCountChange {
  readonly number: string;
  readonly eId: string;
  readonly beforeCount: number;
  readonly afterCount: number;
}

export interface LegalDocMlVersionDiff {
  readonly workEli: string;
  readonly sameWork: boolean;
  readonly olderExpressionEli: string;
  readonly newerExpressionEli: string;
  readonly olderDate: string | null;
  readonly newerDate: string | null;
  readonly addedArticles: readonly LegalDocMlArticleSummary[];
  readonly removedArticles: readonly LegalDocMlArticleSummary[];
  readonly newlyRepealed: readonly { readonly number: string; readonly eId: string }[];
  readonly headingChanges: readonly LegalDocMlHeadingChange[];
  readonly absatzCountChanges: readonly LegalDocMlAbsatzCountChange[];
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function indexArticlesByNumber(articles: readonly LegalDocMlArticle[]): Map<string, LegalDocMlArticle> {
  const indexed = new Map<string, LegalDocMlArticle>();
  for (const article of articles) {
    if (article.number && !indexed.has(article.number)) {
      indexed.set(article.number, article);
    }
  }
  return indexed;
}

/** Compare two parsed LegalDocML documents to detect structural statutory drift. */
export function diffLegalDocMlVersions(
  olderDoc: LegalDocMlDocument,
  newerDoc: LegalDocMlDocument,
): LegalDocMlVersionDiff {
  const olderMap = indexArticlesByNumber(olderDoc.articles);
  const newerMap = indexArticlesByNumber(newerDoc.articles);

  const addedArticles: LegalDocMlArticleSummary[] = [];
  const removedArticles: LegalDocMlArticleSummary[] = [];
  const newlyRepealed: { number: string; eId: string }[] = [];
  const headingChanges: LegalDocMlHeadingChange[] = [];
  const absatzCountChanges: LegalDocMlAbsatzCountChange[] = [];

  for (const [number, newerArticle] of newerMap.entries()) {
    const olderArticle = olderMap.get(number);
    if (!olderArticle) {
      addedArticles.push({ number, eId: newerArticle.eId, heading: newerArticle.heading });
      continue;
    }
    if (!olderArticle.repealed && newerArticle.repealed) {
      newlyRepealed.push({ number, eId: newerArticle.eId });
    }
    if (olderArticle.heading !== newerArticle.heading) {
      headingChanges.push({
        number,
        eId: newerArticle.eId,
        before: olderArticle.heading,
        after: newerArticle.heading,
      });
    }
    if (olderArticle.paragraphs.length !== newerArticle.paragraphs.length) {
      absatzCountChanges.push({
        number,
        eId: newerArticle.eId,
        beforeCount: olderArticle.paragraphs.length,
        afterCount: newerArticle.paragraphs.length,
      });
    }
  }

  for (const [number, olderArticle] of olderMap.entries()) {
    if (!newerMap.has(number)) {
      removedArticles.push({ number, eId: olderArticle.eId, heading: olderArticle.heading });
    }
  }

  const byNumber = <T extends { readonly number: string }>(items: T[]): T[] =>
    items.sort((a, b) => compareText(a.number, b.number));

  return {
    workEli: newerDoc.workEli || olderDoc.workEli,
    sameWork: olderDoc.workEli === newerDoc.workEli,
    olderExpressionEli: olderDoc.expressionEli,
    newerExpressionEli: newerDoc.expressionEli,
    olderDate: olderDoc.expressionDate,
    newerDate: newerDoc.expressionDate,
    addedArticles: byNumber(addedArticles),
    removedArticles: byNumber(removedArticles),
    newlyRepealed: byNumber(newlyRepealed),
    headingChanges: byNumber(headingChanges),
    absatzCountChanges: byNumber(absatzCountChanges),
  };
}
