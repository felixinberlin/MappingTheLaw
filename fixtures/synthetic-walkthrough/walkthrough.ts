// SPDX-License-Identifier: Apache-2.0
// Pure, headless end-to-end synthetic standards walkthrough connecting:
//   Extended Model -> VoteForm Drafts -> Tally & shouldAbstain ->
//   LegalDocML + ELI + NeuRIS -> JSON-LD, RDF/SKOS, CSV, Cypher, PROV-O,
//   schema.org, DCAT-AP.de, SSSOM, CPSV-AP, CCCEV, and the S14 LegalRuleML gate.
// Makes zero file, network, or clock calls.

import {
  sha256Hex,
  shouldAbstain,
  tallyRelation,
  type AbstentionDecision,
  type ExpertStatus,
  type Tally,
  type VoteRelation,
} from "@mappingthelaw/core";
import { cccevRequirementsToGraph, type CccevExportResult, type CccevRequirementInput } from "@mappingthelaw/cccev";
import { cpsvServicesToGraph, type CpsvExportResult, type CpsvServiceInput } from "@mappingthelaw/cpsv";
import { resolveNormsAcrossCorpus, type CorpusEliResolutionReport } from "@mappingthelaw/eli";
import {
  diffLegalDocMlVersions,
  parseLegalDocMl,
  type LegalDocMlDocument,
  type LegalDocMlVersionDiff,
} from "@mappingthelaw/legaldocml";
import {
  buildNeurisLegislationSearchUrl,
  buildNeurisRechtsprechungSearchUrl,
  extractNeurisDecisionHits,
  extractNeurisLegislationHits,
  linkNeurisDecisionsToNormKeys,
  NEURIS_TESTPHASE_ORIGIN,
  parseNeurisArticleHtml,
  type LinkedDecisionMatch,
  type NeurisDecisionHit,
  type NeurisLegislationHit,
  type NeurisParsedArticle,
} from "@mappingthelaw/neuris";
import { dcatCatalog, releaseToCsv, releaseToCypher, releaseToJsonLd, type ExportRelease } from "@mappingthelaw/open-data";
import { renderProvenance } from "@mappingthelaw/prov";
import { toNTriples, toTurtle } from "@mappingthelaw/rdf";
import { releaseToRdf } from "@mappingthelaw/release-rdf";
import { releaseToSchemaOrg } from "@mappingthelaw/schema-org";
import { checkSkos, skosToGraph, type SkosFinding, type SkosVocabulary } from "@mappingthelaw/skos";
import { createTermLink, exportSssomTsv, parseSssomTsv, type SssomMappingSet } from "@mappingthelaw/term-links";
import { syntheticExperts, syntheticPersonas } from "../synthetic-standards/personas.ts";
import { buildWalkthroughModel, type WalkthroughModel } from "./model.ts";
import {
  SYNTHETIC_ARTICLE_HTML,
  SYNTHETIC_BSG_DECISIONS,
  SYNTHETIC_GRUSIGV_XML,
  SYNTHETIC_HYDRA_DECISIONS_PAYLOAD,
  SYNTHETIC_HYDRA_LEGISLATION_PAYLOAD,
  SYNTHETIC_SGB2_NEWER_XML,
  SYNTHETIC_SGB2_OLDER_XML,
  SYNTHETIC_SGG_XML,
} from "./neuris-fixtures.ts";
import { buildWalkthroughVotes, type BuiltWalkthroughVotes } from "./votes.ts";

export interface WalkthroughOptions {
  readonly legalDocMlXmls?: readonly string[];
  readonly olderSgb2Xml?: string;
  readonly newerSgb2Xml?: string;
  readonly portalBase?: string;
}

export interface WalkthroughAbstentionEntry {
  readonly relationId: string;
  readonly status: ExpertStatus;
  readonly decision: AbstentionDecision;
}

export interface LegalRuleMlGateItem {
  readonly relationId: string;
  readonly s: string;
  readonly p: string;
  readonly o: string;
  readonly status: ExpertStatus;
  readonly evidenceStatus: "geprueft" | "ausstehend";
  readonly applicabilityMode: string;
  readonly hasDriftAlert: boolean;
  readonly eligibleForLegalRuleMl: boolean;
  readonly blockers: readonly string[];
}

