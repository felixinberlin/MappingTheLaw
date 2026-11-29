// SPDX-License-Identifier: Apache-2.0
// Deterministic SSSOM 1.0 TSV exporter and parser for @mappingthelaw/term-links.
// Specification reference: https://mapping-commons.github.io/sssom/1.0/spec-model/
// Error messages never repeat input values.

import { isIsoDate } from "@mappingthelaw/core";
import {
  hasControlCharacters,
  isHttpsUri,
  PREDICATE_TO_SKOS,
  SKOS_TO_PREDICATE,
  validateTermLink,
  type SssomPredicate,
  type TermLink,
  type TermReviewStatus,
} from "./termLinks.js";

export const SSSOM_VERSION = "1.0";

export const SSSOM_COLUMNS = [
  "subject_id",
  "subject_label",
  "predicate_id",
  "object_id",
  "object_label",
  "mapping_justification",
  "author_id",
  "mapping_date",
  "object_source",
  "object_source_version",
  "reviewer_id",
  "other",
  "comment",
] as const;

export const DEFAULT_CURIE_MAP: Readonly<Record<string, string>> = Object.freeze({
  mtl: "https://mappingthelaw.org/id/",
  semapv: "https://w3id.org/semapv/vocab/",
  skos: "http://www.w3.org/2004/02/skos/core#",
});

export interface SssomMappingSet {
  readonly mappingSetId: string;
  readonly mappingSetVersion: string;
  readonly mappingSetTitle: string;
  readonly license: string;
  readonly subjectSource: string;
  readonly subjectSourceVersion: string;
  readonly mappingDate: string;
  readonly curieMap?: Readonly<Record<string, string>>;
  readonly links: readonly TermLink[];
}

