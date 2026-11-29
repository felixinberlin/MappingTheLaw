// SPDX-License-Identifier: Apache-2.0
// Reviewed and proposed mappings between graph concepts and external vocabularies (SSSOM / SKOS).
// Originally sketched in Jobcenter-Hilfe / sozialrecht-knowledge (fimSchemaOrgAdapter.ts); moved and
// rewritten for SSSOM 1.0 under Apache-2.0 (decision E15). Never echoes input values in errors.

import { isIsoDate, looksLikeCaseData } from "@mappingthelaw/core";

export type TermVocabulary = "schema.org" | "fim-xdf3" | "cpsv-ap" | "cccev" | (string & {});

export type TermMatchKind = "exact" | "close" | "broad" | "narrow" | "related";

export type SssomPredicate =
  | "skos:exactMatch"
  | "skos:closeMatch"
  | "skos:broadMatch"
  | "skos:narrowMatch"
  | "skos:relatedMatch";

export type TermReviewStatus = "proposed" | "reviewed" | "rejected";

export interface TermLink {
  readonly subjectId: string;
  readonly subjectLabel: string;
  readonly predicate: TermMatchKind;
  readonly objectVocabulary: TermVocabulary;
  readonly objectId: string;
  readonly objectLabel: string;
  readonly objectSourceVersion: string;
  readonly reason: string;
  readonly mappingJustification: string;
  readonly authorId: string;
  readonly mappingDate: string;
  readonly reviewStatus: TermReviewStatus;
  readonly reviewedBy?: string;
  readonly reviewedAt?: string;
  readonly reviewedSourceUri?: string;
}

export interface TermLinkInput {
  readonly subjectId: string;
  readonly subjectLabel: string;
  readonly predicate: TermMatchKind;
  readonly objectVocabulary: TermVocabulary;
  readonly objectId: string;
  readonly objectLabel: string;
  readonly objectSourceVersion: string;
  readonly reason: string;
  readonly mappingJustification?: string;
  readonly authorId: string;
  readonly mappingDate: string;
  readonly reviewStatus?: TermReviewStatus;
  readonly reviewedBy?: string;
  readonly reviewedAt?: string;
  readonly reviewedSourceUri?: string;
}

export const PREDICATE_TO_SKOS: Readonly<Record<TermMatchKind, SssomPredicate>> = Object.freeze({
  exact: "skos:exactMatch",
  close: "skos:closeMatch",
  broad: "skos:broadMatch",
  narrow: "skos:narrowMatch",
  related: "skos:relatedMatch",
});

export const SKOS_TO_PREDICATE: Readonly<Record<SssomPredicate, TermMatchKind>> = Object.freeze({
  "skos:exactMatch": "exact",
  "skos:closeMatch": "close",
  "skos:broadMatch": "broad",
  "skos:narrowMatch": "narrow",
  "skos:relatedMatch": "related",
});

const REVIEW_STATUSES: readonly TermReviewStatus[] = ["proposed", "reviewed", "rejected"];
const CONTROL_CHARS = /[\t\r\n]/;
const CURIE_PATTERN = /^[A-Za-z_][A-Za-z0-9._-]*:[^\s]+$/;
const UNSAFE_SCHEME = /^(?:http|javascript|data|file|mailto|vbscript|ftp):/i;
const BG_NUMBER_PATTERN = /\b(?:\d{5}BG\d{7}|\d{6}\/\d{7})\b/i;
const IBAN_PATTERN = /\b[A-Z]{2}\d{2}[A-Z0-9]{12,30}\b/;

export function hasControlCharacters(value: string): boolean {
  return CONTROL_CHARS.test(value);
}

