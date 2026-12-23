// SPDX-License-Identifier: Apache-2.0
// A graph package: a self-contained, readable slice of the graph (concepts,
// norms, relations, governed_by links) with counted model answers and the
// curation flag, as the demo and any application load it. Read as untrusted
// input; editions (snapshots) select which relations of a package hold.
// Pure: no files, no network, no clock.

import { readSnapshot, type GraphSnapshot } from "../knowledge/graphSnapshot.js";

export const GRAPH_PACKAGE_FORMAT = "mappingthelaw-sample-v0";

export interface Applicability {
  mode: string;
  from?: string;
  until?: string;
}

export interface ModelAssessment {
  asked: number;
  answered: number;
  /** Answered "ja" to this relation. */
  agree: number;
  /** Named this relation's type in a neighbouring question ("anders: <same type>"): support, carried over. */
  carried: number;
  reject: number;
  counterProposal: number;
  /** Weighted value of the model answers (not a probability, not a review); absent in older packages. */
  score?: number | null;
  /** Band of the value, named as in schemas/model-assessment.schema.json. Never an expert status. */
  band?: "model_high" | "model_supported" | "model_uncertain" | "model_rejected" | "model_none" | null;
  /** A later review round that kept the relation although not every counted reviewer supported it. The counts above stay as they were. */
  later?: { round: string; asked: number; agree: number };
}

/** A citation for a relation and how far it can be trusted. */
export interface PackageEvidence {
  /**
   * authored: checked against the statute text by the project or experts;
   * model_cited: a statute an agent named for this relation (not checked);
   * concept_norm: a norm one of the two concepts is governed by (fallback, no citation for the relation).
   */
  kind: "authored" | "model_cited" | "concept_norm";
  fundstelle: string;
  url: string | null;
  quellenstand: string | null;
  /** The project's note on the citation, e.g. the quoted wording that was found at this provision. */
  note?: string;
}

export interface PackageRelation {
  id: string;
  s: string;
  p: string;
  o: string;
  applicability: Applicability;
  modelAssessment: ModelAssessment;
  /** "maintainer" when the project curated the relation; never an expert review. */
  curation: "maintainer" | null;
  /** "offen" until experts vote; a package never claims another status by itself. */
  expertStatus: "offen";
  /** Citations, strongest first; absent in older packages. */
  evidence?: PackageEvidence[];
  /** "geprueft" only with at least one authored citation; otherwise "ausstehend". */
  evidenceStatus?: "geprueft" | "ausstehend";
}

/** A governed_by link from a concept to a norm of the package. */
export interface PackageNormLink {
  id: string;
  concept: string;
  /** Id of the norm in this package, e.g. "SGB I § 66". */
  paragraph: string;
  /** The exact norm in the source, finer than the paragraph, e.g. "sgb2_41a3" (§ 41a Abs. 3). */
  normKey?: string;
  /** Citation of that exact norm, e.g. "§ 41a Abs. 3 SGB II". */
  normCitation?: string;
  applicability: Applicability;
  modelAssessment: ModelAssessment;
  curation: "maintainer" | null;
  expertStatus: "offen";
  evidence?: PackageEvidence[];
  evidenceStatus?: PackageRelation["evidenceStatus"];
}

export interface PackageConcept {
  id: string;
  label: string;
  definition: string | null;
  /** Ids of the norms the concept belongs to. */
  paragraphs: string[];
}

export interface PackageNorm {
  /** Unique id within the package, e.g. "SGB I § 66". */
  paragraph: string;
  /** Short display label, e.g. "§ 66 SGB I". */
  label?: string;
  citation: string;
  title: string | null;
  /** Official text on gesetze-im-internet.de, or null when unknown. */
  url: string | null;
  /** Day the norm text was compared with the official source; null if unknown. */
  checkedAt: string | null;
  /** Wording of the norm from the official source, when the package carries it. */
  quote?: string;
}

