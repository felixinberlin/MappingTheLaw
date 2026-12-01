#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Offline ELI pilot CLI: matches release norms against locally saved LegalDocML.de 1.9 XML file(s).
// Makes zero network requests and never modifies release files.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { resolveNormsAcrossCorpus, resolveNormsFromLegalDocMl } from "../packages/eli/dist/index.js";
import { parseLegalDocMl } from "../packages/legaldocml/dist/index.js";

const DEFAULT_NORMS = fileURLToPath(new URL("../data/releases/0.1.0/norms.json", import.meta.url));

export function runEliPilot(options) {
  const xmlPath = resolve(options.xmlPath);
  const normsPath = resolve(options.normsPath ?? DEFAULT_NORMS);
  const xmlBytes = readFileSync(xmlPath);
  const xmlSha256 = createHash("sha256").update(xmlBytes).digest("hex");
  const norms = JSON.parse(readFileSync(normsPath, "utf8"));
  const doc = parseLegalDocMl(xmlBytes.toString("utf8"));
  const report = resolveNormsFromLegalDocMl(norms, doc, {
    ...(options.portalBase ? { portalBase: options.portalBase } : {}),
  });
  return { xmlSha256, articleCount: doc.articles.length, report };
}

export function runEliPilotCorpus(options) {
  const xmlDir = resolve(options.xmlDir);
  const normsPath = resolve(options.normsPath ?? DEFAULT_NORMS);
  const xmlFiles = readdirSync(xmlDir)
    .filter((file) => file.toLowerCase().endsWith(".xml"))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  if (xmlFiles.length === 0) {
    throw new Error(`No .xml files found in directory: ${xmlDir}`);
  }

  const norms = JSON.parse(readFileSync(normsPath, "utf8"));
  const files = [];
  const docs = [];

  for (const file of xmlFiles) {
    const fullPath = join(xmlDir, file);
    const xmlBytes = readFileSync(fullPath);
    const sha256 = createHash("sha256").update(xmlBytes).digest("hex");
    const doc = parseLegalDocMl(xmlBytes.toString("utf8"));
    docs.push(doc);
    files.push({
      file,
      sha256,
      workEli: doc.workEli,
      expressionEli: doc.expressionEli,
      articleCount: doc.articles.length,
    });
  }

  const report = resolveNormsAcrossCorpus(norms, docs, {
    ...(options.portalBase ? { portalBase: options.portalBase } : {}),
  });
  return { files, report };
}

const USAGE =
  "Usage: node scripts/eli-pilot.mjs (--xml <path-to-xml> | --xml-dir <dir>) [--norms path] [--portal-base https://...] [--json]";

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { values } = parseArgs({
      options: {
        xml: { type: "string" },
        "xml-dir": { type: "string" },
        norms: { type: "string", default: DEFAULT_NORMS },
        "portal-base": { type: "string" },
        json: { type: "boolean", default: false },
      },
    });
    const hasXml = Boolean(values.xml);
    const hasDir = Boolean(values["xml-dir"]);
    if (hasXml === hasDir) {
      console.error(USAGE);
      process.exitCode = 1;
    } else if (hasXml) {
      const result = runEliPilot({
        xmlPath: values.xml,
        normsPath: values.norms,
        portalBase: values["portal-base"],
      });
      if (values.json) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        const { summary } = result.report;
        console.log(`XML SHA-256: ${result.xmlSha256}`);
        console.log(`Work ELI:    ${result.report.workEli}`);
        console.log(`Expression:  ${result.report.expressionEli} (${result.report.expressionDate ?? "unknown"})`);
        console.log(`Articles:    ${result.articleCount} (${result.report.abbreviations.join(", ")})`);
        console.log(
          `Norms (${summary.total}): exact_paragraph=${summary.exactParagraph}, exact_absatz=${summary.exactAbsatz}, coarser_match=${summary.coarserMatch}, ambiguous=${summary.ambiguous}, unresolved=${summary.unresolved}, repealed=${summary.repealed}`,
        );
      }
    } else {
      const result = runEliPilotCorpus({
        xmlDir: values["xml-dir"],
        normsPath: values.norms,
        portalBase: values["portal-base"],
      });
      if (values.json) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        const { summary } = result.report;
        const matchedByEli = new Map(result.report.statutes.map((s) => [s.expressionEli, s]));
        console.log(`Corpus files (${result.files.length}):`);
        for (const entry of result.files) {
          const stat = matchedByEli.get(entry.expressionEli);
          const abbr = stat?.abbreviations.join(", ") ?? "";
          console.log(
            `  - ${entry.file}: ${entry.expressionEli} [${abbr}] (${entry.articleCount} articles, matched=${stat?.matchedTotal ?? 0}, sha256=${entry.sha256.slice(0, 8)}…)`,
          );
        }
        const pct = (result.report.coverageRatio * 100).toFixed(1);
        console.log(
          `Corpus norms (${result.report.resolvedTotal}/${summary.total}, ${pct}%): exact_paragraph=${summary.exactParagraph}, exact_absatz=${summary.exactAbsatz}, coarser_match=${summary.coarserMatch}, ambiguous=${summary.ambiguous}, unresolved=${summary.unresolved}, repealed=${summary.repealed}`,
        );
        const prefixes = Object.entries(result.report.unresolvedByPrefix)
          .map(([prefix, count]) => `${prefix}=${count}`)
          .join(", ");
        if (prefixes) console.log(`Unresolved by prefix: ${prefixes}`);
      }
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
