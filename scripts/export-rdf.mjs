// SPDX-License-Identifier: Apache-2.0
import { parseArgs } from "node:util";
import { toNTriples, toTurtle } from "@mappingthelaw/rdf";
import { releaseToRdf, vocabularyGraph } from "@mappingthelaw/release-rdf";
import { readExportRelease } from "./read-export-release.ts";

const usage = "Usage: npm run --silent export:rdf -- <public-release-folder> [--format turtle|ntriples]\n       npm run --silent export:rdf -- --vocabulary [--format turtle|ntriples]";
try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { format: { type: "string", default: "turtle" }, vocabulary: { type: "boolean", default: false } },
  });
  const write = new Map([["turtle", toTurtle], ["ntriples", toNTriples]]).get(values.format);
  if (!write || positionals.length !== (values.vocabulary ? 0 : 1)) throw new Error(usage);
  process.stdout.write(write(values.vocabulary ? vocabularyGraph() : releaseToRdf(readExportRelease(positionals[0]))));
} catch (error) {
  console.error(error instanceof Error ? error.message : "RDF export failed.");
  process.exitCode = 1;
}
