// SPDX-License-Identifier: Apache-2.0
import { mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  RELATED_TO_BUCKETS,
  buildCentralityReviewQueue,
  discoverUngroundedNormCandidates,
  triageRelatedToRelations,
} from "../packages/core/dist/index.js";

const releaseRoot = fileURLToPath(new URL("../data/releases", import.meta.url));

function readJson(dir, name, optional = false) {
  try {
    return JSON.parse(readFileSync(join(dir, name), "utf8"));
  } catch (error) {
    if (optional && error.code === "ENOENT") return undefined;
    throw error;
  }
}

function inside(path, dir) {
  const part = relative(dir, path);
  return part !== ".." && !part.startsWith(`..${sep}`) && !isAbsolute(part);
}

function writeReport(file, releaseDir, report) {
  const path = resolve(file);
  const protectedRoots = [releaseRoot, realpathSync(releaseRoot), releaseDir, realpathSync(releaseDir)];
  const assertOutsideRelease = target => {
    if (protectedRoots.some(root => inside(target, root))) {
      throw new Error("--out muss außerhalb der Release-Verzeichnisse liegen.");
    }
  };
  assertOutsideRelease(path);
  const parent = realpathSync(dirname(path));
  const destination = join(parent, basename(path));
  assertOutsideRelease(destination);
  let existingTarget = destination;
  try {
    existingTarget = realpathSync(destination);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  assertOutsideRelease(existingTarget);

  // Replace the directory entry atomically, without writing through symlinks or hard links.
  const tempDir = mkdtempSync(join(parent, ".triage-"));
  try {
    const temp = join(tempDir, "report");
    writeFileSync(temp, report);
    renameSync(temp, destination);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function markdown({ triage, ungroundedCandidates, centralityReviewQueue }) {
  const lines = [
    "# Prüfung der Graphrelationen",
    "",
    `**related_to insgesamt:** ${triage.relatedToTotal}`,
    ...Object.entries(triage.bucketCounts).map(([bucket, count]) => `- ${bucket} — ${count}`),
    "",
    "## related_to",
    "",
  ];
  for (const item of triage.items) {
    lines.push(
      `- **${item.subjectLabel} ↔ ${item.objectLabel}** · ${item.bucket} · Reichweite ${item.structuralReach}`,
      `  - \`${item.relationId}\` · ${item.suggestedActionDe}`,
    );
    for (const edge of item.sharperRelations) {
      lines.push(`  - Präzisere Kante \`${edge.predicate}\` (${edge.direction === "same" ? "gleiche Richtung" : "Gegenrichtung"}) · \`${edge.relationId}\``);
    }
    for (const norm of item.sharedNorms) {
      lines.push(`  - ${norm.fundstelle}${norm.quoteExcerpt ? ` — „${norm.quoteExcerpt}“` : ""}`);
    }
    if (item.modelSignal) {
      const { noticeDe, counterProposal, reject } = item.modelSignal;
      lines.push(`  - ${noticeDe} Gegenvorschläge ${counterProposal}, Ablehnungen ${reject}.`);
    }
    if (item.priorModelReview) {
      const { verdict, proposal, adopted } = item.priorModelReview;
      lines.push(`  - Frühere Modellprüfung · ${verdict}${proposal?.predicate ? ` · Vorschlag ${proposal.predicate}` : ""} · übernommen ${adopted ? "ja" : "nein"}`);
    }
  }

  lines.push("", "## Diagnostik", "");
  for (const [label, ids] of [
    ["Mehrfach erfasste related_to-Paare", triage.diagnostics.symmetricDuplicateRelatedToIds],
    ["related_to-Selbstschleifen", triage.diagnostics.selfLoopRelatedToIds],
  ]) {
    lines.push(`- ${label} — ${ids.length ? ids.map(id => `\`${id}\``).join(", ") : "keine"}`);
  }

  lines.push("", "## Begriffe mit Normzitaten ohne Normverknüpfung", "");
  for (const candidate of ungroundedCandidates) {
    lines.push(`- **${candidate.label}** · \`${candidate.conceptId}\` · ${candidate.blockedRelatedToCount} betroffene related_to-Kanten`);
    for (const { field, quote, addresses } of candidate.citations) {
      const keys = [...new Set(addresses.flatMap(({ matchedNormKeys, matchGranularity }) =>
        matchedNormKeys.map(key => matchGranularity === "fallback" ? `${key} (abweichende Gliederungstiefe oder Teilvorschrift)` : key)))].sort();
      lines.push(`  - ${field === "label" ? "Bezeichnung" : "Definition"} · „${quote.replace(/\s+/gu, " ")}“ · ${keys.join(", ") || "kein passender Normschlüssel"}`);
    }
  }

  lines.push("", "## Fachliche Prüfliste", "", centralityReviewQueue.disclaimerDe, "");
  for (const item of centralityReviewQueue.items) {
    const breakdown = [
      `Endpunktgrade ${item.endpointDegree}`,
      ...(item.crossLawBookBridge ? ["gesetzesübergreifend +15"] : []),
      ...(item.isDirectionalConceptEdge ? ["gerichtete Begriffskante +10"] : []),
      ...(item.hasAuthoredEvidence ? ["redaktioneller Beleg +5"] : []),
    ];
    lines.push(`- **${item.score}** · ${item.subjectLabel} → \`${item.p}\` → ${item.objectLabel} · \`${item.relationId}\` · ${breakdown.join(", ")}`);
  }
  return lines.join("\n") + "\n";
}

try {
  const { values } = parseArgs({
    options: {
      release: { type: "string", default: join(releaseRoot, "0.2.0") },
      format: { type: "string", default: "md" },
      bucket: { type: "string" },
      top: { type: "string" },
      out: { type: "string" },
    },
  });
  const dir = resolve(values.release);
  if (!["md", "json"].includes(values.format)) throw new Error("--format erwartet md oder json.");
  if (values.bucket !== undefined && !RELATED_TO_BUCKETS.includes(values.bucket)) {
    throw new Error(`--bucket erwartet einen dieser Werte — ${RELATED_TO_BUCKETS.join(", ")}`);
  }
  const top = values.top === undefined ? undefined : Number(values.top);
  if (values.top !== undefined && (!/^\d+$/u.test(values.top) || !Number.isSafeInteger(top))) {
    throw new Error("--top erwartet eine nichtnegative ganze Zahl.");
  }
  const release = {
    concepts: readJson(dir, "concepts.json"),
    norms: readJson(dir, "norms.json"),
    relations: readJson(dir, "relations.json"),
    modelAssessments: readJson(dir, "model-assessments.json"),
    priorModelReviews: readJson(dir, "review.json", true)?.statements,
  };
  const reviewedIds = (readJson(dir, "expert-status.json", true) ?? [])
    .filter(({ status }) => ["fachlich_bestaetigt", "fachlich_abgelehnt"].includes(status))
    .map(({ relationId }) => relationId);

  // --bucket filters the triage list. --top limits each ranked list, with release-wide totals and diagnostics retained.
  const triage = triageRelatedToRelations(release);
  const centralityReviewQueue = buildCentralityReviewQueue(release, { alreadyReviewedRelationIds: reviewedIds });
  const report = {
    triage: {
      ...triage,
      items: triage.items.filter(item => values.bucket === undefined || item.bucket === values.bucket).slice(0, top),
    },
    ungroundedCandidates: discoverUngroundedNormCandidates(release).slice(0, top),
    centralityReviewQueue: { ...centralityReviewQueue, items: centralityReviewQueue.items.slice(0, top) },
  };
  const output = values.format === "json" ? JSON.stringify(report, null, 2) + "\n" : markdown(report);
  if (values.out !== undefined) writeReport(values.out, dir, output);
  else process.stdout.write(output);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
