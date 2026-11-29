#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Offline ELI pilot CLI: matches release norms against a locally saved LegalDocML.de 1.9 XML file.
// Makes zero network requests and never modifies release files.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { resolveNormsFromLegalDocMl } from "../packages/eli/dist/index.js";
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

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { values } = parseArgs({
      options: {
        xml: { type: "string" },
        norms: { type: "string", default: DEFAULT_NORMS },
        "portal-base": { type: "string" },
        json: { type: "boolean", default: false },
      },
    });
    if (!values.xml) {
      console.error("Usage: node scripts/eli-pilot.mjs --xml <path-to-xml> [--norms path] [--portal-base https://...] [--json]");
      process.exitCode = 1;
    } else {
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
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
