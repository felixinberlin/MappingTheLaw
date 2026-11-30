// SPDX-License-Identifier: Apache-2.0
import { releaseToJsonLd, type ExportRelease } from "@mappingthelaw/open-data";
import { jsonLdToGraph, type RdfGraph } from "@mappingthelaw/rdf";

/** The same graph as the JSON-LD export: qualified statements with their status, no plain facts. */
export function releaseToRdf(release: ExportRelease): RdfGraph {
  return jsonLdToGraph(releaseToJsonLd(release));
}
