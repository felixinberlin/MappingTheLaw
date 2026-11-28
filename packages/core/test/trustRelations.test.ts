// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// SEM-08B: typed relations on the trust ledger. The first four cases are the defects found in PR #35's separate
// registry, kept here as regressions.
import { describe, expect, it } from 'vitest';
import { foldLedger, queryRelations, relationState, sealRecord, validateLedger, validateRelations, type PredicateDefinition, type RelationAssertion, type RelationReferences, type TrustRecord, type TrustRecordBody } from '../src/index.js';
import registry from './fixtures/predicates.json' with { type: 'json' };

const predicates = registry.predicates as PredicateDefinition[];
const refs: RelationReferences = { concepts: new Set(['A', 'B', 'C', 'D']), norms: new Set(['sgb2_32']), sources: new Set(['SRC_X', 'SRC_Y']) };
const D1 = 'a'.repeat(64), D2 = 'b'.repeat(64);
const digests = new Map([['SRC_X', D1], ['SRC_Y', D1]]);
const current = (id: string) => digests.get(id);
const base = (recordedAt: string, role: 'maintainer' | 'reviewer' | 'automation', ref: string) => ({ format: 'trust-record-v1' as const, recordedAt, actor: { role, ref } });
const admit = (reviewerId: string, recordedAt = '2026-09-01') => sealRecord({ ...base(recordedAt, 'maintainer', 'maintainer'), kind: 'reviewer_admission', reviewerId, qualification: 'Fachanwältin für Sozialrecht', scopes: ['relations'], validFrom: recordedAt, validUntil: null } as TrustRecordBody);
const assert = (subject: string, predicate: string, object: string, extra: Record<string, unknown> = {}, recordedAt = '2026-10-01') => sealRecord({
  ...base(recordedAt, 'automation', 'research-agent'), kind: 'relation_assertion', subject: { kind: 'concept', id: subject }, predicate, object: { kind: 'concept', id: object },
  applicability: { mode: 'atemporal', from: null, until: null }, jurisdiction: 'DE', sources: [{ sourceId: 'SRC_X', contentDigest: D1 }], rationale: 'Synthetisch.', supersedes: [], ...extra,
} as TrustRecordBody) as RelationAssertion & { id: string };
const review = (assertion: TrustRecord, reviewer: string, verdict: 'endorse' | 'reject' | 'needs_changes', recordedAt = '2026-10-20', extra: Record<string, unknown> = {}) => sealRecord({ ...base(recordedAt, 'reviewer', reviewer), kind: 'relation_review', assertion: assertion.id, verdict, rationale: 'Geprüft.', supersedes: [], ...extra } as TrustRecordBody);
const fromA = (records: TrustRecord[], knownAt = '2026-10-31', options: Record<string, unknown> = {}) => {
  expect(validateLedger(records)).toEqual([]);
  return queryRelations(foldLedger(records, knownAt), predicates, refs, current, { node: { kind: 'concept', id: 'A' }, ...options });
};

