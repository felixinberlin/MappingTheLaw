// SPDX-License-Identifier: Apache-2.0
// SEM-08F: a changed source traced through typed edges. Synthetic graph only; no real relation or law text is used.
// Each case names the rule it guards: declared direction only, cycles end, unknowns are labelled and never guessed,
// an unaffected branch stays out, and a legal date before the change is not sent to review.
import { describe, expect, it } from 'vitest';
import {
  REVIEW_PROPAGATION, explainImpact, foldLedger, reviewNeededOn, sealRecord, traceSourceChanges, validateLedger,
  type DriftImpactInput, type ImpactConcept, type PredicateDefinition, type RelationApplicability, type RelationAssertion, type RelationReferences, type TrustRecord, type TrustRecordBody,
} from '../src/index.js';
import voted from './fixtures/predicates.json' with { type: 'json' };
import reviewerOnly from './fixtures/predicates-reviewer.json' with { type: 'json' };

const predicates = [...voted.predicates, ...reviewerOnly.predicates] as PredicateDefinition[];
const D1 = 'a'.repeat(64);
const IDS = ['A', 'B', 'C', 'D', 'E', 'F', 'OLD', 'TWIN1', 'TWIN2'];
const refs: RelationReferences = { concepts: new Set(IDS), norms: new Set(['norm_x', 'norm_y']), sources: new Set(['SRC_X', 'SRC_Y', 'SRC_PLAIN']) };
const ATEMPORAL: RelationApplicability = { mode: 'atemporal', from: null, until: null };
const FROM_JULY: RelationApplicability = { mode: 'open_ended', from: '2026-07-01', until: null };
const UNKNOWN: RelationApplicability = { mode: 'unspecified', from: null, until: null };

const base = (recordedAt: string, role: 'maintainer' | 'reviewer' | 'automation', ref: string) => ({ format: 'trust-record-v1' as const, recordedAt, actor: { role, ref } });
const admission = sealRecord({ ...base('2026-09-01', 'maintainer', 'maintainer'), kind: 'reviewer_admission', reviewerId: 'rev-a', qualification: 'Fachanwältin für Sozialrecht', scopes: ['relations'], validFrom: '2026-09-01', validUntil: null } as TrustRecordBody);
type Sealed = RelationAssertion & { id: string };
/** An edge between two nodes ("norm_x" is a norm, everything else a concept); it pins SRC_PLAIN unless told otherwise. */
const edge = (subject: string, predicate: string, object: string, extra: Record<string, unknown> = {}) => sealRecord({
  ...base('2026-10-01', 'automation', 'research-agent'), kind: 'relation_assertion', subject: { kind: 'concept', id: subject }, predicate,
  object: { kind: object.startsWith('norm_') ? 'norm' : 'concept', id: object }, applicability: ATEMPORAL, jurisdiction: 'DE',
  sources: [{ sourceId: 'SRC_PLAIN', contentDigest: D1 }], rationale: 'Synthetisch.', supersedes: [], ...extra,
} as TrustRecordBody) as Sealed;
const endorse = (target: TrustRecord) => sealRecord({ ...base('2026-10-20', 'reviewer', 'rev-a'), kind: 'relation_review', assertion: target.id, verdict: 'endorse', rationale: 'Geprüft.', supersedes: [] } as TrustRecordBody);
const concept = (id: string, extra: Partial<ImpactConcept> = {}): ImpactConcept => ({ id, rawConceptId: `raw.${id}`, relatedConcepts: [], ...extra });