export interface WalkthroughResult {
  readonly model: WalkthroughModel;
  readonly votes: BuiltWalkthroughVotes;
  readonly tallies: readonly Tally[];
  readonly abstentions: readonly WalkthroughAbstentionEntry[];
  readonly statusCounts: Readonly<Record<ExpertStatus, number>>;
  readonly exportRelease: ExportRelease;
  readonly corpusDocs: readonly LegalDocMlDocument[];
  readonly eliReport: CorpusEliResolutionReport;
  readonly sgb2Diff: LegalDocMlVersionDiff;
  readonly driftAffectedRelationIds: readonly string[];
  readonly neuris: {
    readonly legislationSearchUrl: string;
    readonly rechtsprechungSearchUrl: string;
    readonly legislationHits: readonly NeurisLegislationHit[];
    readonly decisionHits: readonly NeurisDecisionHit[];
    readonly parsedArticle: NeurisParsedArticle;
    readonly linkedDecisions: readonly LinkedDecisionMatch[];
  };
  readonly exports: {
    readonly jsonLd: object;
    readonly jsonLdText: string;
    readonly turtle: string;
    readonly ntriples: string;
    readonly tripleCount: number;
    readonly csv: Record<"begriffe.csv" | "normen.csv" | "verbindungen.csv", string>;
    readonly cypher: string;
    readonly provenance: string;
    readonly skosFindings: readonly SkosFinding[];
    readonly skosTurtle: string;
    readonly schemaOrg: object;
    readonly schemaOrgText: string;
    readonly dcat: object;
    readonly dcatText: string;
    readonly sssomTsv: string;
    readonly sssomRoundTripCount: number;
    readonly cpsv: CpsvExportResult;
    readonly cpsvTurtle: string;
    readonly cccev: CccevExportResult;
    readonly cccevTurtle: string;
  };
  readonly legalRuleMlGate: readonly LegalRuleMlGateItem[];
}

function toVoteRelation(rel: WalkthroughModel["release"]["relations"][number]): VoteRelation {
  const { applicability } = rel;
  let normalizedApp: VoteRelation["applicability"];
  if (applicability.mode === "open_ended" && applicability.from) {
    normalizedApp = { mode: "open_ended", from: applicability.from };
  } else if (applicability.mode === "bounded" && applicability.from && applicability.until) {
    normalizedApp = { mode: "bounded", from: applicability.from, until: applicability.until };
  } else if (applicability.mode === "atemporal") {
    normalizedApp = { mode: "atemporal" };
  } else {
    normalizedApp = { mode: "unspecified" };
  }
  return {
    id: rel.id,
    s: rel.s,
    p: rel.p,
    o: rel.o,
    applicability: normalizedApp,
    evidence: rel.evidence.map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })),
  };
}

function extractSgb2ParagraphNumbers(rel: WalkthroughModel["release"]["relations"][number]): string[] {
  const found = new Set<string>();
  const sources = [rel.o, ...rel.evidence.map((e) => e.fundstelle)];
  for (const text of sources) {
    if (text.startsWith("norm:sgb2_")) {
      found.add(text.slice("norm:sgb2_".length).toLowerCase());
    }
    for (const match of text.matchAll(/§\s*(\d+[a-z]?)(?:\s+Abs\.\s*[\d, a-z-]+)?(?:\s+Satz\s+[\d-]+)?\s+SGB II\b/gi)) {
      found.add(match[1]!.toLowerCase());
    }
  }
  return [...found];
}