export function isHttpsUri(value: string): boolean {
  if (!value || /\s/.test(value) || hasControlCharacters(value)) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function isCurieOrHttpsUri(value: string): boolean {
  if (!value || hasControlCharacters(value) || /\s/.test(value)) return false;
  if (value.startsWith("https://")) return isHttpsUri(value);
  if (UNSAFE_SCHEME.test(value)) return false;
  return CURIE_PATTERN.test(value) && !value.includes("//");
}

export function hasPersonalCaseData(value: string): boolean {
  return looksLikeCaseData(value) || BG_NUMBER_PATTERN.test(value) || IBAN_PATTERN.test(value);
}

function checkRequiredText(value: unknown, field: string, problems: string[]): void {
  if (typeof value !== "string" || value.trim() === "") {
    problems.push(`${field} is required`);
    return;
  }
  if (hasControlCharacters(value)) problems.push(`${field} must not contain tabs or line breaks`);
}

function checkIdentifier(value: unknown, field: string, problems: string[]): void {
  if (typeof value !== "string" || !isCurieOrHttpsUri(value)) {
    problems.push(`${field} must be a CURIE or https URI`);
  }
}

export function validateTermLink(link: TermLink): string[] {
  const problems: string[] = [];

  checkIdentifier(link.subjectId, "subjectId", problems);
  checkRequiredText(link.subjectLabel, "subjectLabel", problems);
  if (!Object.hasOwn(PREDICATE_TO_SKOS, link.predicate)) {
    problems.push("predicate is not supported");
  }
  checkRequiredText(link.objectVocabulary, "objectVocabulary", problems);
  checkIdentifier(link.objectId, "objectId", problems);
  checkRequiredText(link.objectLabel, "objectLabel", problems);
  checkRequiredText(link.objectSourceVersion, "objectSourceVersion", problems);
  checkRequiredText(link.reason, "reason", problems);
  checkIdentifier(link.mappingJustification, "mappingJustification", problems);
  checkIdentifier(link.authorId, "authorId", problems);

  if (!isIsoDate(link.mappingDate)) {
    problems.push("mappingDate must be a valid ISO date");
  }
  if (!REVIEW_STATUSES.includes(link.reviewStatus)) {
    problems.push("reviewStatus is not supported");
  }

  if (link.reviewedBy !== undefined) {
    checkIdentifier(link.reviewedBy, "reviewedBy", problems);
  }
  if (link.reviewedAt !== undefined && !isIsoDate(link.reviewedAt)) {
    problems.push("reviewedAt must be a valid ISO date");
  }
  if (link.reviewedSourceUri !== undefined && (!isHttpsUri(link.reviewedSourceUri) || link.reviewedSourceUri.includes("|"))) {
    problems.push("reviewedSourceUri must be an https URI");
  }

  if (link.reviewStatus === "reviewed" && (!link.reviewedBy || !link.reviewedAt)) {
    problems.push("reviewed mappings require reviewedBy and reviewedAt");
  }
  if (link.predicate === "exact" && (link.reviewStatus !== "reviewed" || !link.reviewedBy || !link.reviewedAt)) {
    problems.push("exact matches require human review with reviewedBy and reviewedAt");
  }

  const textFields: readonly [string, unknown][] = [
    ["subjectLabel", link.subjectLabel],
    ["objectVocabulary", link.objectVocabulary],
    ["objectLabel", link.objectLabel],
    ["objectSourceVersion", link.objectSourceVersion],
    ["reason", link.reason],
  ];
  for (const [field, value] of textFields) {
    if (typeof value === "string" && hasPersonalCaseData(value)) {
      problems.push(`${field} must not contain personal case data`);
    }
  }

  return problems;
}

export function createTermLink(input: TermLinkInput): TermLink {
  const reviewStatus: TermReviewStatus = input.reviewStatus ?? "proposed";
  const defaultJustification = reviewStatus === "reviewed"
    ? "semapv:ManualMappingCuration"
    : "semapv:UnspecifiedMatching";
  const trimmedJustification = input.mappingJustification?.trim();

  const link: TermLink = {
    subjectId: input.subjectId.trim(),
    subjectLabel: input.subjectLabel.trim(),
    predicate: input.predicate,
    objectVocabulary: input.objectVocabulary.trim(),
    objectId: input.objectId.trim(),
    objectLabel: input.objectLabel.trim(),
    objectSourceVersion: input.objectSourceVersion.trim(),
    reason: input.reason.trim(),
    mappingJustification: trimmedJustification || defaultJustification,
    authorId: input.authorId.trim(),
    mappingDate: input.mappingDate.trim(),
    reviewStatus,
    ...(input.reviewedBy !== undefined ? { reviewedBy: input.reviewedBy.trim() } : {}),
    ...(input.reviewedAt !== undefined ? { reviewedAt: input.reviewedAt.trim() } : {}),
    ...(input.reviewedSourceUri !== undefined ? { reviewedSourceUri: input.reviewedSourceUri.trim() } : {}),
  };

  const problems = validateTermLink(link);
  if (problems.length > 0) {
    throw new Error(`Invalid term link: ${problems.join("; ")}`);
  }
  return link;
}