/** Reviewed edges, then the trace of SRC_X changing for dates from 1 July 2026 (the norm_x text), unless overridden. */
function trace(reviewed: Sealed[], options: Partial<DriftImpactInput> & { proposals?: Sealed[] } = {}) {
  const { proposals = [], ...rest } = options;
  const records = [admission, ...reviewed, ...reviewed.map(endorse), ...proposals] as TrustRecord[];
  expect(validateLedger(records)).toEqual([]);
  return traceSourceChanges({
    state: foldLedger(records, '2026-10-31'), predicates, references: refs, currentDigest: () => D1,
    changes: [{ sourceId: 'SRC_X', period: FROM_JULY }], concepts: IDS.map(id => concept(id)), claimMappings: [],
    normOfSource: id => (id === 'SRC_X' ? 'norm_x' : id === 'SRC_Y' ? 'norm_y' : undefined), ...rest,
  });
}
const selected = (report: ReturnType<typeof trace>) => report.items.map(item => `${item.kind}:${item.id}@${item.depth}`);
const item = (report: ReturnType<typeof trace>, id: string) => report.items.find(entry => entry.id === id)!;

describe('the propagation table', () => {
  it('declares every predicate of both registries, and nothing else', () => {
    expect(Object.keys(REVIEW_PROPAGATION).sort()).toEqual(predicates.map(predicate => predicate.id).sort());
  });

  it('never lets a weak association carry a review need', () => {
    expect(REVIEW_PROPAGATION.related_to.carries).toBe('none');
    expect(REVIEW_PROPAGATION.close_match.carries).toBe('none');
  });
});

