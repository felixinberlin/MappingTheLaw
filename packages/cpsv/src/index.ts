// SPDX-License-Identifier: Apache-2.0
// CPSV-AP 3.1.0 RDF builder for checked public services.
// Pure library: no files, no network, no clock, no Node-only APIs.
// Reports missing mandatory fields (e.g. competentAuthority, description) and never fabricates them.
import { checkIri, checkLanguage, type RdfGraph, type RdfTriple } from "@mappingthelaw/rdf";

const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const RDFS = "http://www.w3.org/2000/01/rdf-schema#";
const CPSV = "http://purl.org/vocab/cpsv#";
const M8G = "http://data.europa.eu/m8g/";
const DCT = "http://purl.org/dc/terms/";
const SKOS = "http://www.w3.org/2004/02/skos/core#";
const ELI = "http://data.europa.eu/eli/ontology#";
const ATU_TYPE = "http://data.europa.eu/88u/dataset/atu-type";

export const CPSV_PREFIXES: Readonly<Record<string, string>> = {
  rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  rdfs: RDFS,
  cpsv: CPSV,
  m8g: M8G,
  dct: DCT,
  skos: SKOS,
  eli: ELI,
};

export interface CpsvSpatialInput {
  readonly id: string;
}

export interface CpsvAuthorityInput {
  readonly id: string;
  readonly name: string;
  readonly language?: string;
  readonly spatial?: CpsvSpatialInput;
}

export interface CpsvLegalResourceInput {
  readonly id: string;
  readonly label?: string;
  readonly language?: string;
}

export interface CpsvServiceInput {
  readonly id: string;
  readonly identifier: string;
  readonly name: string;
  readonly description?: string;
  readonly language?: string;
  readonly competentAuthority?: CpsvAuthorityInput;
  readonly legalResources?: readonly CpsvLegalResourceInput[];
  readonly requirementIds?: readonly string[];
  readonly releaseStatus?: number;
}

export interface FimServiceExample {
  readonly key: string;
  readonly name: string;
  readonly url?: string;
  readonly releaseStatus?: number;
  readonly norms?: readonly { readonly normKey: string; readonly inRange?: boolean }[];
}

export type CpsvFindingCode =
  | "invalid_iri"
  | "invalid_language"
  | "missing_identifier"
  | "missing_name"
  | "missing_description"
  | "missing_competent_authority"
  | "missing_authority_name"
  | "missing_authority_spatial"
  | "unreleased_service";

export interface CpsvFinding {
  readonly index: number;
  readonly serviceId: string;
  readonly field: string;
  readonly severity: "error" | "warning";
  readonly code: CpsvFindingCode;
  readonly message: string;
}

