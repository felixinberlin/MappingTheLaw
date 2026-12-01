#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Headless CLI runner for the extended synthetic standards walkthrough.
// 100% offline: uses synthetic XML/JSON/HTML by default or optional local --xml / --xml-dir files.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { parseLegalDocMl } from "../../packages/legaldocml/dist/index.js";
import { runSyntheticWalkthrough } from "./walkthrough.ts";

export interface CliWalkthroughOptions {
  readonly xmlPath?: string;
  readonly xmlDir?: string;
  readonly outDir?: string;
  readonly portalBase?: string;
}

const SGB2_WORK_ELI = "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955";

export function executeWalkthroughCli(options: CliWalkthroughOptions = {}) {
  let legalDocMlXmls: string[] | undefined;
  let newerSgb2Xml: string | undefined;

  if (options.xmlPath && options.xmlDir) {
    throw new Error("Pass either --xml or --xml-dir, not both.");
  }
  if (options.xmlPath) {
    const raw = readFileSync(resolve(options.xmlPath), "utf8");
    const parsed = parseLegalDocMl(raw);
    legalDocMlXmls = [raw];
    if (parsed.workEli === SGB2_WORK_ELI) newerSgb2Xml = raw;
  } else if (options.xmlDir) {
    const dir = resolve(options.xmlDir);
    const files = readdirSync(dir)
      .filter((f) => f.toLowerCase().endsWith(".xml"))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    if (files.length === 0) throw new Error(`No .xml files found in directory: ${dir}`);
    legalDocMlXmls = files.map((f) => {
      const raw = readFileSync(join(dir, f), "utf8");
      const parsed = parseLegalDocMl(raw);
      if (parsed.workEli === SGB2_WORK_ELI) newerSgb2Xml = raw;
      return raw;
    });
  }

  const result = runSyntheticWalkthrough({
    ...(legalDocMlXmls ? { legalDocMlXmls } : {}),
    ...(newerSgb2Xml ? { newerSgb2Xml } : {}),
    ...(options.portalBase ? { portalBase: options.portalBase } : {}),
  });

  const summary = {
    release: result.model.release.manifest.release,
    concepts: result.model.release.concepts.length,
    norms: result.model.release.norms.length,
    relations: result.model.release.relations.length,
    votesCast: result.votes.orderedVotes.length,
    statusCounts: result.statusCounts,
    staleVotesTotal: result.tallies.reduce((sum, t) => sum + t.stale.length, 0),
    hintVotesTotal: result.tallies.reduce((sum, t) => sum + t.hints.length, 0),
    shouldAbstainAllowed: result.abstentions.filter((a) => !a.decision.abstain).length,
    shouldAbstainBlocked: result.abstentions.filter((a) => a.decision.abstain).length,
    eliResolved: result.eliReport.resolvedTotal,
    eliTotal: result.eliReport.totalNorms,
    eliSummary: result.eliReport.summary,
    sgb2Diff: {
      addedArticles: result.sgb2Diff.addedArticles.map((a) => a.number),
      removedArticles: result.sgb2Diff.removedArticles.map((a) => a.number),
      newlyRepealed: result.sgb2Diff.newlyRepealed.map((a) => a.number),
      headingChanges: result.sgb2Diff.headingChanges.map((h) => `${h.number}: ${h.before} -> ${h.after}`),
      absatzCountChanges: result.sgb2Diff.absatzCountChanges.map((c) => `${c.number}: ${c.beforeCount}->${c.afterCount}`),
      driftAffectedRelations: result.driftAffectedRelationIds.length,
    },
    linkedBsgDecisions: result.neuris.linkedDecisions.length,
    rdfTriples: result.exports.tripleCount,
    skosFindings: result.exports.skosFindings.length,
    sssomLinks: result.exports.sssomRoundTripCount,
    cpsvEmitted: result.exports.cpsv.emittedServices,
    cpsvSkipped: result.exports.cpsv.skippedServices,
    cccevEmitted: result.exports.cccev.emittedRequirements,
    cccevSkipped: result.exports.cccev.skippedRequirements,
    legalRuleMlEligible: result.legalRuleMlGate.filter((g) => g.eligibleForLegalRuleMl).length,
    legalRuleMlBlocked: result.legalRuleMlGate.filter((g) => !g.eligibleForLegalRuleMl).length,
  };

  if (options.outDir) {
    const out = resolve(options.outDir);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "graph.json"), result.exports.jsonLdText, "utf8");
    writeFileSync(join(out, "graph.ttl"), result.exports.turtle, "utf8");
    writeFileSync(join(out, "graph.nt"), result.exports.ntriples, "utf8");
    writeFileSync(join(out, "graph.cypher"), `${result.exports.cypher}\n`, "utf8");
    writeFileSync(join(out, "concepts.csv"), result.exports.csv["begriffe.csv"], "utf8");
    writeFileSync(join(out, "norms.csv"), result.exports.csv["normen.csv"], "utf8");
    writeFileSync(join(out, "relations.csv"), result.exports.csv["verbindungen.csv"], "utf8");
    writeFileSync(join(out, "provenance.ttl"), result.exports.provenance, "utf8");
    writeFileSync(join(out, "skos.ttl"), result.exports.skosTurtle, "utf8");
    writeFileSync(join(out, "mappings.sssom.tsv"), result.exports.sssomTsv, "utf8");
    writeFileSync(join(out, "cpsv.ttl"), result.exports.cpsvTurtle, "utf8");
    writeFileSync(join(out, "cccev.ttl"), result.exports.cccevTurtle, "utf8");
    writeFileSync(join(out, "dcat.jsonld"), result.exports.dcatText, "utf8");
    writeFileSync(join(out, "schema-org.jsonld"), result.exports.schemaOrgText, "utf8");
    writeFileSync(join(out, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`, "utf8");
  }

  return { summary, result };
}

function printNarrativeReport(summary: ReturnType<typeof executeWalkthroughCli>["summary"], result: ReturnType<typeof executeWalkthroughCli>["result"], outDir?: string): void {
  const relById = new Map(result.model.release.relations.map((r) => [r.id, r]));
  const tallyById = new Map(result.tallies.map((t) => [t.relationId, t]));

  console.log("=== Synthetic Standards Walkthrough ===");
  console.log(`Release: ${summary.release} (${summary.concepts} concepts, ${summary.norms} norms, ${summary.relations} relations)`);
  console.log(
    `1. Persona Votes (${summary.votesCast} drafted via @mappingthelaw/vote-form/draft): ` +
      Object.entries(summary.statusCounts).map(([k, v]) => `${k}=${v}`).join(", ") +
      ` (stale=${summary.staleVotesTotal}, hints=${summary.hintVotesTotal})`,
  );

  const highlightKeys = [
    ["fachlich_bestaetigt", result.model.relationIds.mitwirkung_angabe_requires],
    ["strittig", result.model.relationIds.grenzen_exception],
    ["korrektur_vorgeschlagen", result.model.relationIds.pflichtverletzung_versagung_related],
    ["fachlich_abgelehnt", result.model.relationIds.einstweilig_versagung_related],
    ["stale->offen", result.model.relationIds.versagung_unterkunft_stale],
  ] as const;
  for (const [label, relId] of highlightKeys) {
    const rel = relById.get(relId)!;
    const tally = tallyById.get(relId)!;
    const sampleVote = tally.positions[0]?.votes[0]?.vote ?? tally.stale[0]?.vote;
    const comment = sampleVote ? result.votes.commentsByVoteId.get(sampleVote.id)?.comment : undefined;
    console.log(`   - [${label}] ${rel.s} -[${rel.p}]-> ${rel.o}${comment ? ` :: "${comment}"` : ""}`);
  }
  console.log(
    `   shouldAbstain: allowed=${summary.shouldAbstainAllowed} (only fachlich_bestaetigt), blocked=${summary.shouldAbstainBlocked}`,
  );

  console.log(
    `2. NeuRIS & ELI: ${summary.eliResolved}/${summary.eliTotal} norms resolved ` +
      `(exact_paragraph=${summary.eliSummary.exactParagraph}, exact_absatz=${summary.eliSummary.exactAbsatz}, coarser=${summary.eliSummary.coarserMatch}, unresolved=${summary.eliSummary.unresolved})`,
  );
  console.log(
    `   SGB II diff -> added=[${summary.sgb2Diff.addedArticles.join(",")}], headings=[${summary.sgb2Diff.headingChanges.join("; ")}], absatzShifts=[${summary.sgb2Diff.absatzCountChanges.join("; ")}], driftAffectedRelations=${summary.sgb2Diff.driftAffectedRelations}`,
  );
  console.log(`   BSG normenkette links: ${summary.linkedBsgDecisions} decisions linked (informational only)`);

  console.log(
    `3. Exports: RDF=${summary.rdfTriples} triples, PROV-O=${result.votes.provVotes.length} votes, ` +
      `SKOS findings=${summary.skosFindings}, SSSOM=${summary.sssomLinks} links`,
  );
  console.log(
    `4. Gates: CPSV emitted=${summary.cpsvEmitted} skipped=${summary.cpsvSkipped}; ` +
      `CCCEV emitted=${summary.cccevEmitted} skipped=${summary.cccevSkipped}; ` +
      `LegalRuleML eligible=${summary.legalRuleMlEligible}/${summary.relations} (blocked=${summary.legalRuleMlBlocked})`,
  );
  if (outDir) {
    console.log(`Artifacts written to: ${resolve(outDir)}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { values } = parseArgs({
      options: {
        xml: { type: "string" },
        "xml-dir": { type: "string" },
        out: { type: "string" },
        "portal-base": { type: "string" },
        json: { type: "boolean", default: false },
      },
    });
    const { summary, result } = executeWalkthroughCli({
      xmlPath: values.xml,
      xmlDir: values["xml-dir"],
      outDir: values.out,
      portalBase: values["portal-base"],
    });
    if (values.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      printNarrativeReport(summary, result, values.out);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