describe('tracing a changed source', () => {
  // norm_x ← A ← B ← C by governed_by and requires; D hangs on B by related_to; E is governed by another norm.
  const chain = [edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A'), edge('C', 'requires', 'B'), edge('B', 'related_to', 'D'), edge('E', 'governed_by', 'norm_y'), edge('E', 'requires', 'F')];

  it('follows A → B → C along declared predicates and leaves the other branch alone', () => {
    const report = trace(chain);
    expect(selected(report)).toEqual(['norm:norm_x@0', 'concept:A@1', 'concept:B@2', 'concept:C@3']);
    // D is reachable only across related_to; E and F rest on a source that did not change.
    expect(report.notFollowed).toEqual([{ from: 'concept:B', to: 'concept:D', reason: 'NON_PROPAGATING_PREDICATE', edge: chain[3].id, predicate: 'related_to' }]);
    expect(report.complete).toBe(true);
  });

  it('carries only in the declared direction: what A requires is not re-read because A changed', () => {
    const report = trace([edge('A', 'governed_by', 'norm_x'), edge('A', 'requires', 'B')]);
    expect(selected(report)).toEqual(['norm:norm_x@0', 'concept:A@1']);
    expect(report.notFollowed.map(entry => [entry.to, entry.reason])).toEqual([['concept:B', 'AGAINST_DIRECTION']]);
  });

  it('ends on a cycle, each node once at its shortest distance', () => {
    const report = trace([edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A'), edge('C', 'requires', 'B'), edge('A', 'requires', 'C'), edge('TWIN1', 'exact_match', 'TWIN2'), edge('TWIN1', 'requires', 'C')]);
    expect(selected(report)).toEqual(['norm:norm_x@0', 'concept:A@1', 'concept:B@2', 'concept:C@3']);
    // The way back into A is recorded as a second reason, not as a new item; TWIN1 lies beyond the depth limit.
    expect(item(report, 'A').reasons.map(reason => [reason.from, reason.depth])).toEqual([['norm:norm_x', 1]]);
    expect(report.notFollowed.filter(entry => entry.reason === 'DEPTH_LIMIT').map(entry => entry.to).sort()).toEqual(['concept:A', 'concept:TWIN1']);
    expect(report.complete).toBe(false);
    // With room to go round, the cycle still terminates and the symmetric twin is reached once.
    const wide = trace([edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A'), edge('C', 'requires', 'B'), edge('A', 'requires', 'C'), edge('TWIN1', 'exact_match', 'TWIN2'), edge('TWIN1', 'requires', 'C')], { maxDepth: 6 });
    expect(selected(wide)).toEqual(['norm:norm_x@0', 'concept:A@1', 'concept:B@2', 'concept:C@3', 'concept:TWIN1@4', 'concept:TWIN2@5']);
    expect(item(wide, 'A').reasons.map(reason => [reason.from, reason.depth])).toEqual([['norm:norm_x', 1], ['concept:C', 4]]);
    expect(wide.complete).toBe(true);
  });

  it('marks an edge that pins the source and hands the need to the dependent end only', () => {
    const pinned = edge('B', 'requires', 'A', { sources: [{ sourceId: 'SRC_X', contentDigest: D1 }] });
    const weak = edge('C', 'related_to', 'D', { sources: [{ sourceId: 'SRC_X', contentDigest: D1 }] });
    // The registry already holds the new text: the reviews no longer count, yet the edge was endorsed before the change.
    const report = trace([pinned, weak], { currentDigest: id => (id === 'SRC_X' ? 'b'.repeat(64) : D1), normOfSource: () => undefined });
    expect(selected(report).sort()).toEqual([`edge:${pinned.id}@0`, `edge:${weak.id}@0`, 'concept:B@1'].sort());
    expect(item(report, pinned.id).statement).toBe('concept:B requires concept:A');
    expect(report.notFollowed.map(entry => [entry.to, entry.reason]).sort()).toEqual([['concept:A', 'AGAINST_DIRECTION'], ['concept:A', 'AGAINST_DIRECTION'], ['concept:C', 'NON_PROPAGATING_PREDICATE'], ['concept:D', 'NON_PROPAGATING_PREDICATE']]);
    // A is refused twice, each time explained: once from the pinned edge, once from B.
    expect(report.notFollowed.filter(entry => entry.to === 'concept:A').map(entry => entry.from.slice(0, 5)).sort()).toEqual(['conce', 'edge:']);
  });

  it('starts at every concept whose claim is mapped to the source', () => {
    const report = trace([edge('B', 'part_of', 'C')], { claimMappings: [{ conceptId: 'B', sourceId: 'SRC_X' }, { conceptId: 'F', sourceId: 'SRC_Y' }], normOfSource: () => undefined });
    expect(selected(report)).toEqual(['concept:B@0', 'concept:C@1']);
    expect(item(report, 'B').reasons[0]).toMatchObject({ cause: 'CLAIM_RESTS_ON_SOURCE', sourceId: 'SRC_X' });
  });
});

describe('ambiguous and unknown links', () => {
  it('does not follow a proposal unless asked, and then labels it', () => {
    const proposal = edge('B', 'requires', 'A');
    const reviewed = [edge('A', 'governed_by', 'norm_x')];
    const strict = trace(reviewed, { proposals: [proposal] });
    expect(selected(strict)).toEqual(['norm:norm_x@0', 'concept:A@1']);
    expect(strict.notFollowed).toMatchObject([{ to: 'concept:B', reason: 'UNREVIEWED_EDGE' }]);
    const wide = trace(reviewed, { proposals: [proposal], includeUnreviewed: true });
    expect(item(wide, 'B').reasons[0].uncertain).toEqual(['EDGE_UNREVIEWED']);
    expect(reviewNeededOn(item(wide, 'B'), '2026-08-01')).toBe('unknown');
  });

  it('follows an edge without a recorded period as unknown, never as always or never', () => {
    const report = trace([edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A', { applicability: UNKNOWN })]);
    expect(item(report, 'B').reasons[0]).toMatchObject({ uncertain: ['EDGE_APPLICABILITY_UNKNOWN'], period: { from: '2026-07-01', until: null } });
    expect(reviewNeededOn(item(report, 'A'), '2026-08-01')).toBe('yes');
    expect(reviewNeededOn(item(report, 'B'), '2026-08-01')).toBe('unknown');
  });

  it('never resolves an ambiguous or unresolved untyped link, and says the list is not exhaustive', () => {
    const concepts = [concept('A', { relatedConcepts: ['raw.shared', 'GHOST'] }), concept('B', { relatedConcepts: ['A'] }), concept('C', { rawConceptId: 'raw.shared' }), concept('D', { rawConceptId: 'raw.shared' }), ...['E', 'F', 'OLD', 'TWIN1', 'TWIN2'].map(id => concept(id))];
    const report = trace([edge('A', 'governed_by', 'norm_x')], { concepts });
    expect(selected(report)).toEqual(['norm:norm_x@0', 'concept:A@1']);
    expect(report.notFollowed).toEqual([
      { from: 'concept:A', to: 'concept:B', reason: 'UNTYPED_LINK' },
      { from: 'concept:A', to: 'raw:GHOST', reason: 'UNRESOLVED_LINK' },
      { from: 'concept:A', to: 'raw:raw.shared', reason: 'AMBIGUOUS_LINK' },
    ]);
    expect(report.complete).toBe(false);
  });

  it('reports an undeclared predicate and an unknown source instead of guessing', () => {
    const rules = { governed_by: REVIEW_PROPAGATION.governed_by };
    const report = trace([edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A')], { rules, changes: [{ sourceId: 'SRC_X', period: FROM_JULY }, { sourceId: 'SRC_NOWHERE', period: UNKNOWN }] });
    expect(selected(report)).toEqual(['norm:norm_x@0', 'concept:A@1']);
    expect(report.notFollowed).toMatchObject([{ to: 'concept:B', reason: 'UNDECLARED_PREDICATE' }]);
    expect(report.unknownSources).toEqual(['SRC_NOWHERE']);
    expect(report.complete).toBe(false);
  });
});

describe('legal dates', () => {
  const chain = [edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A')];

  it('does not send an older letter to review when the change applies from a later day', () => {
    const report = trace(chain);
    for (const id of ['A', 'B']) {
      expect(reviewNeededOn(item(report, id), '2025-03-14')).toBe('no');
      expect(reviewNeededOn(item(report, id), '2026-06-30')).toBe('no');
      expect(reviewNeededOn(item(report, id), '2026-07-01')).toBe('yes');
    }
  });

  it('answers unknown for the older letter while nobody recorded from when the change applies', () => {
    const report = trace(chain, { changes: [{ sourceId: 'SRC_X', period: UNKNOWN }] });
    expect(item(report, 'B').reasons[0]).toMatchObject({ uncertain: ['CHANGE_DATE_UNKNOWN'], period: { from: null, until: null } });
    expect(reviewNeededOn(item(report, 'B'), '2025-03-14')).toBe('unknown');
  });

  it('includes the older letter when the recorded excerpt itself was corrected', () => {
    const report = trace(chain, { changes: [{ sourceId: 'SRC_X', period: ATEMPORAL }] });
    expect(reviewNeededOn(item(report, 'B'), '2025-03-14')).toBe('yes');
  });

  it('clips to the period of the carrying edge and of the concept, and stops where they end before the change', () => {
    const bounded = { mode: 'bounded' as const, from: '2026-01-01', until: '2026-09-30' };
    const ended = { mode: 'bounded' as const, from: '2024-01-01', until: '2025-12-31' };
    const edges = [edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A', { applicability: bounded }), edge('C', 'requires', 'A', { applicability: ended }), edge('OLD', 'requires', 'A')];
    const concepts = IDS.map(id => concept(id, id === 'OLD' ? { temporalValidity: { effectiveFrom: '2023-01-01', effectiveUntil: '2026-06-30' } } : {}));
    const report = trace(edges, { concepts });
    expect(item(report, 'B').reasons[0].period).toEqual({ from: '2026-07-01', until: '2026-09-30' });
    expect(reviewNeededOn(item(report, 'B'), '2026-10-01')).toBe('no');
    expect(report.notFollowed.map(entry => [entry.to, entry.reason])).toEqual([['concept:C', 'OUTSIDE_EDGE_PERIOD'], ['concept:OLD', 'TARGET_NOT_IN_FORCE']]);
  });

  it('re-pins an edge about an ended period without selecting any legal date or neighbour', () => {
    const old = edge('B', 'requires', 'A', { applicability: { mode: 'bounded', from: '2024-01-01', until: '2025-12-31' }, sources: [{ sourceId: 'SRC_X', contentDigest: D1 }] });
    const report = trace([old], { normOfSource: () => undefined });
    expect(selected(report)).toEqual([`edge:${old.id}@0`]);
    expect(item(report, old.id).reasons[0].period).toBeNull();
    expect(reviewNeededOn(item(report, old.id), '2025-03-14')).toBe('no');
  });

  it('reproduces what was known earlier: an edge recorded later does not exist yet', () => {
    const records = [admission, ...chain, ...chain.map(endorse)] as TrustRecord[];
    const early = traceSourceChanges({ state: foldLedger(records, '2026-10-10'), predicates, references: refs, currentDigest: () => D1, changes: [{ sourceId: 'SRC_X', period: FROM_JULY }], concepts: IDS.map(id => concept(id)), claimMappings: [], normOfSource: () => 'norm_x' });
    // On 10 October the edges were proposals (endorsed on the 20th), so nothing was carried.
    expect(selected(early)).toEqual(['norm:norm_x@0']);
  });
});

describe('explaining the list', () => {
  it('gives every selected item at least one reason that leads back to a changed source', () => {
    const report = trace([edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A', { applicability: UNKNOWN }), edge('C', 'requires', 'B')], { changes: [{ sourceId: 'SRC_X', period: FROM_JULY }] });
    const keys = new Set(report.items.map(entry => `${entry.kind}:${entry.id}`));
    for (const entry of report.items) {
      expect(entry.reasons.length).toBeGreaterThan(0);
      for (const reason of entry.reasons) {
        expect(reason.sourceId).toBe('SRC_X');
        if (reason.cause === 'CARRIED_BY_EDGE') expect(keys.has(reason.from!)).toBe(true);
      }
      expect(explainImpact(entry)).toHaveLength(entry.reasons.length);
    }
    expect(explainImpact(item(report, 'norm_x'))).toEqual(['SRC_X is the recorded text of this norm; dates from 2026-07-01 (step 0)']);
    expect(explainImpact(item(report, 'B'))[0]).toMatch(/^concept:A is under review and requires \([0-9a-f]{12}\) carries that here: the subject depends on the object as a precondition; changed source SRC_X; dates from 2026-07-01; uncertain: the relation has no recorded period \(step 2\)$/);
    // Uncertainty travels: C is reached through the edge without a period.
    expect(item(report, 'C').reasons[0].uncertain).toEqual(['EDGE_APPLICABILITY_UNKNOWN']);
  });

  it('gives the same report for any order of records and concepts', () => {
    const edges = [edge('A', 'governed_by', 'norm_x'), edge('B', 'requires', 'A'), edge('C', 'part_of', 'B'), edge('B', 'broader_than', 'D')];
    const forward = trace(edges);
    const backward = trace([...edges].reverse(), { concepts: [...IDS].reverse().map(id => concept(id)) });
    expect(backward).toEqual(forward);
  });
});

// Same predicate, norm and relation period. A transition may refer to a concept from the preceding period.
// "complete" describes the single-date traversal only. See docs/notes/review-transfer.md.
it('counts a simultaneous trace as complete even when a transition needs an earlier event date', () => {
  const edges = ['OLD', 'A'].map(id => edge(id, 'governed_by', 'norm_x', { applicability: FROM_JULY }));
  const concepts = IDS.map(id => concept(id, {
    temporalValidity: id === 'OLD'
      ? { effectiveFrom: '2023-01-01', effectiveUntil: '2026-06-30' }
      : { effectiveFrom: '2026-07-01', effectiveUntil: null },
  }));
  const report = trace(edges, { concepts });
  expect(selected(report)).toEqual(['norm:norm_x@0', 'concept:A@1']);
  expect(report.notFollowed).toMatchObject([{ to: 'concept:OLD', reason: 'TARGET_NOT_IN_FORCE' }]);
  expect(report.complete).toBe(true);
});
