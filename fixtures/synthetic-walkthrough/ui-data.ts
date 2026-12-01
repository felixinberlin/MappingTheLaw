// SPDX-License-Identifier: Apache-2.0
// Builds serializable UI summary data and static download files from the extended
// synthetic standards walkthrough for Vite (dev, build, and Vitest).

import { readFileSync } from "node:fs";
import type { Applicability, ExpertRole, ExpertStatus } from "@mappingthelaw/core";
import { modelsDisagree, modelSummary, predicateLabel } from "@mappingthelaw/package-text";
import { syntheticPersonas } from "../synthetic-standards/personas.ts";
import { runSyntheticWalkthrough } from "./walkthrough.ts";

export interface WalkthroughDownload {
  readonly fileName: string;
  readonly path: string;
  readonly label: string;
  readonly bytes: number;
}

export type WalkthroughDownloadKey =
  | "votes"
  | "prov"
  | "graphJson"
  | "graphTtl"
  | "graphNt"
  | "skos"
  | "cypher"
  | "csv"
  | "sssom"
  | "cpsv"
  | "cccev"
  | "dcat"
  | "schemaOrg"
  | "eliDiff"
  | "legalRuleMl";

export interface WalkthroughPersonaView {
  readonly id: string;
  readonly label: string;
  readonly role: ExpertRole;
  readonly roleLabel: string;
  readonly statusLabel: string;
}

export interface WalkthroughVoteView {
  readonly id: string;
  readonly personaLabel: string;
  readonly roleLabel: string;
  readonly choice: string;
  readonly choiceLabel: string;
  readonly state: "gezählt" | "veraltet (alter Digest)" | "Hinweis (Gast)";
  readonly fundstelle: string | null;
  readonly quellenstand: string | null;
  readonly scopeNote: string | null;
  readonly alternativePredicateLabel: string | null;
  readonly comment: string;
  readonly confidence: string | null;
}

export interface WalkthroughRelationView {
  readonly id: string;
  readonly subjectLabel: string;
  readonly predicate: string;
  readonly predicateLabel: string;
  readonly objectLabel: string;
  readonly isNormLink: boolean;
  readonly status: ExpertStatus;
  readonly statusLabel: string;
  readonly abstain: boolean;
  readonly abstainMessage: string;
  readonly applicabilityLabel: string;
  readonly evidenceStatus: "geprueft" | "ausstehend";
  readonly evidence: readonly { readonly kind: string; readonly fundstelle: string; readonly quellenstand: string | null }[];
  readonly modelsSummary: string;
  readonly modelsDisagree: boolean;
  readonly hasDriftAlert: boolean;
  readonly legalRuleMlBlockers: readonly string[];
  readonly votes: readonly WalkthroughVoteView[];
  readonly sampleVoteJson: string | null;
}

