// SPDX-License-Identifier: Apache-2.0
import { jcsJson, sha256Hex } from '../trust/hash.js';

export interface VoteCitation {
  normKey?: string;
  fundstelle: string;
  quellenstand: string;
  note?: string;
}

export interface VoteRelation {
  id: string;
  s: string;
  p: string;
  o: string;
  applicability: {
    mode: string;
    from?: string | null;
    until?: string | null;
  };
  scope?: string;
  evidence: readonly VoteCitation[];
}

/** Fingerprint the proposition and the exact source references that an expert sees. */
export function relationDigest(relation: VoteRelation): string {
  const { s, p, o, applicability: { mode, from, until }, scope, evidence } = relation;
  const canonical = jcsJson({
    s,
    p,
    o,
    applicability: {
      mode,
      ...(from === undefined ? {} : { from }),
      ...(until === undefined ? {} : { until }),
    },
    ...(scope === undefined ? {} : { scope }),
    evidence: evidence.map(({ fundstelle, quellenstand }) => ({ fundstelle, quellenstand })),
  });
  return 'sha256:' + sha256Hex(canonical);
}
