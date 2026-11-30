// SPDX-License-Identifier: Apache-2.0
import { exportSssomTsv } from "@mappingthelaw/term-links";
import { renderProvenance } from "../../scripts/prov-turtle.mjs";
import { mappings, scenarios } from "./fixture.ts";

export function standardsExports() {
  const votes = scenarios[3].votes.map(({ vote, order }) => ({ ...vote, sequence: order }));
  const origins = new Map(votes.map(vote => [
    vote.id, { synthetic: true as const, time: `2026-11-29T10:00:0${vote.sequence}.000Z` },
  ]));
  return {
    provenance: renderProvenance(votes, [], origins),
    mappingsTsv: exportSssomTsv(mappings),
  };
}