export interface WalkthroughUiData {
  readonly release: string;
  readonly knownAt: string;
  readonly personas: readonly WalkthroughPersonaView[];
  readonly statusCounts: Readonly<Record<ExpertStatus, number>>;
  readonly totalVotes: number;
  readonly staleVotesCount: number;
  readonly hintVotesCount: number;
  readonly relations: readonly WalkthroughRelationView[];
  readonly eli: {
    readonly resolved: number;
    readonly total: number;
    readonly exactParagraph: number;
    readonly exactAbsatz: number;
    readonly coarserMatch: number;
    readonly unresolved: number;
    readonly sampleResolved: readonly {
      readonly key: string;
      readonly fundstelle: string;
      readonly status: string;
      readonly elementId: string;
      readonly paragraphHtml: string | null;
    }[];
    readonly unresolvedFundstellen: readonly string[];
  };
  readonly sgb2Diff: {
    readonly olderDate: string | null;
    readonly newerDate: string | null;
    readonly addedArticles: readonly string[];
    readonly headingChanges: readonly { readonly number: string; readonly before: string; readonly after: string }[];
    readonly absatzCountChanges: readonly { readonly number: string; readonly beforeCount: number; readonly afterCount: number }[];
    readonly affectedCount: number;
  };
  readonly bsgLinks: readonly {
    readonly dokumentNummer: string;
    readonly ecli: string | null;
    readonly aktenzeichen: string | null;
    readonly datum: string | null;
    readonly leitsatz: string | null;
    readonly matchedNormKeys: readonly string[];
  }[];
  readonly statusSummaryRows: readonly {
    readonly expertStatus: string;
    readonly evidenceStatus: string;
    readonly count: number;
  }[];
  readonly gates: {
    readonly rdfTriples: number;
    readonly skosFindings: number;
    readonly sssomLinks: number;
    readonly provVotes: number;
    readonly cpsvEmitted: number;
    readonly cccevEmitted: number;
    readonly cccevSkipped: number;
    readonly cccevBlockedCode: string;
    readonly legalRuleMlEligible: number;
    readonly legalRuleMlTotal: number;
  };
  readonly excerpts: {
    readonly prov: string;
    readonly cccev: string;
    readonly cypher: string;
    readonly dcat: string;
  };
  readonly downloads: Readonly<Record<WalkthroughDownloadKey, WalkthroughDownload>>;
  readonly downloadList: readonly WalkthroughDownload[];
}

export interface WalkthroughSiteBundle {
  readonly ui: WalkthroughUiData;
  readonly files: Readonly<Record<string, string>>;
}

const ROLE_LABELS: Readonly<Record<ExpertRole, string>> = {
  sozialberatung: "Sozialberatung",
  anwaltschaft: "Anwaltschaft",
  wissenschaft: "Wissenschaft",
  verwaltung: "Verwaltung",
};

const STATUS_LABELS: Readonly<Record<ExpertStatus, string>> = {
  offen: "Offen",
  fachlich_bestaetigt: "Fachlich bestätigt",
  fachlich_abgelehnt: "Fachlich abgelehnt",
  korrektur_vorgeschlagen: "Korrektur vorgeschlagen",
  strittig: "Strittig",
};

const CHOICE_LABELS: Readonly<Record<string, string>> = {
  zustimmen: "Stimmt so",
  eingrenzen: "Stimmt nur eingeschränkt",
  ablehnen: "Stimmt nicht",
  alternative: "Andere Beziehung",
  enthalten: "Enthaltung",
};

function formatApplicability(app: Applicability): string {
  if (app.mode === "open_ended" && app.from) return `ab ${app.from} (unbefristet)`;
  if (app.mode === "bounded" && app.from && app.until) return `vom ${app.from} bis ${app.until}`;
  if (app.mode === "atemporal") return "zeitlos erfasst";
  return "Zeitraum nicht festgelegt (unspecified)";
}

function firstLines(text: string, count: number): string {
  return text.split("\n").slice(0, count).join("\n").trim();
}

