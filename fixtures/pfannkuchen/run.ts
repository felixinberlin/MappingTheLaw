// SPDX-License-Identifier: Apache-2.0
// npm run --silent example:skos              Turtle, warnings on stderr
// npm run --silent example:skos -- ntriples  N-Triples
import { toNTriples, toTurtle } from "@mappingthelaw/rdf";
import { checkSkos, skosToGraph } from "@mappingthelaw/skos";
import { pfannkuchen } from "./vocabulary.ts";

for (const { level, code, concepts } of checkSkos(pfannkuchen)) console.error(`${level}: ${code} (concepts ${concepts.join(", ")})`);
const write = process.argv[2] === "ntriples" ? toNTriples : toTurtle;
process.stdout.write(write(skosToGraph(pfannkuchen)));
