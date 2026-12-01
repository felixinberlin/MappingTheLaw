// SPDX-License-Identifier: Apache-2.0
// CCCEV 2.1.0 RDF builder for explicitly human-reviewed requirements and evidence types.
// Pure library: no files, no network, no clock, no Node-only APIs.
// Never derives CCCEV requirements automatically from unreviewed graph `requires` relations.
import { checkIri, type RdfGraph, type RdfTriple } from "@mappingthelaw/rdf";

const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const RDFS = "http://www.w3.org/2000/01/rdf-schema#";
const M8G = "http://data.europa.eu/m8g/";
const DCT = "http://purl.org/dc/terms/";
const SKOS = "http://www.w3.org/2004/02/skos/core#";
const XSD = "http://www.w3.org/2001/XMLSchema#";

export const CCCEV_PREFIXES: Readonly<Record<string, string>> = {
  rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  rdfs: RDFS,
  m8g: M8G,
  dct: DCT,
  skos: SKOS,
  xsd: XSD,
};

export interface CccevReviewRecord {
  readonly status: "proposed" | "reviewed";
  readonly reviewedBy?: string;
  readonly reviewedAt?: string;
  readonly mappingId?: string;
}

export interface CccevReferenceFrameworkInput {
  readonly id: string;
  readonly label?: string;
}

export interface CccevEvidenceTypeInput {
  readonly id: string;
  readonly classificationId?: string;
}

export interface CccevEvidenceTypeListInput {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly evidenceTypes: readonly CccevEvidenceTypeInput[];
}

export interface CccevRequirementInput {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly review: CccevReviewRecord;
  readonly referenceFramework?: CccevReferenceFrameworkInput;
  readonly evidenceTypeLists: readonly CccevEvidenceTypeListInput[];
  readonly synthetic?: boolean;
}

export type CccevFindingCode =
  | "invalid_iri"
  | "unreviewed_requirement"
  | "missing_reviewer"
  | "invalid_review_date"
  | "missing_name"
  | "missing_description"
  | "missing_reference_framework"
  | "missing_evidence_type_list"
  | "missing_evidence_type";

export interface CccevFinding {
  readonly index: number;
  readonly requirementId: string;
  readonly field: string;
  readonly severity: "error" | "warning";
  readonly code: CccevFindingCode;
  readonly message: string;
}

export interface CccevExportResult {
  readonly graph: RdfGraph;
  readonly findings: readonly CccevFinding[];
  readonly emittedRequirements: number;
  readonly skippedRequirements: number;
}

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const nonEmpty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

function isSafeIri(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    checkIri(value);
    return /^https?:\/\/|^urn:/i.test(value);
  } catch {
    return false;
  }
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Validate a CCCEV 2.1.0 requirement record, enforcing explicit human review before export. */
export function checkCccevRequirement(requirement: CccevRequirementInput, index = 0): CccevFinding[] {
  const findings: CccevFinding[] = [];
  const requirementId = typeof requirement?.id === "string" && requirement.id ? requirement.id : `requirement-${index}`;
  const add = (
    field: string,
    severity: "error" | "warning",
    code: CccevFindingCode,
    message: string,
  ) => findings.push({ index, requirementId, field, severity, code, message });

  if (!isSafeIri(requirement?.id)) {
    add("id", "error", "invalid_iri", "Requirement requires a valid http(s) or urn IRI.");
  }
  if (!nonEmpty(requirement?.name)) {
    add("name", "error", "missing_name", "Requirement requires a name (skos:prefLabel).");
  }
  if (!nonEmpty(requirement?.description)) {
    add("description", "error", "missing_description", "Requirement requires a description (dct:description).");
  }

  if (!requirement?.review || requirement.review.status !== "reviewed") {
    add("review.status", "error", "unreviewed_requirement", "Requirement must have explicit human review status 'reviewed'; graph edges are never promoted automatically.");
  } else {
    if (!nonEmpty(requirement.review.reviewedBy)) {
      add("review.reviewedBy", "error", "missing_reviewer", "Reviewed requirement must name a reviewer.");
    }
    if (!isIsoDate(requirement.review.reviewedAt)) {
      add("review.reviewedAt", "error", "invalid_review_date", "Reviewed requirement must record a valid ISO date (YYYY-MM-DD).");
    }
  }

  if (!requirement?.referenceFramework) {
    add("referenceFramework", "error", "missing_reference_framework", "Requirement must reference a legal or normative ReferenceFramework.");
  } else if (!isSafeIri(requirement.referenceFramework.id)) {
    add("referenceFramework.id", "error", "invalid_iri", "ReferenceFramework requires a valid http(s) or urn IRI.");
  }

  const lists = requirement?.evidenceTypeLists ?? [];
  if (lists.length === 0) {
    add("evidenceTypeLists", "error", "missing_evidence_type_list", "Requirement must declare at least one EvidenceTypeList.");
  }
  for (const [listIdx, list] of lists.entries()) {
    if (!isSafeIri(list?.id)) {
      add(`evidenceTypeLists[${listIdx}].id`, "error", "invalid_iri", "EvidenceTypeList requires a valid http(s) or urn IRI.");
    }
    if (!nonEmpty(list?.name)) {
      add(`evidenceTypeLists[${listIdx}].name`, "error", "missing_name", "EvidenceTypeList requires a name.");
    }
    if (!nonEmpty(list?.description)) {
      add(`evidenceTypeLists[${listIdx}].description`, "error", "missing_description", "EvidenceTypeList requires a description.");
    }
    const types = list?.evidenceTypes ?? [];
    if (types.length === 0) {
      add(`evidenceTypeLists[${listIdx}].evidenceTypes`, "error", "missing_evidence_type", "EvidenceTypeList must specify at least one EvidenceType.");
    }
    for (const [typeIdx, evType] of types.entries()) {
      if (!isSafeIri(evType?.id)) {
        add(`evidenceTypeLists[${listIdx}].evidenceTypes[${typeIdx}].id`, "error", "invalid_iri", "EvidenceType requires a valid http(s) or urn IRI.");
      }
      if (evType?.classificationId !== undefined && !isSafeIri(evType.classificationId)) {
        add(`evidenceTypeLists[${listIdx}].evidenceTypes[${typeIdx}].classificationId`, "error", "invalid_iri", "EvidenceType classification requires a valid http(s) or urn IRI.");
      }
    }
  }

  return findings;
}