describe('regressions from PR #35', () => {
  it('a proposal later reviewed was a proposal for anyone asking about the time before the review', () => {
    const edge = assert('A', 'related_to', 'B');
    const records = [admit('rev-a'), edge, review(edge, 'rev-a', 'endorse', '2026-10-20')];
    expect(fromA(records, '2026-10-10', { includeUnreviewed: true }).matches.map(m => m.status)).toEqual(['PROPOSED']);
    expect(fromA(records, '2026-10-10').matches).toEqual([]);
    expect(fromA(records, '2026-10-21').matches.map(m => m.status)).toEqual(['REVIEWED']);
  });

  it('nobody reviews by naming themselves: a reviewer must be admitted for relations on that day', () => {
    const edge = assert('A', 'related_to', 'B');
    expect(validateLedger([edge, review(edge, 'me-myself', 'endorse')]).map(p => p.problem)).toEqual(['me-myself was not an admitted reviewer for relations on 2026-10-20']);
    // Admitted then, withdrawn later: the review stops counting from the withdrawal on.
    const admission = admit('rev-a');
    const withdrawn = [admission, edge, review(edge, 'rev-a', 'endorse'), sealRecord({ ...base('2026-10-25', 'maintainer', 'maintainer'), kind: 'revocation', target: admission.id, reason: 'Zulassung zurückgezogen.' } as TrustRecordBody)];
    expect(fromA(withdrawn, '2026-10-24').matches.map(m => m.status)).toEqual(['REVIEWED']);
    expect(fromA(withdrawn, '2026-10-26', { includeUnreviewed: true }).matches.map(m => m.status)).toEqual(['PROPOSED']);
  });

  it('a symmetric edge is one fact in either direction, a directed one is not', () => {
    const twice = [assert('A', 'related_to', 'B'), assert('B', 'related_to', 'A', {}, '2026-10-02')];
    expect(validateRelations(twice, predicates, refs).map(p => p.problem)).toEqual([`asserts the same edge as ${twice[0].id}; supersede or revoke one of them`]);
    expect(validateRelations([assert('A', 'requires', 'B'), assert('B', 'requires', 'A', {}, '2026-10-02')], predicates, refs)).toEqual([]);
    // Superseding the first one is the way to restate it.
    const restated = [twice[0], assert('B', 'related_to', 'A', { supersedes: [twice[0].id] }, '2026-10-02')];
    expect(validateRelations(restated, predicates, refs)).toEqual([]);
  });

  it('an invalid edge elsewhere is left out and listed, and does not hide valid ones', () => {
    const good = assert('A', 'related_to', 'B');
    const bad = assert('C', 'related_to', 'NOPE', {}, '2026-10-02');
    const result = fromA([good, bad], '2026-10-31', { includeUnreviewed: true });
    expect(result.matches.map(m => m.id)).toEqual([good.id]);
    expect(result.skipped).toEqual([{ record: bad.id, problem: 'unknown concept NOPE (canonical ids only)' }]);
  });
});

