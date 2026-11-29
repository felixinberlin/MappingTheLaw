// SPDX-License-Identifier: Apache-2.0
// A relation of a graph package in the form a release gives it. Votes, digests
// and links all use this one function, so they always mean the same relation.
import type { PackageRelation } from "../graphPackage/index.js";
import { releaseRelationId, type VoteRelation } from "./relationDigest.js";

/** The applicability as a release writes it (see scripts/build-release.mjs). */
function releaseApplicability(a: PackageRelation["applicability"]): VoteRelation["applicability"] {
  if (a.mode === "open_ended" && a.from) return { mode: "open_ended", from: a.from };
  if (a.mode === "bounded" && a.from && a.until) return { mode: "bounded", from: a.from, until: a.until };
  if (a.mode === "atemporal") return { mode: "atemporal" };
  return { mode: "unspecified" };
}

/** The relation in its release form: endpoints "concept:…", citations as the release keeps them. */
export function releaseForm(rel: PackageRelation): VoteRelation {
  const s = rel.s.includes(":") ? rel.s : `concept:${rel.s}`;
  const o = rel.o.includes(":") ? rel.o : `concept:${rel.o}`;
  return {
    id: rel.id.startsWith("rel:sha256:") ? rel.id : releaseRelationId(s, rel.p, o),
    s,
    p: rel.p,
    o,
    applicability: releaseApplicability(rel.applicability),
    evidence: (rel.evidence ?? []).map((e) => ({ fundstelle: e.fundstelle, quellenstand: e.quellenstand ?? "" })),
  };
}
