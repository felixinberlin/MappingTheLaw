#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// ELI markers for a release, from official LegalDocML.de (RIS) files a person saved. Offline: no network request.
//
//   npm run eli:markers -- --release data/releases/0.2.0 --xml-dir <folder of saved RIS XML> --out <file outside the repository>
//
// Writes eli-markers.json (schemas/eli-markers.schema.json): per norm the matched element, the file's SHA-256 and
// whether the norm's quote is in that element. It never changes a release: a published release stays as it is, and a
// new release takes the markers through the release process, so this command never writes into data/releases.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { buildEliMarkers } from "../packages/eli/dist/index.js";
import { parseLegalDocMl } from "../packages/legaldocml/dist/index.js";
import { createValidators, describeErrors } from "./schema-validator.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const USAGE = "Usage: npm run eli:markers -- --release <release folder> --xml-dir <folder of saved RIS XML> --out <file>";

/** The real path, also when the file does not exist yet. */
function realPath(path) {
  return existsSync(path) || dirname(path) === path ? realpathSync(path) : join(realPath(dirname(path)), basename(path));
}

export function readXmlFolder(xmlDir) {
  const files = readdirSync(xmlDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".xml"))
    .map((entry) => entry.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  if (files.length === 0) throw new Error("The XML folder has no .xml files.");
  return files.map((name) => {
    const bytes = readFileSync(join(xmlDir, name));
    let document;
    try {
      document = parseLegalDocMl(bytes.toString("utf8"));
    } catch (error) {
      throw new Error(`${name} is not a RIS LegalDocML.de file: ${error instanceof Error ? error.message : String(error)}`);
    }
    return { document, sha256: createHash("sha256").update(bytes).digest("hex") };
  });
}

export function eliMarkersForRelease(releaseDir, xmlDir) {
  const manifest = JSON.parse(readFileSync(join(releaseDir, "manifest.json"), "utf8"));
  const norms = JSON.parse(readFileSync(join(releaseDir, "norms.json"), "utf8"));
  const inputs = norms.map(({ key, fundstelle, quote }) => ({ key, fundstelle, ...(quote ? { quote } : {}) }));
  const markers = buildEliMarkers(manifest.release, inputs, readXmlFolder(xmlDir));
  const validate = createValidators(join(ROOT, "schemas"))("eli-markers");
  if (!validate(markers)) throw new Error(`The markers do not match their schema: ${describeErrors(validate.errors).slice(0, 3).join("; ")}`);
  return markers;
}

function main() {
  const { values } = parseArgs({ options: { release: { type: "string" }, "xml-dir": { type: "string" }, out: { type: "string" } } });
  if (!values.release || !values["xml-dir"] || !values.out) throw new Error(USAGE);
  const out = realPath(resolve(values.out));
  const releases = realPath(join(ROOT, "data", "releases"));
  if (`${out}${sep}`.startsWith(`${releases}${sep}`)) {
    throw new Error("A published release never changes: the markers must not be written into data/releases.");
  }
  const markers = eliMarkersForRelease(resolve(values.release), resolve(values["xml-dir"]));
  writeFileSync(out, `${JSON.stringify(markers, null, 2)}\n`);
  const s = markers.summary;
  for (const source of markers.sources) console.log(`${source.abbreviations.join(", ")}: ${source.expressionEli} (${source.articles} articles, sha256 ${source.sha256.slice(0, 12)}…)`);
  console.log(`Norms ${s.norms}: exact_paragraph ${s.exactParagraph}, exact_absatz ${s.exactAbsatz}, coarser_match ${s.coarserMatch}, ambiguous ${s.ambiguous}, unresolved ${s.unresolved}`);
  console.log(`Quotes: found ${s.quoteFound}, not_found ${s.quoteNotFound}, not_checked ${s.quoteNotChecked}`);
  const look = markers.markers.filter((m) => m.quote === "not_found").map((m) => m.key);
  if (look.length) console.log(`A person should look at: ${look.join(", ")}`);
  console.log(`→ ${out}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
