// SPDX-License-Identifier: Apache-2.0
// Pure extractors for NeuRIS Hydra / JSON-LD collection payloads (`/v1/legislation` and `/v1/rechtsprechung`).

import { assertAllowedNeurisOrigin, NEURIS_TESTPHASE_ORIGIN, resolveAllowedNeurisUrl } from "./allowlist.js";

export interface NeurisEncodingLink {
  readonly encodingFormat: string;
  readonly contentUrl: string;
  readonly absoluteUrl: string;
}

export interface NeurisLegislationHit {
  readonly id: string;
  readonly workEli: string | null;
  readonly expressionEli: string;
  readonly name: string;
  readonly abbreviation: string | null;
  readonly legalForce: string | null;
  readonly temporalCoverage: string | null;
  readonly xmlUrl: string | null;
  readonly htmlUrl: string | null;
  readonly zipUrl: string | null;
  readonly encodings: readonly NeurisEncodingLink[];
  readonly matchedArticleIds: readonly string[];
}

export interface NeurisDecisionHit {
  readonly id: string;
  readonly dokumentNummer: string;
  readonly ecli: string | null;
  readonly headline: string;
  readonly decisionDate: string | null;
  readonly courtType: string | null;
  readonly judicialBody: string | null;
  readonly fileNumbers: readonly string[];
  readonly htmlUrl: string | null;
  readonly xmlUrl: string | null;
}

function extractEncodings(item: Record<string, unknown>, origin: string): NeurisEncodingLink[] {
  const rawEncodings = Array.isArray(item.encoding) ? item.encoding : [];
  const encodings: NeurisEncodingLink[] = [];
  for (const entry of rawEncodings) {
    if (!entry || typeof entry !== "object") continue;
    const format = (entry as Record<string, unknown>).encodingFormat;
    const contentUrl = (entry as Record<string, unknown>).contentUrl;
    if (typeof format !== "string" || typeof contentUrl !== "string") continue;
    const absoluteUrl = resolveAllowedNeurisUrl(contentUrl, origin);
    if (!absoluteUrl) continue;
    encodings.push({ encodingFormat: format, contentUrl, absoluteUrl });
  }
  return encodings;
}

/** Extracts structured legislation search hits from a NeuRIS Hydra Collection payload. */
export function extractNeurisLegislationHits(
  payload: unknown,
  origin: string = NEURIS_TESTPHASE_ORIGIN,
): NeurisLegislationHit[] {
  assertAllowedNeurisOrigin(origin);
  if (!payload || typeof payload !== "object") return [];
  const members = (payload as { member?: unknown }).member;
  if (!Array.isArray(members)) return [];

  const hits: NeurisLegislationHit[] = [];
  for (const entry of members) {
    if (!entry || typeof entry !== "object") continue;
    const item = (entry as { item?: Record<string, unknown> }).item;
    if (!item || typeof item !== "object") continue;

    const expressionEli = typeof item.legislationIdentifier === "string" ? item.legislationIdentifier : "";
    const id = typeof item["@id"] === "string" ? item["@id"] : "";
    if (!expressionEli || !id) continue;

    const exampleOfWork = item.exampleOfWork as Record<string, unknown> | undefined;
    const workEli =
      exampleOfWork && typeof exampleOfWork.legislationIdentifier === "string"
        ? exampleOfWork.legislationIdentifier
        : null;

    const encodings = extractEncodings(item, origin);
    const rawMatches = Array.isArray((entry as { textMatches?: unknown }).textMatches)
      ? (entry as { textMatches: unknown[] }).textMatches
      : [];
    const matchedArticleIds = [
      ...new Set(
        rawMatches
          .map((m) => (m && typeof m === "object" ? (m as Record<string, unknown>).location : null))
          .filter((loc): loc is string => typeof loc === "string" && loc.length > 0),
      ),
    ];

    hits.push({
      id,
      workEli,
      expressionEli,
      name: typeof item.name === "string" ? item.name : "",
      abbreviation: typeof item.abbreviation === "string" ? item.abbreviation : null,
      legalForce: typeof item.legislationLegalForce === "string" ? item.legislationLegalForce : null,
      temporalCoverage: typeof item.temporalCoverage === "string" ? item.temporalCoverage : null,
      xmlUrl: encodings.find((e) => e.encodingFormat === "application/xml")?.absoluteUrl ?? null,
      htmlUrl: encodings.find((e) => e.encodingFormat === "text/html")?.absoluteUrl ?? null,
      zipUrl: encodings.find((e) => e.encodingFormat === "application/zip")?.absoluteUrl ?? null,
      encodings,
      matchedArticleIds,
    });
  }
  return hits;
}

/** Extracts structured court decision hits from a NeuRIS `/v1/rechtsprechung` Hydra Collection payload. */
export function extractNeurisDecisionHits(
  payload: unknown,
  origin: string = NEURIS_TESTPHASE_ORIGIN,
): NeurisDecisionHit[] {
  assertAllowedNeurisOrigin(origin);
  if (!payload || typeof payload !== "object") return [];
  const members = (payload as { member?: unknown }).member;
  if (!Array.isArray(members)) return [];

  const hits: NeurisDecisionHit[] = [];
  for (const entry of members) {
    if (!entry || typeof entry !== "object") continue;
    const item = (entry as { item?: Record<string, unknown> }).item;
    if (!item || typeof item !== "object") continue;

    const dokumentNummer =
      typeof item.documentNumber === "string"
        ? item.documentNumber
        : typeof item.dokumentNummer === "string"
          ? item.dokumentNummer
          : "";
    const id = typeof item["@id"] === "string" ? item["@id"] : "";
    if (!dokumentNummer || !id) continue;

    const encodings = extractEncodings(item, origin);
    const fileNumbers = Array.isArray(item.fileNumbers)
      ? item.fileNumbers.filter((x): x is string => typeof x === "string")
      : [];

    hits.push({
      id,
      dokumentNummer,
      ecli: typeof item.ecli === "string" ? item.ecli : null,
      headline: typeof item.headline === "string" ? item.headline : "",
      decisionDate: typeof item.decisionDate === "string" ? item.decisionDate : null,
      courtType: typeof item.courtType === "string" ? item.courtType : null,
      judicialBody: typeof item.judicialBody === "string" ? item.judicialBody : null,
      fileNumbers,
      htmlUrl: encodings.find((e) => e.encodingFormat === "text/html")?.absoluteUrl ?? null,
      xmlUrl: encodings.find((e) => e.encodingFormat === "application/xml")?.absoluteUrl ?? null,
    });
  }
  return hits;
}