export interface CpsvExportResult {
  readonly graph: RdfGraph;
  readonly findings: readonly CpsvFinding[];
  readonly emittedServices: number;
  readonly skippedServices: number;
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

function isValidLang(value: string): boolean {
  try {
    checkLanguage(value);
    return true;
  } catch {
    return false;
  }
}

/** Validate a single CPSV-AP 3.1.0 service entry without fabricating missing mandatory values. */
export function checkCpsvService(service: CpsvServiceInput, index = 0): CpsvFinding[] {
  const findings: CpsvFinding[] = [];
  const serviceId = typeof service?.id === "string" && service.id ? service.id : `service-${index}`;
  const add = (
    field: string,
    severity: "error" | "warning",
    code: CpsvFindingCode,
    message: string,
  ) => findings.push({ index, serviceId, field, severity, code, message });

  if (!isSafeIri(service?.id)) {
    add("id", "error", "invalid_iri", "PublicService requires a valid http(s) or urn IRI.");
  }
  if (!nonEmpty(service?.identifier)) {
    add("identifier", "error", "missing_identifier", "PublicService requires a formal identifier.");
  }
  if (!nonEmpty(service?.name)) {
    add("name", "error", "missing_name", "PublicService requires an official name (dct:title).");
  }
  if (!nonEmpty(service?.description)) {
    add("description", "error", "missing_description", "PublicService requires a description (dct:description); missing values are never fabricated.");
  }
  const lang = service?.language ?? "de";
  if (!isValidLang(lang)) {
    add("language", "error", "invalid_language", "PublicService language tag is invalid.");
  }

  const auth = service?.competentAuthority;
  if (!auth) {
    add("competentAuthority", "error", "missing_competent_authority", "PublicService requires a competentAuthority (m8g:PublicOrganisation); missing authorities are never fabricated.");
  } else {
    if (!isSafeIri(auth.id)) {
      add("competentAuthority.id", "error", "invalid_iri", "PublicOrganisation requires a valid http(s) or urn IRI.");
    }
    if (!nonEmpty(auth.name)) {
      add("competentAuthority.name", "error", "missing_authority_name", "PublicOrganisation requires a preferred label (skos:prefLabel).");
    }
    if (!auth.spatial || !isSafeIri(auth.spatial.id)) {
      add("competentAuthority.spatial", "error", "missing_authority_spatial", "PublicOrganisation requires a spatial ATU reference (dct:spatial).");
    }
    if (auth.language !== undefined && !isValidLang(auth.language)) {
      add("competentAuthority.language", "error", "invalid_language", "PublicOrganisation language tag is invalid.");
    }
  }

  for (const [resIdx, resource] of (service?.legalResources ?? []).entries()) {
    if (!isSafeIri(resource?.id)) {
      add(`legalResources[${resIdx}].id`, "error", "invalid_iri", "LegalResource requires a valid http(s) or urn IRI.");
    }
    if (resource?.language !== undefined && !isValidLang(resource.language)) {
      add(`legalResources[${resIdx}].language`, "error", "invalid_language", "LegalResource language tag is invalid.");
    }
  }

  for (const [reqIdx, reqId] of (service?.requirementIds ?? []).entries()) {
    if (!isSafeIri(reqId)) {
      add(`requirementIds[${reqIdx}]`, "error", "invalid_iri", "Requirement reference requires a valid http(s) or urn IRI.");
    }
  }

  if (service?.releaseStatus !== undefined && service.releaseStatus !== 6) {
    add("releaseStatus", "warning", "unreleased_service", "FIM service publication status is not gold (code 6).");
  }

  return findings;
}

/**
 * Convert checked FIM service examples into CPSV-AP inputs.
 * Leaves description and competentAuthority undefined unless explicitly supplied so missing fields are reported.
 */
export function fimExampleToCpsvInput(
  example: FimServiceExample,
  extra: {
    readonly baseIri?: string;
    readonly description?: string;
    readonly competentAuthority?: CpsvAuthorityInput;
    readonly requirementIds?: readonly string[];
  } = {},
): CpsvServiceInput {
  const base = extra.baseIri ?? "https://mappingthelaw.org/id/";
  const serviceIri = `${base}service/${encodeURIComponent(example.key)}`;
  const legalResources: CpsvLegalResourceInput[] = [...(example.norms ?? [])]
    .sort((a, b) => compareText(a.normKey, b.normKey))
    .map((norm) => ({
      id: `${base}norm/${encodeURIComponent(norm.normKey)}`,
    }));

  return {
    id: serviceIri,
    identifier: example.key,
    name: example.name,
    ...(extra.description !== undefined ? { description: extra.description } : {}),
    language: "de",
    ...(extra.competentAuthority !== undefined ? { competentAuthority: extra.competentAuthority } : {}),
    legalResources,
    ...(extra.requirementIds !== undefined ? { requirementIds: extra.requirementIds } : {}),
    ...(example.releaseStatus !== undefined ? { releaseStatus: example.releaseStatus } : {}),
  };
}

/**
 * Export valid CPSV-AP 3.1.0 services to an RDF graph.
 * Any service with error findings is reported in `findings` and omitted from the emitted graph.
 */
export function cpsvServicesToGraph(services: readonly CpsvServiceInput[]): CpsvExportResult {
  const triples: RdfTriple[] = [];
  const findings: CpsvFinding[] = [];
  const seenTriples = new Set<string>();
  let emittedServices = 0;
  let skippedServices = 0;

  const push = (subject: string, predicate: string, object: RdfTriple["object"]) => {
    const key = `${subject}\0${predicate}\0${object.kind}\0${object.value}\0${object.kind === "literal" ? `${object.language ?? ""}\0${object.datatype ?? ""}` : ""}`;
    if (seenTriples.has(key)) return;
    seenTriples.add(key);
    triples.push({ subject: { kind: "iri", value: subject }, predicate, object });
  };

  const indexed = services
    .map((service, index) => ({ service, index }))
    .sort((a, b) => compareText(a.service?.id ?? "", b.service?.id ?? "") || a.index - b.index);

  for (const { service, index } of indexed) {
    const serviceFindings = checkCpsvService(service, index);
    findings.push(...serviceFindings);
    if (serviceFindings.some((f) => f.severity === "error")) {
      skippedServices += 1;
      continue;
    }

    emittedServices += 1;
    const lang = checkLanguage((service.language ?? "de").toLowerCase());
    const serviceIri = checkIri(service.id);
    const auth = service.competentAuthority!;
    const authIri = checkIri(auth.id);
    const authLang = checkLanguage((auth.language ?? "de").toLowerCase());
    const spatialIri = checkIri(auth.spatial!.id);

    push(serviceIri, RDF_TYPE, { kind: "iri", value: `${CPSV}PublicService` });
    push(serviceIri, `${DCT}identifier`, { kind: "literal", value: service.identifier.trim() });
    push(serviceIri, `${DCT}title`, { kind: "literal", value: service.name.trim(), language: lang });
    push(serviceIri, `${DCT}description`, { kind: "literal", value: service.description!.trim(), language: lang });
    push(serviceIri, `${M8G}hasCompetentAuthority`, { kind: "iri", value: authIri });

    push(authIri, RDF_TYPE, { kind: "iri", value: `${M8G}PublicOrganisation` });
    push(authIri, `${SKOS}prefLabel`, { kind: "literal", value: auth.name.trim(), language: authLang });
    push(authIri, `${DCT}spatial`, { kind: "iri", value: spatialIri });
    push(spatialIri, RDF_TYPE, { kind: "iri", value: ATU_TYPE });

    const resources = [...(service.legalResources ?? [])].sort((a, b) => compareText(a.id, b.id));
    for (const resource of resources) {
      const resIri = checkIri(resource.id);
      push(serviceIri, `${M8G}hasLegalResource`, { kind: "iri", value: resIri });
      push(resIri, RDF_TYPE, { kind: "iri", value: `${ELI}LegalResource` });
      if (nonEmpty(resource.label)) {
        const resLang = checkLanguage((resource.language ?? "de").toLowerCase());
        push(resIri, `${RDFS}label`, { kind: "literal", value: resource.label.trim(), language: resLang });
      }
    }

    const reqIds = [...(service.requirementIds ?? [])].sort(compareText);
    for (const reqId of reqIds) {
      push(serviceIri, `${M8G}holdsRequirement`, { kind: "iri", value: checkIri(reqId) });
    }
  }

  return {
    graph: { prefixes: CPSV_PREFIXES, triples },
    findings,
    emittedServices,
    skippedServices,
  };
}