export interface GraphPackage {
  format: typeof GRAPH_PACKAGE_FORMAT;
  package: string;
  scope: string;
  knownAt: string;
  source: { repository: string; commit: string };
  note: string;
  concepts: PackageConcept[];
  norms: PackageNorm[];
  relations: PackageRelation[];
  normLinks: PackageNormLink[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const OFFICIAL = /^https:\/\/www\.gesetze-im-internet\.de\/[a-z0-9_]+\/__[0-9a-z_]+\.html$/;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function checkCounts(m: ModelAssessment | undefined, where: string, problems: string[]) {
  const counts = [m?.asked, m?.answered, m?.agree, m?.carried, m?.reject, m?.counterProposal];
  if (!m || !counts.every((n) => Number.isInteger(n) && (n as number) >= 0)) {
    problems.push(`${where}: model counts missing or not whole numbers`);
    return;
  }
  if (m.later) {
    const { round, asked, agree } = m.later;
    if (typeof round !== "string" || !round || ![asked, agree].every((n) => Number.isInteger(n) && n >= 0) || agree > asked) {
      problems.push(`${where}: the later review round is not readable`);
    }
  }
  if (m.agree + m.carried + m.reject + m.counterProposal !== m.answered || m.answered > m.asked) {
    problems.push(`${where}: model counts do not add up`);
  }
  if (m.score !== undefined && m.score !== null && !(typeof m.score === "number" && m.score >= 0 && m.score <= 1)) {
    problems.push(`${where}: score outside 0..1`);
  }
  if (m.band !== undefined && m.band !== null && !["model_high", "model_supported", "model_uncertain", "model_rejected", "model_none"].includes(m.band)) {
    problems.push(`${where}: unknown band`);
  }
}

function checkDates(a: Applicability | undefined, where: string, problems: string[]) {
  if (!isRecord(a) || typeof a.mode !== "string") {
    problems.push(`${where}: applicability missing`);
    return;
  }
  for (const date of [a.from, a.until]) {
    if (date !== undefined && date !== null && !DATE.test(String(date))) problems.push(`${where}: validity date ${String(date)}`);
  }
}

const EVIDENCE_KINDS = new Set(["authored", "model_cited", "concept_norm"]);

function checkEvidence(rel: Pick<PackageRelation, "evidence" | "evidenceStatus">, where: string, problems: string[]) {
  if (rel.evidence !== undefined && !Array.isArray(rel.evidence)) {
    problems.push(`${where}: evidence is not a list`);
    return;
  }
  for (const item of rel.evidence ?? []) {
    if (!EVIDENCE_KINDS.has(item?.kind)) problems.push(`${where}: unknown evidence kind`);
    if (!item?.fundstelle?.trim()) problems.push(`${where}: evidence without citation`);
    if (item?.url !== null && !OFFICIAL.test(item?.url ?? "")) problems.push(`${where}: evidence link is not gesetze-im-internet.de`);
    if (item?.quellenstand !== null && !DATE.test(item?.quellenstand ?? "")) problems.push(`${where}: evidence date not a date`);
  }
  if (rel.evidenceStatus !== undefined && rel.evidenceStatus !== "geprueft" && rel.evidenceStatus !== "ausstehend") {
    problems.push(`${where}: unknown evidence status`);
  }
  if (rel.evidenceStatus === "geprueft" && !(rel.evidence ?? []).some((item) => item.kind === "authored")) {
    problems.push(`${where}: evidence status "geprueft" needs an authored citation`);
  }
}

/**
 * Reads a graph package as untrusted input and returns it typed. Throws with a
 * list of every problem found, so a broken file fails loudly instead of
 * rendering wrong facts. A package can never claim an expert status.
 */
export function readGraphPackage(input: unknown): GraphPackage {
  const problems: string[] = [];
  const pkg = (isRecord(input) ? input : {}) as Partial<GraphPackage>;

  if (pkg.format !== GRAPH_PACKAGE_FORMAT) problems.push("format: unexpected value");
  if (!DATE.test(pkg.knownAt ?? "")) problems.push("knownAt: not a date");
  for (const field of ["concepts", "norms", "relations", "normLinks"] as const) {
    if (!Array.isArray(pkg[field])) problems.push(`${field}: not a list`);
  }
  if (problems.length > 0) throw new Error(`Invalid sample:\n- ${problems.join("\n- ")}`);

  const conceptIds = new Set<string>();
  for (const concept of pkg.concepts!) {
    if (conceptIds.has(concept.id)) problems.push(`concept ${concept.id}: duplicate id`);
    conceptIds.add(concept.id);
    if (!concept.label?.trim()) problems.push(`concept ${concept.id}: label missing`);
  }

  const paragraphs = new Set<string>();
  for (const norm of pkg.norms!) {
    if (paragraphs.has(norm.paragraph)) problems.push(`norm ${norm.paragraph}: duplicate id`);
    paragraphs.add(norm.paragraph);
    if (norm.url !== null && !OFFICIAL.test(norm.url ?? "")) problems.push(`norm ${norm.paragraph}: not an official gesetze-im-internet.de link`);
    if (norm.checkedAt !== null && !DATE.test(norm.checkedAt ?? "")) problems.push(`norm ${norm.paragraph}: checkedAt not a date`);
  }

  const ids = new Set<string>();
  for (const rel of pkg.relations!) {
    if (ids.has(rel.id)) problems.push(`relation ${rel.id}: duplicate id`);
    ids.add(rel.id);
    if (!conceptIds.has(rel.s)) problems.push(`relation ${rel.id}: unknown subject ${rel.s}`);
    if (!conceptIds.has(rel.o)) problems.push(`relation ${rel.id}: unknown object ${rel.o}`);
    if (rel.expertStatus !== "offen") problems.push(`relation ${rel.id}: expert status must be "offen" (no expert votes exist)`);
    checkCounts(rel.modelAssessment, `relation ${rel.id}`, problems);
    checkDates(rel.applicability, `relation ${rel.id}`, problems);
    checkEvidence(rel, `relation ${rel.id}`, problems);
  }

  for (const link of pkg.normLinks!) {
    if (ids.has(link.id)) problems.push(`norm link ${link.id}: duplicate id`);
    ids.add(link.id);
    if (!conceptIds.has(link.concept)) problems.push(`norm link ${link.id}: unknown concept ${link.concept}`);
    if (!paragraphs.has(link.paragraph)) problems.push(`norm link ${link.id}: paragraph ${link.paragraph} not in the package`);
    if (link.normKey !== undefined && !/^[a-z0-9_]+$/.test(link.normKey)) problems.push(`norm link ${link.id}: invalid norm key`);
    if (link.expertStatus !== "offen") problems.push(`norm link ${link.id}: expert status must be "offen" (no expert votes exist)`);
    checkCounts(link.modelAssessment, `norm link ${link.id}`, problems);
    checkEvidence(link, `norm link ${link.id}`, problems);
  }

  if (problems.length > 0) throw new Error(`Invalid sample:\n- ${problems.join("\n- ")}`);
  return pkg as GraphPackage;
}

export interface EditionResult {
  package: GraphPackage;
  snapshot: GraphSnapshot;
  /** Relations and norm links of the package that the edition holds. */
  held: number;
  /** Statements the edition holds that this package does not contain: counted, never invented. */
  notInPackage: number;
}

/**
 * Applies an edition (a graph snapshot, as Jobcenter-Hilfe switches whole
 * graphs) to a package: only the relations and norm links it holds remain,
 * concepts and norms stay so the view keeps its frame. The snapshot is read
 * as untrusted input with readSnapshot.
 */
export function applyEdition(pkg: GraphPackage, snapshotFile: unknown): EditionResult {
  const snapshot = readSnapshot(snapshotFile);
  const held = new Set(snapshot.statements);
  const relations = pkg.relations.filter((r) => held.has(r.id));
  const normLinks = pkg.normLinks.filter((l) => held.has(l.id));
  const inPackage = new Set([...pkg.relations, ...pkg.normLinks].map((r) => r.id));
  return {
    package: { ...pkg, package: `${pkg.package} · Fassung ${snapshot.id}`, relations, normLinks },
    snapshot,
    held: relations.length + normLinks.length,
    notInPackage: snapshot.statements.filter((id) => !inPackage.has(id)).length,
  };
}

/** Reads either a graph package or, given a base package, an edition of it. */
export function readGraphFile(
  value: unknown,
  base?: GraphPackage,
): { kind: "package"; package: GraphPackage } | ({ kind: "edition" } & EditionResult) {
  if (isRecord(value) && value.format === "semantic-graph-snapshot-v1") {
    if (!base) throw new Error("An edition needs a loaded graph to apply to.");
    return { kind: "edition", ...applyEdition(base, value) };
  }
  return { kind: "package", package: readGraphPackage(value) };
}

/** The files of a release (data/releases/<version>/) a reader needs, already parsed. */
export interface ReleaseFiles {
  /** `rights: "not-cleared"` marks a local build. Viewers may show it. Exports must refuse it. */
  manifest: { release: string; knownAt: string; domain: string; rights?: string };
  concepts: { id: string; label: string; definition: string | null }[];
  norms: { key: string; fundstelle: string; title?: string; url: string | null; quellenstand: string | null; quote?: string }[];
  relations: {
    id: string;
    legacyId?: string;
    s: string;
    p: string;
    o: string;
    applicability: Applicability;
    evidence: { kind?: PackageEvidence["kind"]; fundstelle: string; url?: string | null; quellenstand: string | null; note?: string }[];
    evidenceStatus: "geprueft" | "ausstehend";
    curation?: { by: "maintainer" };
  }[];
  modelAssessments: (ModelAssessment & { relationId: string })[];
}

/** For every export: stops for a local build whose rights are not cleared. Does not prove that other rights are cleared. */
export function requireNotUncleared({ rights }: { rights?: string }): void {
  if (rights === "not-cleared") throw new Error("The rights to this local build are not cleared, so it cannot be exported.");
}

/**
 * Turns a release into a graph package, so any viewer of packages can show a
 * release. governed_by relations become norm links; a citation without a kind
 * counts as authored. The package reader then checks the result like any file.
 */
export function releaseToPackage(release: ReleaseFiles): GraphPackage {
  const assessments = new Map(release.modelAssessments.map(({ relationId, ...m }) => [relationId, m]));
  const zero: ModelAssessment = { asked: 0, answered: 0, agree: 0, carried: 0, reject: 0, counterProposal: 0 };
  const bare = (end: string) => end.slice(end.indexOf(":") + 1);
  const governed = new Map<string, string[]>();
  const relations: PackageRelation[] = [];
  const normLinks: PackageNormLink[] = [];
  for (const r of release.relations) {
    const common = {
      applicability: r.applicability,
      modelAssessment: assessments.get(r.id) ?? zero,
      curation: r.curation ? ("maintainer" as const) : null,
      expertStatus: "offen" as const,
      evidence: r.evidence.map((e) => ({
        kind: e.kind ?? "authored",
        fundstelle: e.fundstelle,
        url: e.url ?? null,
        quellenstand: e.quellenstand,
        ...(e.note ? { note: e.note } : {}),
      })),
      evidenceStatus: r.evidenceStatus,
    };
    if (r.p === "governed_by" && r.o.startsWith("norm:")) {
      const concept = bare(r.s);
      governed.set(concept, [...(governed.get(concept) ?? []), bare(r.o)]);
      normLinks.push({ id: r.id, concept, paragraph: bare(r.o), normKey: bare(r.o), ...common });
      continue;
    }
    relations.push({
      id: r.id,
      s: bare(r.s),
      p: r.p,
      o: bare(r.o),
      ...common,
    });
  }
  // The citation without its parenthetical title: "§ 41a Abs. 3 SGB II (Vorläufige Entscheidung)" → "§ 41a Abs. 3 SGB II".
  const shortLabel = (fundstelle: string) => fundstelle.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+/g, " ").trim();
  return readGraphPackage({
    format: GRAPH_PACKAGE_FORMAT,
    package: `Release ${release.manifest.release}`,
    scope: release.manifest.domain,
    knownAt: release.manifest.knownAt,
    source: { repository: "Mapping the Law release", commit: release.manifest.release },
    note: "Ergebnis der Modellrunden und der Sichtung durch das Projekt. Fachleute haben diese Verbindungen noch nicht geprüft.",
    concepts: release.concepts.map((c) => ({ id: c.id, label: c.label, definition: c.definition, paragraphs: governed.get(c.id) ?? [] })),
    norms: release.norms.map((n) => ({
      paragraph: n.key,
      label: shortLabel(n.fundstelle),
      citation: n.fundstelle,
      title: n.title ?? null,
      url: n.url,
      checkedAt: n.quellenstand,
      ...(n.quote ? { quote: n.quote } : {}),
    })),
    relations,
    normLinks,
  });
}