describe('typed relations', () => {
  it('check predicates, endpoint kinds, ids and sources, and refuse self-links and inconsistent dates', () => {
    expect(validateRelations([assert('A', 'is_like', 'B')], predicates, refs).map(p => p.problem)).toEqual(['unknown predicate is_like']);
    const norm = assert('A', 'governed_by', 'B', { object: { kind: 'norm', id: 'sgb2_32' } });
    expect(validateRelations([norm], predicates, refs)).toEqual([]);
    expect(validateRelations([assert('A', 'related_to', 'B', { object: { kind: 'norm', id: 'sgb2_32' } })], predicates, refs).map(p => p.problem)).toEqual(['related_to does not take a norm as object']);
    expect(validateRelations([assert('A', 'related_to', 'B', { sources: [{ sourceId: 'SRC_Z', contentDigest: D1 }] })], predicates, refs).map(p => p.problem)).toEqual(['unknown source SRC_Z']);
    expect(() => assert('A', 'related_to', 'A')).toThrow(/cannot point to itself/);
    expect(() => assert('A', 'related_to', 'B', { applicability: { mode: 'unspecified', from: '2026-01-01', until: null } })).toThrow(/unspecified applicability has no dates/);
    expect(() => assert('A', 'related_to', 'B', { applicability: { mode: 'bounded', from: '2026-12-31', until: '2026-01-01' } })).toThrow(/bounded applicability needs from ≤ until/);
    expect(predicates.some(p => p.id === 'contradicts' || p.id === 'supported_by')).toBe(false);
  });

  it('apply only on dates they cover; an unspecified time is unknown, never always', () => {
    const records = [
      assert('A', 'related_to', 'B', { applicability: { mode: 'unspecified', from: null, until: null } }),
      assert('A', 'requires', 'C', { applicability: { mode: 'bounded', from: '2026-07-01', until: '2026-12-31' } }),
      assert('A', 'triggers', 'D', { applicability: { mode: 'open_ended', from: '2026-07-01', until: null } }),
    ];
    const on = (validAt?: string) => fromA(records, '2026-10-31', { includeUnreviewed: true, validAt }).matches.map(m => m.predicate);
    expect(on()).toEqual(['related_to', 'requires', 'triggers']);
    expect(on('2026-08-01')).toEqual(['requires', 'triggers']);
    expect(on('2027-01-01')).toEqual(['triggers']);
    expect(on('2026-06-30')).toEqual([]);
  });

  it('count each reviewer once, let an objection outweigh, and support a four-eyes rule', () => {
    const edge = assert('A', 'related_to', 'B');
    const records = [admit('rev-a'), admit('rev-b'), edge, review(edge, 'rev-a', 'endorse')];
    const state = (extra: TrustRecord[], min = 1) => relationState(edge, foldLedger([...records, ...extra], '2026-10-31'), current, min).status;
    expect(state([])).toBe('REVIEWED');
    expect(state([], 2)).toBe('PROPOSED');
    expect(state([review(edge, 'rev-b', 'endorse', '2026-10-21')], 2)).toBe('REVIEWED');
    expect(state([review(edge, 'rev-b', 'reject', '2026-10-21')])).toBe('REJECTED');
    expect(state([review(edge, 'rev-b', 'needs_changes', '2026-10-21')])).toBe('CHANGES_REQUESTED');
    expect(fromA([...records, review(edge, 'rev-b', 'reject', '2026-10-21')], '2026-10-31', { includeUnreviewed: true }).matches).toEqual([]);
  });

  it('stop counting a review once a pinned source changes, and leave revoked or superseded edges out', () => {
    const edge = assert('A', 'related_to', 'B');
    const records = [admit('rev-a'), edge, review(edge, 'rev-a', 'endorse')];
    const changed = relationState(edge, foldLedger(records, '2026-10-31'), id => (id === 'SRC_X' ? D2 : D1));
    expect(changed).toMatchObject({ status: 'PROPOSED', changedSources: ['SRC_X'], ignoredReviews: [{ reason: 'SOURCE_CHANGED' }] });
    const revoked = [...records, sealRecord({ ...base('2026-10-22', 'maintainer', 'maintainer'), kind: 'revocation', target: edge.id, reason: 'Falsch zugeordnet.' } as TrustRecordBody)];
    expect(fromA(revoked, '2026-10-21').matches).toHaveLength(1);
    expect(fromA(revoked, '2026-10-22', { includeUnreviewed: true }).matches).toEqual([]);
    const corrected = assert('A', 'broader_than', 'B', { supersedes: [edge.id] }, '2026-10-23');
    const result = fromA([...records, corrected], '2026-10-31', { includeUnreviewed: true }).matches;
    expect(result.map(m => [m.predicate, m.status])).toEqual([['broader_than', 'PROPOSED']]);
  });

  it('flag an edge while a pinned source has an unanswered drift observation (SEM-08F)', () => {
    const edge = assert('A', 'related_to', 'B', { sources: [{ sourceId: 'SRC_X', contentDigest: D1 }, { sourceId: 'SRC_Y', contentDigest: D1 }] });
    const drift = sealRecord({ ...base('2026-10-28', 'automation', 'drift-monitor'), kind: 'drift_observation', sourceId: 'SRC_Y', recordedDigest: D1, observation: 'text_changed', snapshot: 'drift/2026-10-28.json', observedTextDigest: D2 } as TrustRecordBody);
    expect(fromA([edge, drift], '2026-10-27', { includeUnreviewed: true }).matches[0].driftSources).toEqual([]);
    expect(fromA([edge, drift], '2026-10-28', { includeUnreviewed: true }).matches[0].driftSources).toEqual(['SRC_Y']);
  });

  it('find a symmetric edge from either end, in its stored direction', () => {
    const edge = assert('B', 'related_to', 'A');
    expect(fromA([edge], '2026-10-31', { includeUnreviewed: true }).matches).toMatchObject([{ direction: 'incoming', other: { kind: 'concept', id: 'B' } }]);
  });
});
