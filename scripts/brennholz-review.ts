// SPDX-License-Identifier: Apache-2.0
// Exports the local draft to stdout for Explorer and offline linked-data checks.
import { parseArgs } from "node:util";
import { releaseToJsonLd } from "@mappingthelaw/open-data";
import { releaseToRdf } from "@mappingthelaw/release-rdf";
import { toTurtle } from "@mappingthelaw/rdf";
import { reviewGraph, reviewPackage } from "../data/reviews/brennholz/graph.ts";

const { values } = parseArgs({ options: { format: { type: "string", default: "package" } } });
switch (values.format) {
  case "package": console.log(JSON.stringify(reviewPackage(), null, 2)); break;
  case "graph": console.log(JSON.stringify(reviewGraph(), null, 2)); break;
  case "jsonld": console.log(JSON.stringify(releaseToJsonLd(reviewGraph()), null, 2)); break;
  case "turtle": process.stdout.write(toTurtle(releaseToRdf(reviewGraph()))); break;
  default: throw new Error("Use --format package, graph, jsonld or turtle.");
}
