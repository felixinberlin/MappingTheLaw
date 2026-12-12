// SPDX-License-Identifier: Apache-2.0
// Offline research replay. No legal inference, vote migration or release writes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  buildCentralityReviewQueue, digestOf, isIsoDate, relationDigest, relationsAt,
  releaseToPackage, shouldAbstain, tallyRelation, triageRelatedToRelations,
} from "@mappingthelaw/core";
import { appliesAt, packageView } from "@mappingthelaw/package-view";

function read(path) {
  return JSON.parse(readFileSync(new URL("../data/" + path + ".json", import.meta.url), "utf8"));
}

export function load(version) {
  const file = name => read(`releases/${version}/${name}`);
  const concepts = file("concepts"), relations = file("relations"), norms = file("norms");
  return {
    manifest: file("manifest"), concepts, relations, norms,
    modelAssessments: file("model-assessments"), assessments: file("expert-status"),
    nodes: new Map([...concepts.map(c => ["concept:" + c.id, c]), ...norms.map(n => ["norm:" + n.key, n])]),
  };
}

function conceptSlots(graph, edge) {
  return ["s", "o"].filter(slot => {
    assert(graph.nodes.has(edge[slot]), edge[slot]);
    return edge[slot].startsWith("concept:");
  });
}

function contains(span, day) {
  return (!span.from || span.from <= day) && (!span.until || day <= span.until);
}

// An absent interval supplies no constraint for refutation. It cannot certify coverage.
export function inspect(graph, edge) {
  const spans = [], missing = [];
  if (edge.applicability.mode === "unspecified") missing.push("edge");
  else spans.push({ slot: "edge", ...edge.applicability });
  for (const slot of conceptSlots(graph, edge)) {
    const span = graph.nodes.get(edge[slot]).validity;
    if (span?.from || span?.until) spans.push({ slot, ...span });
    else missing.push(slot);
  }
  for (const { from, until } of spans) {
    if (from) assert(isIsoDate(from));
    if (until) assert(isIsoDate(until));
    if (from && until) assert(from <= until);
  }
  const lastStart = spans.filter(x => x.from).sort((a, b) => b.from.localeCompare(a.from))[0];
  const firstEnd = spans.filter(x => x.until).sort((a, b) => a.until.localeCompare(b.until))[0];
  const gap = lastStart && firstEnd && lastStart.from > firstEnd.until
    ? { earlier: firstEnd.slot, until: firstEnd.until, later: lastStart.slot, from: lastStart.from } : null;
  return { id: edge.id, s: edge.s, p: edge.p, o: edge.o, missing, gap };
}

// Enumerate feasible endpoint bindings. The edge stays on the observation day.
// A binding is a question for an editor, never a choice of applicable law.
export function bindings(graph, edge, event, observation) {
  assert(isIsoDate(observation));
  if (event != null) assert(isIsoDate(event) && event <= observation);
  const status = relationsAt({ relations: [edge] }, observation)[0].status;
  if (status !== "applies") return { status, candidates: [] };
  const roles = { event, observation };
  let candidates = [{}];
  for (const slot of conceptSlots(graph, edge)) {
    const span = graph.nodes.get(edge[slot]).validity;
    if (!(span?.from || span?.until)) return { status: "missing-period", candidates: [] };
    candidates = candidates.flatMap(candidate => Object.entries(roles)
      .filter(([, day]) => day && contains(span, day))
      .map(([role]) => ({ ...candidate, [slot]: role })));
  }
  if (!event && !candidates.length) return { status: "missing-event", candidates: [] };
  return { status: candidates.length ? "compatible" : "no-binding", candidates };
}

function datedView(graph, day, view) {
  const active = relationsAt(graph, day).filter(x => x.status === "applies").map(x => x.relation);
  assert.deepEqual(view.edges.filter(e => appliesAt(e, day)).map(e => e.taskKey).sort(),
    active.map(e => e.id).sort());
  const outside = active.filter(edge => conceptSlots(graph, edge).some(slot => {
    const span = graph.nodes.get(edge[slot]).validity;
    return span && !contains(span, day);
  }));
  const missing = active.filter(edge => conceptSlots(graph, edge).some(slot => {
    const span = graph.nodes.get(edge[slot]).validity;
    return !span?.from && !span?.until;
  }));
  return { day, active: active.length, outside: outside.length, missing: missing.length,
    both: outside.filter(e => missing.includes(e)).length, outsideIds: outside.map(e => e.id) };
}

export function temporal(graph) {
  const view = packageView(releaseToPackage(graph));
  const gaps = graph.relations.map(edge => inspect(graph, edge)).filter(x => x.gap);
  const event = "2026-06-30", observation = "2026-07-01";
  const cohort = graph.relations.filter(edge =>
    edge.evidence.some(e => e.fundstelle === "§ 65a Abs. 2 Satz 1 SGB II"));
  const pair = cohort.filter(e => e.o === "norm:sgb2_65a2");
  const witnesses = [...new Set([...gaps.map(x => x.id), ...pair.map(e => e.id)])].map(id => {
    const edge = graph.relations.find(e => e.id === id);
    return { id, before: bindings(graph, edge, event, observation),
      on: bindings(graph, edge, observation, observation), absent: bindings(graph, edge, null, observation) };
  });
  return { gaps, cohort: cohort.length, cohortGaps: gaps.filter(x => cohort.some(e => e.id === x.id)).length,
    witnesses, views: [event, observation, graph.manifest.knownAt].map(d => datedView(graph, d, view)) };
}

function voteInput(edge) {
  return { ...edge, evidence: edge.evidence.map(e => ({ ...e, quellenstand: e.quellenstand ?? "" })) };
}