/**
 * Export human-reviewed CCCEV 2.1.0 requirements to an RDF graph.
 * Any unreviewed or incomplete requirement is reported in `findings` and omitted from the graph.
 */
export function cccevRequirementsToGraph(requirements: readonly CccevRequirementInput[]): CccevExportResult {
  const triples: RdfTriple[] = [];
  const findings: CccevFinding[] = [];
  const seenTriples = new Set<string>();
  let emittedRequirements = 0;
  let skippedRequirements = 0;

  const push = (subject: string, predicate: string, object: RdfTriple["object"]) => {
    const key = `${subject}\0${predicate}\0${object.kind}\0${object.value}\0${object.kind === "literal" ? `${object.language ?? ""}\0${object.datatype ?? ""}` : ""}`;
    if (seenTriples.has(key)) return;
    seenTriples.add(key);
    triples.push({ subject: { kind: "iri", value: subject }, predicate, object });
  };

  // CCCEV 2.1.0 SHACL shapes specify plain xsd:string (no language tag) on Requirement and EvidenceTypeList labels/descriptions.
  const xsdString = (value: string): RdfTriple["object"] => ({ kind: "literal", value: value.trim() });

  const indexed = requirements
    .map((req, index) => ({ req, index }))
    .sort((a, b) => compareText(a.req?.id ?? "", b.req?.id ?? "") || a.index - b.index);

  for (const { req, index } of indexed) {
    const reqFindings = checkCccevRequirement(req, index);
    findings.push(...reqFindings);
    if (reqFindings.some((f) => f.severity === "error")) {
      skippedRequirements += 1;
      continue;
    }

    emittedRequirements += 1;
    const reqIri = checkIri(req.id);
    const fwIri = checkIri(req.referenceFramework!.id);

    push(reqIri, RDF_TYPE, { kind: "iri", value: `${M8G}Requirement` });
    push(reqIri, `${SKOS}prefLabel`, xsdString(req.name));
    push(reqIri, `${DCT}description`, xsdString(req.description));
    push(reqIri, `${M8G}isDerivedFrom`, { kind: "iri", value: fwIri });

    push(fwIri, RDF_TYPE, { kind: "iri", value: `${M8G}ReferenceFramework` });
    if (nonEmpty(req.referenceFramework!.label)) {
      push(fwIri, `${RDFS}label`, xsdString(req.referenceFramework!.label));
    }

    const lists = [...req.evidenceTypeLists].sort((a, b) => compareText(a.id, b.id));
    for (const list of lists) {
      const listIri = checkIri(list.id);
      push(reqIri, `${M8G}hasEvidenceTypeList`, { kind: "iri", value: listIri });
      push(listIri, RDF_TYPE, { kind: "iri", value: `${M8G}EvidenceTypeList` });
      push(listIri, `${SKOS}prefLabel`, xsdString(list.name));
      push(listIri, `${DCT}description`, xsdString(list.description));

      const evTypes = [...list.evidenceTypes].sort((a, b) => compareText(a.id, b.id));
      for (const evType of evTypes) {
        const typeIri = checkIri(evType.id);
        push(listIri, `${M8G}specifiesEvidenceType`, { kind: "iri", value: typeIri });
        push(typeIri, RDF_TYPE, { kind: "iri", value: `${M8G}EvidenceType` });
        push(typeIri, `${M8G}isSpecifiedIn`, { kind: "iri", value: listIri });
        if (evType.classificationId !== undefined) {
          const classIri = checkIri(evType.classificationId);
          push(typeIri, `${M8G}evidenceTypeClassification`, { kind: "iri", value: classIri });
          push(classIri, RDF_TYPE, { kind: "iri", value: `${SKOS}Concept` });
        }
      }
    }
  }

  return {
    graph: { prefixes: CCCEV_PREFIXES, triples },
    findings,
    emittedRequirements,
    skippedRequirements,
  };
}
