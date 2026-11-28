// SPDX-License-Identifier: Apache-2.0
// Pure, local-first semantic concept types and knowledge model (Slice IMM-01).
// Strict boundary: Zero DOM, zero network, zero storage, zero implicit clock dependencies.

export type DocumentTypeId = string;

/** 9 primary categories classified in the semantic inventory. */
export const SEMANTIC_CATEGORIES = [
  'ADMINISTRATIVE_ACTION',
  'BENEFIT',
  'DEADLINE',
  'DOCUMENT_TYPE',
  'EVIDENCE',
  'FACT',
  'LEGAL_CONCEPT',
  'LEGAL_CONSEQUENCE',
  'PROCEDURE',
] as const;
export type SemanticCategory = (typeof SEMANTIC_CATEGORIES)[number];

/** 9 normalized administrative and social-court procedure stages. */
export const NORMALIZED_PROCEDURE_STAGES = [
  'REQUEST',
  'HEARING',
  'DECISION',
  'WARNING',
  'APPEAL',
  'ENFORCEMENT',
  'EXAMINATION',
  'POST_DECISION_MONITORING',
  'UNKNOWN',
] as const;
export type NormalizedProcedureStage = (typeof NORMALIZED_PROCEDURE_STAGES)[number];

/** Status as generated during provisional NotebookLM research extraction. */
export type NotebookReviewStatus = 'APPROVED' | 'NEEDS_REVIEW' | 'VERIFIED';

/**
 * Normalized legal review status.
 * Under IMM-01 rules, no provisional notebook export is automatically authoritative:
 * all imported concepts carry strictly 'NEEDS_REVIEW'.
 */
export type NormalizedLegalReviewStatus = 'NEEDS_REVIEW';

/** Temporal validity scope of a semantic concept or legal provision. */
export interface SemanticTemporalValidity {
  /** Normalized ISO YYYY-MM-DD or null if indefinite/unknown. */
  readonly effectiveFrom: string | null;
  /** Normalized ISO YYYY-MM-DD or null if indefinite/unknown. */
  readonly effectiveUntil: string | null;
  /** Raw unparsed value from source record. */
  readonly rawEffectiveFrom: string;
  /** Raw unparsed value from source record. */
  readonly rawEffectiveUntil: string;
}

/**
 * Crosswalk bridge connecting a provisional research concept to Jobcenter-Hilfe's
 * actual runtime production model (DOCUMENT_TYPE_IDS, normen.json, KANONISCHE_FAKTEN).
 */
export interface SemanticCrosswalk {
  /** Matching document type in content/dokumenttypen.json, if established. */
  readonly documentTypeId: DocumentTypeId | null;
  /** Matching canonical fact in core/src/casegraph/factDictionary/, if established. */
  readonly canonicalFactId: string | null;
  /** Keys in content/normen.json corresponding to the cited statute paragraphs. */
  readonly normKeys: readonly string[];
}

/** Structured semantic concept entity. */
export interface SemanticConcept {
  /** Unique identifier in the catalog (disambiguated with row number for duplicates). */
  readonly id: string;
  /** Stable historical import ordinal (new entries receive fresh unique ordinals). */
  readonly sourceRow: number;
  /** Research-era raw concept ID; duplicate raw IDs can be ambiguous. */
  readonly rawConceptId: string;
  /** Primary German title or label. */
  readonly labelDe: string;
  /** Comprehensive explanatory definition in German. */
  readonly definitionDe: string;
  /** Primary semantic category. */
  readonly category: SemanticCategory;
  /** Unnormalized category string from source. */
  readonly rawCategory: string;
  /** Normalized administrative procedure stage. */
  readonly procedureStage: NormalizedProcedureStage;
  /** Original unnormalized procedure stage string from source. */
  readonly rawProcedureStage: string;
  /** Key phrases and textual markers indicating presence of the concept in letters. */
  readonly recognitionPhrasesDe: readonly string[];
  /** Exclusion markers or negative indicators preventing false positives. */
  readonly negativeIndicatorsDe: readonly string[];
  /** Related or co-occurring concept IDs in the inventory. */
  readonly relatedConcepts: readonly string[];
  /** Parsed primary statute and legal references. */
  readonly legalReferences: readonly string[];
  /** Raw legal references text from source record. */
  readonly rawLegalReferences: string;
  /** Temporal validity boundaries. */
  readonly temporalValidity: SemanticTemporalValidity;
  /** Source unit identifiers from research dossier. */
  readonly sourceIds: readonly string[];
  /** Source citation reference indices. */
  readonly sourceCitations: readonly string[];
  /** Provisional review status from research notebook. */
  readonly notebookReviewStatus: NotebookReviewStatus;
  /** Normalized legal review status (strictly 'NEEDS_REVIEW' per IMM-01). */
  readonly legalReviewStatus: NormalizedLegalReviewStatus;
  /** Bridge linkages to our actual model. */
  readonly crosswalk: SemanticCrosswalk;
}

/** Dataset envelope for the semantic concept inventory. */
export interface SemanticInventoryDataset {
  readonly version: string;
  readonly rechtsstand: string;
  readonly geprueftAm: string;
  readonly sourceFile: string;
  readonly sourceCommit: string;
  readonly sourceDigest: string;
  readonly totalSourceRows: number;
  readonly distinctRawIds: number;
  readonly concepts: readonly SemanticConcept[];
}