export function buildWalkthroughSiteBundle(): WalkthroughSiteBundle {
  const result = runSyntheticWalkthrough();
  const encoder = new TextEncoder();

  const personaById = new Map<string, (typeof syntheticPersonas)[keyof typeof syntheticPersonas]>(
    Object.values(syntheticPersonas).map((p) => [p.id, p]),
  );
  const conceptLabelById = new Map(result.model.release.concepts.map((c) => [`concept:${c.id}`, c.label]));
  const normLabelById = new Map(result.model.release.norms.map((n) => [`norm:${n.key}`, n.fundstelle]));
  const modelByRelId = new Map(result.model.release.modelAssessments.map((m) => [m.relationId, m]));
  const tallyByRelId = new Map(result.tallies.map((t) => [t.relationId, t]));
  const abstentionByRelId = new Map(result.abstentions.map((a) => [a.relationId, a.decision]));
  const gateByRelId = new Map(result.legalRuleMlGate.map((g) => [g.relationId, g]));
  const driftSet = new Set(result.driftAffectedRelationIds);

  const lrmlXml = readFileSync(
    new URL("../legalruleml/synthetic-example.lrml.xml", import.meta.url),
    "utf8",
  );
  const eliDiffJson = `${JSON.stringify(
    {
      eliReport: result.eliReport,
      sgb2Diff: result.sgb2Diff,
      driftAffectedRelationIds: result.driftAffectedRelationIds,
      linkedBsgDecisions: result.neuris.linkedDecisions,
    },
    null,
    2,
  )}\n`;
  const votesJson = `${JSON.stringify(result.votes.orderedVotes.map((entry) => entry.vote), null, 2)}\n`;

  const fileEntries: ReadonlyArray<readonly [WalkthroughDownloadKey, string, string, string]> = [
    ["votes", "synthetische-stimmen.json", "Alle 34 Teststimmen (JSON)", votesJson],
    ["prov", "durchlauf-herkunft.ttl", "PROV-O-Stimmenverlauf (Turtle)", result.exports.provenance],
    ["graphJson", "durchlauf-graph.json", "Durchlauf-Graph (JSON-LD)", result.exports.jsonLdText],
    ["graphTtl", "durchlauf-graph.ttl", "Durchlauf-Graph (Turtle)", result.exports.turtle],
    ["graphNt", "durchlauf-graph.nt", "Durchlauf-Graph (N-Triples)", result.exports.ntriples],
    ["skos", "durchlauf-skos.ttl", "SKOS-Begriffsauszug (Turtle)", result.exports.skosTurtle],
    ["cypher", "durchlauf-graph.cypher", "Neo4j-Cypher-Export", `${result.exports.cypher}\n`],
    ["csv", "durchlauf-verbindungen.csv", "Verbindungen mit Fachstatus (CSV)", result.exports.csv["verbindungen.csv"]],
    ["sssom", "durchlauf-zuordnungen.tsv", "Begriffszuordnungen (SSSOM 1.0 TSV)", result.exports.sssomTsv],
    ["cpsv", "durchlauf-cpsv.ttl", "Verwaltungsleistung (CPSV-AP 3.1.0 Turtle)", result.exports.cpsvTurtle],
    ["cccev", "durchlauf-cccev.ttl", "Geprüfte Anforderung (CCCEV 2.1.0 Turtle)", result.exports.cccevTurtle],
    ["dcat", "durchlauf-dcat.jsonld", "Katalogeintrag (DCAT-AP.de 3.0 JSON-LD)", result.exports.dcatText],
    ["schemaOrg", "durchlauf-schema-org.jsonld", "Datensatz-Beschreibung (schema.org JSON-LD)", result.exports.schemaOrgText],
    ["eliDiff", "durchlauf-eli-diff.json", "ELI-Abgleich, SGB-II-Diff & BSG-Bezüge (JSON)", eliDiffJson],
    ["legalRuleMl", "synthetisches-beispiel.lrml.xml", "Erfundene Übungsregel (OASIS LegalRuleML 1.0 XML)", lrmlXml],
  ];

  const files: Record<string, string> = {};
  const downloads = {} as Record<WalkthroughDownloadKey, WalkthroughDownload>;
  const downloadList: WalkthroughDownload[] = [];

  for (const [key, fileName, label, content] of fileEntries) {
    const relPath = `examples/walkthrough/${fileName}`;
    files[relPath] = content;
    const item: WalkthroughDownload = {
      fileName,
      path: relPath,
      label,
      bytes: encoder.encode(content).byteLength,
    };
    downloads[key] = item;
    downloadList.push(item);
  }

  const votesByRel = new Map<string, WalkthroughVoteView[]>();
  const rawFirstVoteByRel = new Map<string, string>();
  const staleVoteIds = new Set(result.tallies.flatMap((t) => t.stale.map((s) => s.vote.id)));
  const hintVoteIds = new Set(result.tallies.flatMap((t) => t.hints.map((h) => h.vote.id)));

  for (const { vote } of result.votes.orderedVotes) {
    if (!rawFirstVoteByRel.has(vote.relationId)) {
      rawFirstVoteByRel.set(vote.relationId, `${JSON.stringify(vote, null, 2)}\n`);
    }
    const persona = personaById.get(vote.expertId);
    const meta = result.votes.commentsByVoteId.get(vote.id);
    const state: WalkthroughVoteView["state"] = staleVoteIds.has(vote.id)
      ? "veraltet (alter Digest)"
      : hintVoteIds.has(vote.id)
        ? "Hinweis (Gast)"
        : "gezählt";
    const view: WalkthroughVoteView = {
      id: vote.id,
      personaLabel: persona?.label ?? vote.expertId,
      roleLabel: persona ? ROLE_LABELS[persona.role] : "Unbekannt",
      choice: vote.choice,
      choiceLabel: CHOICE_LABELS[vote.choice] ?? vote.choice,
      state,
      fundstelle: vote.citation?.fundstelle ?? null,
      quellenstand: vote.citation?.quellenstand ?? null,
      scopeNote: meta?.scopeNote ?? vote.scopeNote ?? null,
      alternativePredicateLabel:
        meta?.alternativePredicate ?? vote.alternativePredicate
          ? predicateLabel((meta?.alternativePredicate ?? vote.alternativePredicate)!)
          : null,
      comment: meta?.comment ?? vote.comment ?? "",
      confidence: vote.confidence ?? null,
    };
    const list = votesByRel.get(vote.relationId);
    if (list) list.push(view);
    else votesByRel.set(vote.relationId, [view]);
  }

  const relations: WalkthroughRelationView[] = result.model.release.relations.map((rel) => {
    const tally = tallyByRelId.get(rel.id)!;
    const decision = abstentionByRelId.get(rel.id)!;
    const model = modelByRelId.get(rel.id) ?? { asked: 0, answered: 0, agree: 0, carried: 0, reject: 0, counterProposal: 0 };
    const gate = gateByRelId.get(rel.id)!;
    return {
      id: rel.id,
      subjectLabel: conceptLabelById.get(rel.s) ?? rel.s,
      predicate: rel.p,
      predicateLabel: predicateLabel(rel.p),
      objectLabel: conceptLabelById.get(rel.o) ?? normLabelById.get(rel.o) ?? rel.o,
      isNormLink: rel.o.startsWith("norm:"),
      status: tally.status,
      statusLabel: STATUS_LABELS[tally.status],
      abstain: decision.abstain,
      abstainMessage: decision.abstain
        ? decision.message
        : "Bestätigt: Nach den Testdaten darf die Verbindung weitergegeben werden.",
      applicabilityLabel: formatApplicability(rel.applicability),
      evidenceStatus: rel.evidenceStatus,
      evidence: rel.evidence.map((e) => ({
        kind: e.kind ?? "authored",
        fundstelle: e.fundstelle,
        quellenstand: e.quellenstand,
      })),
      modelsSummary: `${modelSummary(model)} (keine Fachprüfung)`,
      modelsDisagree: modelsDisagree(model),
      hasDriftAlert: driftSet.has(rel.id),
      legalRuleMlBlockers: gate.blockers,
      votes: votesByRel.get(rel.id) ?? [],
      sampleVoteJson: rawFirstVoteByRel.get(rel.id) ?? null,
    };
  });

  const statusGroupCounts = new Map<string, { expertStatus: string; evidenceStatus: string; count: number }>();
  for (const rel of result.model.release.relations) {
    const expertStatus = tallyByRelId.get(rel.id)!.status;
    const key = `${expertStatus}\0${rel.evidenceStatus}`;
    const prev = statusGroupCounts.get(key);
    if (prev) prev.count += 1;
    else statusGroupCounts.set(key, { expertStatus, evidenceStatus: rel.evidenceStatus, count: 1 });
  }
  const statusSummaryRows = [...statusGroupCounts.values()].sort(
    (a, b) => a.expertStatus.localeCompare(b.expertStatus) || a.evidenceStatus.localeCompare(b.evidenceStatus),
  );

  const personas: WalkthroughPersonaView[] = Object.values(syntheticPersonas).map((p) => ({
    id: p.id,
    label: p.label,
    role: p.role,
    roleLabel: ROLE_LABELS[p.role],
    statusLabel: p.verified ? "geprüfte Rolle" : "Gast (nur Hinweis)",
  }));

  const cypherLines = result.exports.cypher
    .split("\n")
    .filter((line) => line.startsWith("MATCH "))
    .slice(0, 4)
    .join("\n");

  const ui: WalkthroughUiData = {
    release: result.model.release.manifest.release,
    knownAt: result.model.release.manifest.knownAt,
    personas,
    statusCounts: result.statusCounts,
    totalVotes: result.votes.orderedVotes.length,
    staleVotesCount: result.tallies.reduce((sum, t) => sum + t.stale.length, 0),
    hintVotesCount: result.tallies.reduce((sum, t) => sum + t.hints.length, 0),
    relations,
    eli: {
      resolved: result.eliReport.resolvedTotal,
      total: result.eliReport.totalNorms,
      exactParagraph: result.eliReport.summary.exactParagraph,
      exactAbsatz: result.eliReport.summary.exactAbsatz,
      coarserMatch: result.eliReport.summary.coarserMatch,
      unresolved: result.eliReport.summary.unresolved,
      sampleResolved: result.eliReport.results
        .filter((r) => r.elementId)
        .slice(0, 4)
        .map((r) => ({
          key: r.key,
          fundstelle: r.fundstelle,
          status: r.status,
          elementId: r.elementId!,
          paragraphHtml: r.paragraphHtml ?? null,
        })),
      unresolvedFundstellen: result.eliReport.results
        .filter((r) => r.status === "unresolved")
        .map((r) => r.fundstelle),
    },
    sgb2Diff: {
      olderDate: result.sgb2Diff.olderDate,
      newerDate: result.sgb2Diff.newerDate,
      addedArticles: result.sgb2Diff.addedArticles.map((a) => `§ ${a.number}`),
      headingChanges: result.sgb2Diff.headingChanges.map((h) => ({
        number: `§ ${h.number}`,
        before: h.before,
        after: h.after,
      })),
      absatzCountChanges: result.sgb2Diff.absatzCountChanges.map((c) => ({
        number: `§ ${c.number}`,
        beforeCount: c.beforeCount,
        afterCount: c.afterCount,
      })),
      affectedCount: result.driftAffectedRelationIds.length,
    },
    bsgLinks: result.neuris.linkedDecisions.map((d) => ({
      dokumentNummer: d.dokumentNummer,
      ecli: d.ecli,
      aktenzeichen: d.aktenzeichen,
      datum: d.datum,
      leitsatz: d.leitsatz,
      matchedNormKeys: d.matchedNormKeys,
    })),
    statusSummaryRows,
    gates: {
      rdfTriples: result.exports.tripleCount,
      skosFindings: result.exports.skosFindings.length,
      sssomLinks: result.exports.sssomRoundTripCount,
      provVotes: result.votes.provVotes.length,
      cpsvEmitted: result.exports.cpsv.emittedServices,
      cccevEmitted: result.exports.cccev.emittedRequirements,
      cccevSkipped: result.exports.cccev.skippedRequirements,
      cccevBlockedCode: result.exports.cccev.findings.find((f) => f.severity === "error")?.code ?? "unreviewed_requirement",
      legalRuleMlEligible: result.legalRuleMlGate.filter((g) => g.eligibleForLegalRuleMl).length,
      legalRuleMlTotal: result.legalRuleMlGate.length,
    },
    excerpts: {
      prov: firstLines(result.exports.provenance, 10),
      cccev: firstLines(result.exports.cccevTurtle, 12),
      cypher: cypherLines,
      dcat: firstLines(result.exports.dcatText, 16),
    },
    downloads,
    downloadList,
  };

  return { ui, files };
}