// Minimal additional guard. A matching stamp alone never authorizes reuse.
export function stamp(graph, edge, roles) {
  return digestOf({ version: 1, relation: relationDigest(voteInput(edge)), roles,
    concepts: conceptSlots(graph, edge).map(slot => {
      const { id, label, definition, validity } = graph.nodes.get(edge[slot]);
      return { id, label, definition, validity };
    }) });
}

function transfer(old, next) {
  const index = graph => {
    const statuses = new Map(graph.assessments.map(a => [a.relationId, a]));
    for (const edge of graph.relations)
      assert.equal(relationDigest(voteInput(edge)), statuses.get(edge.id).relationDigest);
    return new Map(graph.relations.map(e => [e.id, e]));
  };
  const before = index(old), after = index(next);
  const stable = [...before.values()].filter(e => after.has(e.id)
    && relationDigest(voteInput(e)) === relationDigest(voteInput(after.get(e.id))));
  const changed = stable.filter(e => stamp(old, e, {}) !== stamp(next, after.get(e.id), {}));
  const byField = {};
  for (const key of ["label", "definition", "validity"]) {
    byField[key] = changed.filter(e => conceptSlots(old, e).some(slot =>
      digestOf(old.nodes.get(e[slot])[key]) !== digestOf(next.nodes.get(e[slot])[key]))).length;
  }
  return { stable: stable.length, changed: changed.length, byField };
}

export function synthetic() {
  const edge = { id: "synthetic", s: "concept:A", p: "requires", o: "concept:B",
    applicability: { mode: "atemporal" }, evidence: [{ fundstelle: "Test", quellenstand: "2026-01-01" }] };
  const graph = { nodes: new Map(["A", "B"].map(id =>
    ["concept:" + id, { id, label: id, definition: "blue", validity: null }])) };
  const experts = Object.fromEntries(["verwaltung", "wissenschaft", "anwaltschaft"]
    .map(role => [role, { id: role, role, verified: true }]));
  const votes = Object.keys(experts).map((expertId, i) => ({ order: i + 1,
    vote: { id: String(i), expertId, relationId: edge.id, relationDigest: relationDigest(edge),
      choice: "zustimmen", statement: "A requires B" } }));
  const original = stamp(graph, edge, { s: "observation" });
  graph.nodes.get(edge.s).definition = "red";
  const tally = tallyRelation(edge, votes, experts);
  return { status: tally.status, abstain: shouldAbstain(edge, tally).abstain,
    changedStamp: original !== stamp(graph, edge, { s: "observation" }) };
}

export function replay(old, next) {
  const kept = new Set(next.relations.map(e => e.id));
  const rows = old.relations;
  const models = new Map(old.modelAssessments.map(m => [m.relationId, m]));
  const dissent = rows.filter(e => models.get(e.id).reject || models.get(e.id).counterProposal);
  const datedOnly = rows.filter(e => !dissent.includes(e) && e.applicability.mode === "unspecified");
  const removed = edges => edges.filter(e => !kept.has(e.id)).length;
  const reviews = new Map(read("reviews/release-0.2.0/relations").map(x => [x.id, x.verdict]));
  const report = edges => ({ size: edges.length, removed: removed(edges),
    redundantRemoved: edges.filter(e => !kept.has(e.id) && reviews.get(e.id) === "redundant").length,
    proposed: edges.filter(e => reviews.has(e.id) && !["offen", "bestaetigt"].includes(reviews.get(e.id))).length,
    unmatched: edges.filter(e => !reviews.has(e.id)).length });
  const ranked = items => items.map(x => ({ id: x.relationId }));
  const k = dissent.length;
  const central = buildCentralityReviewQueue(old, { includeRelatedTo: true }).items;
  const sharper = triageRelatedToRelations(old).items.filter(x => x.sharperRelations.length);
  const byScore = [...rows].sort((a, b) => models.get(a.id).score - models.get(b.id).score);
  const cut = models.get(byScore[k - 1].id).score;
  const lower = rows.filter(e => models.get(e.id).score < cut);
  const tied = rows.filter(e => models.get(e.id).score === cut);
  const expected = sample => [...new Set(rows.map(e => e.p))].reduce((sum, p) => {
    const group = rows.filter(e => e.p === p);
    return sum + sample.filter(e => e.p === p).length * removed(group) / group.length;
  }, 0);
  // Same budget. Pick structurally subsumed pairs first, then draw from the remaining dissenters.
  const subsumed = new Set(sharper.map(x => x.relationId));
  const rest = dissent.filter(e => !subsumed.has(e.id));
  const extra = datedOnly.length - 21; // Roadmap F reports 29 validity disputes, 8 already in dissent.
  assert(extra >= 0 && rest.length >= k - sharper.length);
  return { total: report(rows), dissent: report(dissent), unspecifiedWithoutDissent: report(datedOnly),
    randomExpected: k * removed(rows) / rows.length, samePredicateMixExpected: expected(dissent),
    roadmapRemovalBounds: [removed(dissent) + Math.max(0, removed(datedOnly) - extra),
      removed(dissent) + Math.min(21, removed(datedOnly))],
    dissentAfterSharper: report(rest),
    hybridExpected: removed(ranked(sharper)) + (k - sharper.length) * removed(rest) / rest.length,
    central: report(ranked(central.slice(0, k))), sharper: report(ranked(sharper)),
    lowScoreExpected: removed(lower) + (k - lower.length) * removed(tied) / tied.length,
    unanimousThreePlus: report(rows.filter(e => !dissent.includes(e) && models.get(e.id).answered >= 3)) };
}

export function run() {
  const first = load("0.1.0"), second = load("0.2.0"), current = load("0.3.0");
  return { temporal: temporal(current), firstTransfer: transfer(first, second),
    secondTransfer: transfer(second, current), synthetic: synthetic(), replay: replay(first, second) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(run(), null, 2));
