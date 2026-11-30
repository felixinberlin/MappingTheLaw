// SPDX-License-Identifier: Apache-2.0
import { parseArgs } from "node:util";
import { releaseToJsonLd } from "@mappingthelaw/open-data";
import { releaseToSchemaOrg } from "@mappingthelaw/schema-org";
import { readExportRelease } from "./read-export-release.ts";

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { "release-url": { type: "string" }, "download-url": { type: "string" } },
  });
  if (positionals.length !== 1 || Boolean(values["release-url"]) !== Boolean(values["download-url"])) {
    throw new Error("Usage: npm run export:jsonld -- <public-release-folder> [--release-url <https-url> --download-url <https-url>]");
  }
  const release = readExportRelease(positionals[0]);
  const document = values["release-url"]
    ? releaseToSchemaOrg(release, { releaseUrl: values["release-url"], downloadUrl: values["download-url"] })
    : releaseToJsonLd(release);
  process.stdout.write(JSON.stringify(document, null, 2) + "\n");
} catch (error) {
  console.error(error instanceof Error ? error.message : "JSON-LD export failed.");
  process.exitCode = 1;
}