const CURIE_PREFIX = /^[A-Za-z_][A-Za-z0-9._-]*$/;

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isHttpOrHttpsUrl(value: string): boolean {
  if (!value || /\s/.test(value) || hasControlCharacters(value)) return false;
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

function validateCurieMap(curieMap: Readonly<Record<string, string>>): string[] {
  const problems: string[] = [];
  for (const [prefix, uri] of Object.entries(curieMap)) {
    if (!CURIE_PREFIX.test(prefix)) problems.push("curieMap prefix is invalid");
    if (!isHttpOrHttpsUrl(uri)) problems.push("curieMap URI must be http or https");
  }
  return problems;
}

function validateMappingSetMetadata(set: SssomMappingSet): string[] {
  const problems: string[] = [];
  if (!isHttpsUri(set.mappingSetId)) problems.push("mappingSetId must be an https URI");
  if (!set.mappingSetVersion?.trim() || hasControlCharacters(set.mappingSetVersion)) {
    problems.push("mappingSetVersion is required without tabs or line breaks");
  }
  if (!set.mappingSetTitle?.trim() || hasControlCharacters(set.mappingSetTitle)) {
    problems.push("mappingSetTitle is required without tabs or line breaks");
  }
  if (!isHttpsUri(set.license)) problems.push("license must be an https URI");
  if (!set.subjectSource?.trim() || hasControlCharacters(set.subjectSource)) {
    problems.push("subjectSource is required without tabs or line breaks");
  }
  if (!set.subjectSourceVersion?.trim() || hasControlCharacters(set.subjectSourceVersion)) {
    problems.push("subjectSourceVersion is required without tabs or line breaks");
  }
  if (!isIsoDate(set.mappingDate)) problems.push("mappingDate must be a valid ISO date");
  if (set.curieMap) problems.push(...validateCurieMap(set.curieMap));
  return problems;
}

function formatYamlScalar(value: string): string {
  return JSON.stringify(value);
}

function parseYamlScalar(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    const parsed: unknown = JSON.parse(trimmed);
    if (typeof parsed !== "string") throw new Error("Expected YAML string scalar");
    return parsed;
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

function encodeOtherColumn(link: TermLink): string {
  const entries = [`mtl_review_status=${link.reviewStatus}`];
  if (link.reviewedAt !== undefined) entries.push(`mtl_reviewed_at=${link.reviewedAt}`);
  if (link.reviewedSourceUri !== undefined) entries.push(`mtl_reviewed_source=${link.reviewedSourceUri}`);
  return entries.join("|");
}

function decodeOtherColumn(raw: string): {
  reviewStatus: TermReviewStatus;
  reviewedAt?: string;
  reviewedSourceUri?: string;
} {
  if (!raw.trim()) throw new Error("SSSOM other column must carry mtl_review_status");
  const values = new Map<string, string>();
  for (const part of raw.split("|")) {
    const eq = part.indexOf("=");
    if (eq <= 0) throw new Error("Malformed entry in SSSOM other column");
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (values.has(key)) throw new Error("Duplicate key in SSSOM other column");
    values.set(key, val);
  }
  const status = values.get("mtl_review_status");
  if (status !== "proposed" && status !== "reviewed" && status !== "rejected") {
    throw new Error("Invalid mtl_review_status in SSSOM other column");
  }
  const reviewedAt = values.get("mtl_reviewed_at");
  const reviewedSourceUri = values.get("mtl_reviewed_source");
  return {
    reviewStatus: status,
    ...(reviewedAt !== undefined ? { reviewedAt } : {}),
    ...(reviewedSourceUri !== undefined ? { reviewedSourceUri } : {}),
  };
}

function compareLinks(a: TermLink, b: TermLink): number {
  return (
    compareText(a.subjectId, b.subjectId) ||
    compareText(a.predicate, b.predicate) ||
    compareText(a.objectId, b.objectId) ||
    compareText(a.objectSourceVersion, b.objectSourceVersion)
  );
}

/** Export a validated mapping set as deterministic SSSOM 1.0 TSV with a #-prefixed YAML block. */
export function exportSssomTsv(set: SssomMappingSet): string {
  const problems = [...validateMappingSetMetadata(set)];
  for (const [index, link] of set.links.entries()) {
    for (const problem of validateTermLink(link)) {
      problems.push(`links[${index}]: ${problem}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`Invalid SSSOM mapping set: ${problems.join("; ")}`);
  }

  const mergedCuries: Record<string, string> = {
    ...DEFAULT_CURIE_MAP,
    ...(set.curieMap ?? {}),
  };
  const headerLines = [
    `#sssom_version: ${formatYamlScalar(SSSOM_VERSION)}`,
    "#curie_map:",
    ...Object.keys(mergedCuries)
      .sort(compareText)
      .map((prefix) => `#  ${prefix}: ${formatYamlScalar(mergedCuries[prefix]!)}`),
    `#mapping_set_id: ${formatYamlScalar(set.mappingSetId)}`,
    `#mapping_set_version: ${formatYamlScalar(set.mappingSetVersion.trim())}`,
    `#mapping_set_title: ${formatYamlScalar(set.mappingSetTitle.trim())}`,
    `#license: ${formatYamlScalar(set.license)}`,
    `#subject_source: ${formatYamlScalar(set.subjectSource.trim())}`,
    `#subject_source_version: ${formatYamlScalar(set.subjectSourceVersion.trim())}`,
    `#mapping_date: ${formatYamlScalar(set.mappingDate)}`,
  ];

  const rows = [...set.links]
    .sort(compareLinks)
    .map((link) => [
      link.subjectId,
      link.subjectLabel,
      PREDICATE_TO_SKOS[link.predicate],
      link.objectId,
      link.objectLabel,
      link.mappingJustification,
      link.authorId,
      link.mappingDate,
      link.objectVocabulary,
      link.objectSourceVersion,
      link.reviewedBy ?? "",
      encodeOtherColumn(link),
      link.reason,
    ].join("\t"));

  return [...headerLines, SSSOM_COLUMNS.join("\t"), ...rows].join("\n") + "\n";
}

function parseMetadataBlock(commentLines: readonly string[]): {
  metadata: Map<string, string>;
  curieMap: Record<string, string>;
} {
  const metadata = new Map<string, string>();
  const curieMap: Record<string, string> = {};
  let inCurieMap = false;

  for (const rawLine of commentLines) {
    const content = rawLine.slice(1);
    if (content.trim() === "") continue;
    if (/^\s+/.test(content)) {
      if (!inCurieMap) throw new Error("Unexpected indented line in SSSOM header");
      const sep = content.indexOf(":");
      if (sep <= 0) throw new Error("Malformed curie_map entry in SSSOM header");
      const prefix = content.slice(0, sep).trim();
      const uri = parseYamlScalar(content.slice(sep + 1));
      curieMap[prefix] = uri;
      continue;
    }
    inCurieMap = false;
    const sep = content.indexOf(":");
    if (sep <= 0) throw new Error("Malformed metadata line in SSSOM header");
    const key = content.slice(0, sep).trim();
    const rest = content.slice(sep + 1).trim();
    if (key === "curie_map" && rest === "") {
      inCurieMap = true;
      continue;
    }
    if (metadata.has(key)) throw new Error("Duplicate metadata key in SSSOM header");
    metadata.set(key, parseYamlScalar(rest));
  }

  return { metadata, curieMap };
}

function isSssomPredicate(value: string): value is SssomPredicate {
  return Object.hasOwn(SKOS_TO_PREDICATE, value);
}

/** Parse and strictly validate an SSSOM 1.0 TSV document produced by exportSssomTsv or external tools. */
export function parseSssomTsv(tsv: string): SssomMappingSet {
  if (typeof tsv !== "string" || tsv.trim() === "") throw new Error("SSSOM TSV must not be empty");
  if (tsv.includes("\r")) throw new Error("SSSOM TSV must use LF line endings");

  const lines = tsv.split("\n");
  if (lines.at(-1) === "") lines.pop();

  const headerLines: string[] = [];
  let tableStart = 0;
  while (tableStart < lines.length && lines[tableStart]!.startsWith("#")) {
    headerLines.push(lines[tableStart]!);
    tableStart += 1;
  }
  if (headerLines.length === 0) throw new Error("SSSOM header block is missing");
  if (tableStart >= lines.length) throw new Error("SSSOM TSV column header is missing");

  const { metadata, curieMap } = parseMetadataBlock(headerLines);
  if (metadata.get("sssom_version") !== SSSOM_VERSION) {
    throw new Error("Unsupported or missing sssom_version");
  }

  const columns = lines[tableStart]!.split("\t");
  const columnIndex = new Map<string, number>();
  for (const [index, col] of columns.entries()) {
    if (columnIndex.has(col)) throw new Error("Duplicate TSV column in SSSOM header");
    columnIndex.set(col, index);
  }
  for (const required of SSSOM_COLUMNS) {
    if (!columnIndex.has(required)) throw new Error(`Missing required SSSOM column: ${required}`);
  }

  const links: TermLink[] = [];
  for (const rowLine of lines.slice(tableStart + 1)) {
    if (rowLine === "") continue;
    const cells = rowLine.split("\t");
    if (cells.length !== columns.length) {
      throw new Error("SSSOM TSV row column count does not match header");
    }
    const cell = (name: (typeof SSSOM_COLUMNS)[number]) => cells[columnIndex.get(name)!] ?? "";

    const rawPredicate = cell("predicate_id");
    if (!isSssomPredicate(rawPredicate)) {
      throw new Error("Unsupported predicate_id in SSSOM row");
    }

    const other = decodeOtherColumn(cell("other"));
    const rawReviewer = cell("reviewer_id");
    const link: TermLink = {
      subjectId: cell("subject_id"),
      subjectLabel: cell("subject_label"),
      predicate: SKOS_TO_PREDICATE[rawPredicate],
      objectVocabulary: cell("object_source"),
      objectId: cell("object_id"),
      objectLabel: cell("object_label"),
      objectSourceVersion: cell("object_source_version"),
      reason: cell("comment"),
      mappingJustification: cell("mapping_justification"),
      authorId: cell("author_id"),
      mappingDate: cell("mapping_date"),
      reviewStatus: other.reviewStatus,
      ...(rawReviewer !== "" ? { reviewedBy: rawReviewer } : {}),
      ...(other.reviewedAt !== undefined ? { reviewedAt: other.reviewedAt } : {}),
      ...(other.reviewedSourceUri !== undefined ? { reviewedSourceUri: other.reviewedSourceUri } : {}),
    };

    const problems = validateTermLink(link);
    if (problems.length > 0) {
      throw new Error(`Invalid SSSOM row: ${problems.join("; ")}`);
    }
    links.push(link);
  }

  const result: SssomMappingSet = {
    mappingSetId: metadata.get("mapping_set_id") ?? "",
    mappingSetVersion: metadata.get("mapping_set_version") ?? "",
    mappingSetTitle: metadata.get("mapping_set_title") ?? "",
    license: metadata.get("license") ?? "",
    subjectSource: metadata.get("subject_source") ?? "",
    subjectSourceVersion: metadata.get("subject_source_version") ?? "",
    mappingDate: metadata.get("mapping_date") ?? "",
    curieMap,
    links,
  };

  const setProblems = validateMappingSetMetadata(result);
  if (setProblems.length > 0) {
    throw new Error(`Invalid SSSOM metadata: ${setProblems.join("; ")}`);
  }
  return result;
}