/** Runs the full pure offline walkthrough from extended model + drafted votes to all standard outputs. */
export function runSyntheticWalkthrough(options: WalkthroughOptions = {}): WalkthroughResult {
  const portalBase = options.portalBase ?? NEURIS_TESTPHASE_ORIGIN;
  const model = buildWalkthroughModel();
  const votes = buildWalkthroughVotes(model);

  // 1. Derive tallies and shouldAbstain for every relation.
  const tallies: Tally[] = [];
  const abstentions: WalkthroughAbstentionEntry[] = [];
  const statusCounts: Record<ExpertStatus, number> = {
    offen: 0,
    fachlich_bestaetigt: 0,
    fachlich_abgelehnt: 0,
    korrektur_vorgeschlagen: 0,
    strittig: 0,
  };
  const tallyById = new Map<string, Tally>();

  for (const rel of model.release.relations) {
    const vRel = toVoteRelation(rel);
    const tally = tallyRelation(vRel, [...votes.orderedVotes], syntheticExperts);
    const decision = shouldAbstain(vRel, tally);
    tallies.push(tally);
    tallyById.set(rel.id, tally);
    abstentions.push({ relationId: rel.id, status: tally.status, decision });
    statusCounts[tally.status] += 1;
  }

  const exportRelease: ExportRelease = {
    ...model.release,
    expertStatus: tallies.map((t) => ({ relationId: t.relationId, status: t.status })),
  };

  // 2. LegalDocML parsing, multi-statute ELI resolution, version diff, and NeuRIS helpers.
  const corpusXmls = options.legalDocMlXmls ?? [SYNTHETIC_SGB2_NEWER_XML, SYNTHETIC_GRUSIGV_XML, SYNTHETIC_SGG_XML];
  const corpusDocs = corpusXmls.map((xml) => parseLegalDocMl(xml));
  const eliReport = resolveNormsAcrossCorpus(model.release.norms, corpusDocs, { portalBase });

  const olderSgb2Doc = parseLegalDocMl(options.olderSgb2Xml ?? SYNTHETIC_SGB2_OLDER_XML);
  const newerSgb2Doc = parseLegalDocMl(options.newerSgb2Xml ?? SYNTHETIC_SGB2_NEWER_XML);
  const sgb2Diff = diffLegalDocMlVersions(olderSgb2Doc, newerSgb2Doc);
  const changedNumbers = new Set<string>([
    ...sgb2Diff.addedArticles.map((a) => a.number.toLowerCase()),
    ...sgb2Diff.removedArticles.map((a) => a.number.toLowerCase()),
    ...sgb2Diff.newlyRepealed.map((a) => a.number.toLowerCase()),
    ...sgb2Diff.headingChanges.map((a) => a.number.toLowerCase()),
    ...sgb2Diff.absatzCountChanges.map((a) => a.number.toLowerCase()),
  ]);
  const driftAffectedRelationIds = model.release.relations
    .filter((rel) => extractSgb2ParagraphNumbers(rel).some((num) => changedNumbers.has(num)))
    .map((rel) => rel.id);
  const driftSet = new Set(driftAffectedRelationIds);

  const legislationSearchUrl = buildNeurisLegislationSearchUrl("SGB 2", { origin: portalBase, size: 10 });
  const rechtsprechungSearchUrl = buildNeurisRechtsprechungSearchUrl("Unterkunft", {
    origin: portalBase,
    court: "BSG",
    size: 10,
  });
  const legislationHits = extractNeurisLegislationHits(SYNTHETIC_HYDRA_LEGISLATION_PAYLOAD, portalBase);
  const decisionHits = extractNeurisDecisionHits(SYNTHETIC_HYDRA_DECISIONS_PAYLOAD, portalBase);
  const parsedArticle = parseNeurisArticleHtml(SYNTHETIC_ARTICLE_HTML);
  const knownNormKeys = new Set(model.release.norms.map((n) => n.key));
  const linkedDecisions = linkNeurisDecisionsToNormKeys(SYNTHETIC_BSG_DECISIONS, knownNormKeys);

  // 3. Open Data, RDF, SKOS, PROV-O, schema.org, DCAT-AP.de.
  const jsonLd = releaseToJsonLd(exportRelease);
  const jsonLdText = `${JSON.stringify(jsonLd, null, 2)}\n`;
  const rdfGraph = releaseToRdf(exportRelease);
  const turtle = toTurtle(rdfGraph);
  const ntriples = toNTriples(rdfGraph);
  const csv = releaseToCsv(exportRelease);
  const cypher = releaseToCypher(exportRelease);
  const provenance = renderProvenance([...votes.provVotes], [], votes.origins);

  const skosVocabulary: SkosVocabulary = {
    scheme: {
      iri: "https://example.invalid/walkthrough/scheme",
      titles: [{ text: "Synthetischer Standards-Durchlauf (SKOS-Auszug)", language: "de" }],
      license: "http://creativecommons.org/licenses/by/4.0/",
    },
    concepts: model.release.concepts.slice(0, 4).map((c) => ({
      iri: `https://example.invalid/walkthrough/concept/${c.id}`,
      notation: c.id,
      preferred: [{ text: c.label, language: "de" }],
      ...(c.definition ? { definitions: [{ text: c.definition, language: "de" }] } : {}),
    })),
  };
  const skosFindings = checkSkos(skosVocabulary);
  const skosTurtle = toTurtle(skosToGraph(skosVocabulary));

  const releaseUrl = "https://example.invalid/releases/0.0.0-synthetic-walkthrough/";
  const downloadUrl = `${releaseUrl}graph.json`;
  const schemaOrg = releaseToSchemaOrg(exportRelease, { releaseUrl, downloadUrl });
  const schemaOrgText = `${JSON.stringify(schemaOrg, null, 2)}\n`;

  const encoder = new TextEncoder();
  const dcatFiles = [
    {
      name: "graph.json",
      title: "Synthetischer Wissensgraph (JSON-LD)",
      mediaType: "application/ld+json",
      bytes: encoder.encode(jsonLdText).byteLength,
      sha256: sha256Hex(jsonLdText),
    },
    {
      name: "graph.ttl",
      title: "Synthetischer Wissensgraph (Turtle)",
      mediaType: "text/turtle",
      bytes: encoder.encode(turtle).byteLength,
      sha256: sha256Hex(turtle),
    },
    {
      name: "graph.nt",
      title: "Synthetischer Wissensgraph (N-Triples)",
      mediaType: "application/n-triples",
      bytes: encoder.encode(ntriples).byteLength,
      sha256: sha256Hex(ntriples),
    },
  ];
  const dcat = dcatCatalog({
    release: model.release.manifest.release,
    knownAt: model.release.manifest.knownAt,
    issued: "2026-12-01",
    description: "Synthetischer End-to-End-Standards-Durchlauf für Mapping the Law (Testdaten, keine echte Fachprüfung).",
    filesUrl: releaseUrl,
    homepage: "https://example.invalid/",
    contactUrl: "https://example.invalid/kontakt",
    files: dcatFiles,
  });
  const dcatText = `${JSON.stringify(dcat, null, 2)}\n`;

  // 4. SSSOM 1.0, CPSV-AP 3.1.0, CCCEV 2.1.0.
  const mappingDefaults = {
    objectVocabulary: "testb:vocabulary",
    objectSourceVersion: "2",
    authorId: `demo:${syntheticPersonas.advice.id}`,
    mappingDate: "2026-12-01",
  };
  const sssomSet: SssomMappingSet = {
    mappingSetId: "https://example.invalid/walkthrough/mappings",
    mappingSetVersion: model.release.manifest.release,
    mappingSetTitle: "Synthetische Zuordnungen (Durchlauf)",
    license: "https://creativecommons.org/licenses/by/4.0/",
    subjectSource: "walkthrough:concepts",
    subjectSourceVersion: "1",
    mappingDate: "2026-12-01",
    curieMap: {
      walkthrough: "https://example.invalid/walkthrough/concept/",
      testb: "https://example.invalid/walkthrough/ext/",
      demo: "https://example.invalid/walkthrough/persona/",
    },
    links: [
      createTermLink({
        ...mappingDefaults,
        subjectId: "walkthrough:ANGABE_TATSACHEN",
        subjectLabel: "Angabe leistungserheblicher Tatsachen",
        predicate: "close",
        objectId: "testb:mitteilungsbogen",
        objectLabel: "Mitteilungsbogen zu Änderungen",
        reason: "Synthetische Ähnlichkeit ohne abschließende Prüfung.",
      }),
      createTermLink({
        ...mappingDefaults,
        subjectId: "walkthrough:UNTERKUNFT_HEIZUNG",
        subjectLabel: "Bedarfe für Unterkunft und Heizung",
        predicate: "exact",
        objectId: "testb:kdu-aufwendungen",
        objectLabel: "Aufwendungen für Unterkunft und Heizung",
        reason: "Synthetisch durch Anwaltschaft und Forschung bestätigt.",
        reviewStatus: "reviewed",
        reviewedBy: `demo:${syntheticPersonas.law.id}`,
        reviewedAt: "2026-12-01",
        reviewedSourceUri: "https://example.invalid/walkthrough/review/kdu",
      }),
    ],
  };
  const sssomTsv = exportSssomTsv(sssomSet);
  const sssomRoundTripCount = parseSssomTsv(sssomTsv).links.length;

  const cpsvServices: CpsvServiceInput[] = [
    {
      id: "https://example.invalid/service/sgb2-regelbedarf-synthetisch",
      identifier: "99007030000001",
      name: "Synthetische Grundsicherungsleistung (Durchlauf)",
      description: "Testleistung für den End-to-End-Durchlauf mit belegter Behörde und geprüften Rechtsgrundlagen.",
      competentAuthority: {
        id: "https://example.invalid/org/musterjobcenter",
        name: "Muster-Jobcenter (Testdaten)",
        spatial: { id: "https://example.invalid/atu/de" },
      },
      legalResources: [
        { id: "https://example.invalid/norm/sgb1_60", label: "§ 60 Abs. 1 SGB I" },
        { id: "https://example.invalid/norm/sgb2_22", label: "§ 22 Abs. 1 SGB II" },
      ],
      releaseStatus: 6,
    },
  ];
  const cpsv = cpsvServicesToGraph(cpsvServices);
  const cpsvTurtle = toTurtle(cpsv.graph);

  const confirmedStatus = tallyById.get(model.relationIds.mitwirkung_angabe_requires)!.status;
  const disputedStatus = tallyById.get(model.relationIds.grenzen_exception)!.status;
  const cccevInputs: CccevRequirementInput[] = [
    {
      id: "https://example.invalid/requirement/angabe-tatsachen",
      name: "Angabe leistungserheblicher Tatsachen (synthetisch)",
      description: "Synthetische Anforderung aus einer im Durchlauf fachlich bestätigten Relation.",
      synthetic: true,
      review: {
        status: confirmedStatus === "fachlich_bestaetigt" ? "reviewed" : "proposed",
        reviewedBy: syntheticPersonas.law.id,
        reviewedAt: "2026-12-01",
        mappingId: model.relationIds.mitwirkung_angabe_requires,
      },
      referenceFramework: {
        id: "https://example.invalid/framework/sgb1-60",
        label: "§ 60 Abs. 1 SGB I (Testrahmen)",
      },
      evidenceTypeLists: [
        {
          id: "https://example.invalid/etl/tatsachen-nachweis",
          name: "Zulässige Angabenachweise",
          description: "Synthetische Nachweisliste für Tatsachenangaben.",
          evidenceTypes: [
            {
              id: "https://example.invalid/evidence-type/antragsangabe",
              classificationId: "https://example.invalid/concept/declaration",
            },
          ],
        },
      ],
    },
    {
      id: "https://example.invalid/requirement/strittige-grenze",
      name: "Strittige Grenze der Mitwirkung",
      description: `Bleibt gesperrt wegen Fachstatus ${disputedStatus}.`,
      synthetic: true,
      review: {
        status: disputedStatus === "fachlich_bestaetigt" ? "reviewed" : "proposed",
      },
      referenceFramework: {
        id: "https://example.invalid/framework/sgb1-65",
        label: "§ 65 Abs. 1 SGB I (Testrahmen)",
      },
      evidenceTypeLists: [
        {
          id: "https://example.invalid/etl/unzumutbarkeit",
          name: "Nachweise Unzumutbarkeit",
          description: "Darf ohne Fachbestätigung nicht exportiert werden.",
          evidenceTypes: [{ id: "https://example.invalid/evidence-type/erklaerung" }],
        },
      ],
    },
  ];
  const cccev = cccevRequirementsToGraph(cccevInputs);
  const cccevTurtle = toTurtle(cccev.graph);

  // 5. S14 LegalRuleML gate evaluation (criterion #5 requires explicit legal rule approval -> keeps real SGB rules gated).
  const legalRuleMlGate: LegalRuleMlGateItem[] = model.release.relations.map((rel) => {
    const status = tallyById.get(rel.id)!.status;
    const hasDriftAlert = driftSet.has(rel.id);
    const blockers: string[] = [];
    if (status !== "fachlich_bestaetigt") blockers.push(`status_${status}`);
    if (rel.evidenceStatus !== "geprueft") blockers.push("evidence_unverified");
    if (rel.applicability.mode === "unspecified") blockers.push("applicability_unspecified");
    if (hasDriftAlert) blockers.push("open_statutory_drift");
    blockers.push("missing_legal_rule_approval");

    return {
      relationId: rel.id,
      s: rel.s,
      p: rel.p,
      o: rel.o,
      status,
      evidenceStatus: rel.evidenceStatus,
      applicabilityMode: rel.applicability.mode,
      hasDriftAlert,
      eligibleForLegalRuleMl: false,
      blockers,
    };
  });

  return {
    model,
    votes,
    tallies,
    abstentions,
    statusCounts,
    exportRelease,
    corpusDocs,
    eliReport,
    sgb2Diff,
    driftAffectedRelationIds,
    neuris: {
      legislationSearchUrl,
      rechtsprechungSearchUrl,
      legislationHits,
      decisionHits,
      parsedArticle,
      linkedDecisions,
    },
    exports: {
      jsonLd,
      jsonLdText,
      turtle,
      ntriples,
      tripleCount: rdfGraph.triples.length,
      csv,
      cypher,
      provenance,
      skosFindings,
      skosTurtle,
      schemaOrg,
      schemaOrgText,
      dcat,
      dcatText,
      sssomTsv,
      sssomRoundTripCount,
      cpsv,
      cpsvTurtle,
      cccev,
      cccevTurtle,
    },
    legalRuleMlGate,
  };
}
