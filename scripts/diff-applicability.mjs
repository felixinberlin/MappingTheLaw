// SPDX-License-Identifier: Apache-2.0
import { mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  diffRelationsBetweenDates,
  inspectRelationPeriods,
} from "../packages/core/dist/index.js";

const releaseRoot = fileURLToPath(new URL("../data/releases", import.meta.url));
const NOTICE_DE =
  "Zeitraumvergleich und Endpunktprüfung als Prüfhinweis — keine Rechtsprüfung und keine fachliche Freigabe.";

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
  const tempDir = mkdtempSync(join(parent, ".diff-applicability-"));
  try {
    const temp = join(tempDir, "report");
    writeFileSync(temp, report);
    renameSync(temp, destination);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function formatApplicability(applicability) {
  if (!applicability) return "fehlt";
  if (applicability.mode === "atemporal") return "zeitlos";
  if (applicability.mode === "open_ended") return `ab ${applicability.from ?? "?"}`;
  if (applicability.mode === "bounded") return `${applicability.from ?? "?"} bis ${applicability.until ?? "?"}`;
  return applicability.mode;
}

function nodeLabel(endpoint, conceptsById, normsByKey) {
  if (endpoint.startsWith("concept:")) {
    const id = endpoint.slice("concept:".length);
    return conceptsById.get(id)?.label ?? id;
  }
  if (endpoint.startsWith("norm:")) {
    const key = endpoint.slice("norm:".length);
    return normsByKey.get(key)?.fundstelle ?? key;
  }
  return endpoint;
}

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function summarizeRelation(relation, conceptsById, normsByKey) {
  return {
    id: relation.id,
    s: relation.s,
    subjectLabel: nodeLabel(relation.s, conceptsById, normsByKey),
    p: relation.p,
    o: relation.o,
    objectLabel: nodeLabel(relation.o, conceptsById, normsByKey),
    applicability: relation.applicability ?? null,
    window: formatApplicability(relation.applicability),
  };
}

function groupUnspecifiedByNorm(relations, normsByKey) {
  const counts = new Map();
  const bump = key => counts.set(key, (counts.get(key) ?? 0) + 1);
  for (const rel of relations) {
    const targets = [];
    if (rel.s.startsWith("norm:")) targets.push(rel.s.slice("norm:".length));
    if (rel.o.startsWith("norm:") && rel.o !== rel.s) targets.push(rel.o.slice("norm:".length));
    if (targets.length > 0) {
      for (const key of targets) bump(key);
    } else if (Array.isArray(rel.evidence) && rel.evidence.length > 0) {
      const citations = [...new Set(rel.evidence.map(e => e?.fundstelle).filter(Boolean))];
      if (citations.length > 0) {
        for (const citation of citations) bump(citation);
      } else {
        bump("(ohne Normangabe)");
      }
    } else {
      bump("(ohne Normangabe)");
    }
  }
  return [...counts.entries()]
    .map(([norm, count]) => ({
      norm,
      label: normsByKey.get(norm)?.fundstelle ?? norm,
      count,
    }))
    .sort((a, b) => b.count - a.count || compareText(a.norm, b.norm));
}

function markdown(report) {
  const { release, from, to, total, counts, activated, expired, disjointPeriodConflicts, endpointsOutsideToDate, unspecifiedByNorm, noticeDe } = report;
  const lines = [
    `# Zeitraumvergleich ${release ?? "Release"} (${from} → ${to})`,
    "",
    noticeDe,
    "",
    `- Verbindungen insgesamt: ${total}`,
    `- Aktiviert (activated): ${counts.activated}`,
    `- Abgelaufen (expired): ${counts.expired}`,
    `- Unverändert aktiv (unchangedActive): ${counts.unchangedActive}`,
    `- Unverändert inaktiv (unchangedInactive): ${counts.unchangedInactive}`,
    `- Unbestimmt / unbekannt (unspecifiedOrUnknown): ${counts.unspecifiedOrUnknown}`,
    `- Widersprüche zwischen Kanten- und Begriffszeitraum (H1): ${counts.disjointPeriodConflicts}`,
    `- Aktive Kanten mit Begriff außerhalb des Zeitraums am ${to}: ${counts.endpointsOutsideToDate}`,
    "",
    "## Aktiviert",
    "",
    ...(activated.length
      ? activated.map(item => `- **${item.subjectLabel}** → \`${item.p}\` → **${item.objectLabel}** (${item.window}) · \`${item.id}\``)
      : ["- keine"]),
    "",
    "## Abgelaufen",
    "",
    ...(expired.length
      ? expired.map(item => `- **${item.subjectLabel}** → \`${item.p}\` → **${item.objectLabel}** (${item.window}) · \`${item.id}\``)
      : ["- keine"]),
    "",
    "## Zeitraum-Widersprüche zwischen Kante und Begriff (H1-Prüfhinweise)",
    "",
    ...(disjointPeriodConflicts.length
      ? disjointPeriodConflicts.map(item =>
          `- **${item.subjectLabel}** → \`${item.p}\` → **${item.objectLabel}** · \`${item.conflict.earlierSlot}\` endet ${item.conflict.until}, \`${item.conflict.laterSlot}\` beginnt ${item.conflict.from} · \`${item.id}\``)
      : ["- keine"]),
    "",
    `## Aktive Kanten mit Endpunkt außerhalb des Zeitraums am ${to}`,
    "",
    ...(endpointsOutsideToDate.length
      ? endpointsOutsideToDate.map(item =>
          `- **${item.subjectLabel}** → \`${item.p}\` → **${item.objectLabel}** · Slots: ${item.endpointsOutsideDate.join(", ")} · \`${item.id}\``)
      : ["- keine"]),
    "",
    "## Unbestimmte Verbindungen nach Norm / Fundstelle",
    "",
    ...(unspecifiedByNorm.length
      ? unspecifiedByNorm.map(entry => `- ${entry.label} (\`${entry.norm}\`) — ${entry.count}`)
      : ["- keine"]),
  ];
  return lines.join("\n") + "\n";
}

try {
  const { values } = parseArgs({
    options: {
      release: { type: "string", default: join(releaseRoot, "0.5.0") },
      from: { type: "string" },
      to: { type: "string" },
      format: { type: "string", default: "md" },
      out: { type: "string" },
    },
  });
  if (!values.from || !values.to) {
    throw new Error("Bitte --from YYYY-MM-DD und --to YYYY-MM-DD angeben.");
  }
  if (!["md", "json"].includes(values.format)) {
    throw new Error("--format erwartet md oder json.");
  }

  const dir = resolve(values.release);
  const manifest = readJson(dir, "manifest.json", true);
  const concepts = readJson(dir, "concepts.json");
  const norms = readJson(dir, "norms.json");
  const relations = readJson(dir, "relations.json");

  const conceptsById = new Map(concepts.map(c => [c.id, c]));
  const normsByKey = new Map(norms.map(n => [n.key, n]));

  const diff = diffRelationsBetweenDates({ relations }, values.from, values.to);
  const checks = inspectRelationPeriods({ concepts, relations }, values.to);

  const disjointPeriodConflicts = checks
    .filter(c => c.conflict !== null)
    .map(c => ({
      ...summarizeRelation(c.relation, conceptsById, normsByKey),
      missingSlots: c.missingSlots,
      conflict: c.conflict,
    }));

  const endpointsOutsideToDate = checks
    .filter(c => c.endpointsOutsideDate.length > 0)
    .map(c => ({
      ...summarizeRelation(c.relation, conceptsById, normsByKey),
      endpointsOutsideDate: c.endpointsOutsideDate,
      conflict: c.conflict,
    }));

  const unspecifiedByNorm = groupUnspecifiedByNorm(diff.unspecifiedOrUnknown, normsByKey);

  const report = {
    release: manifest?.release ?? null,
    from: diff.beforeDate,
    to: diff.afterDate,
    total: relations.length,
    noticeDe: NOTICE_DE,
    counts: {
      activated: diff.activated.length,
      expired: diff.expired.length,
      unchangedActive: diff.unchangedActive.length,
      unchangedInactive: diff.unchangedInactive.length,
      unspecifiedOrUnknown: diff.unspecifiedOrUnknown.length,
      disjointPeriodConflicts: disjointPeriodConflicts.length,
      endpointsOutsideToDate: endpointsOutsideToDate.length,
    },
    activated: diff.activated.map(r => summarizeRelation(r, conceptsById, normsByKey)),
    expired: diff.expired.map(r => summarizeRelation(r, conceptsById, normsByKey)),
    disjointPeriodConflicts,
    endpointsOutsideToDate,
    unspecifiedByNorm,
  };

  const output = values.format === "json" ? JSON.stringify(report, null, 2) + "\n" : markdown(report);
  if (values.out !== undefined) writeReport(values.out, dir, output);
  else process.stdout.write(output);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
