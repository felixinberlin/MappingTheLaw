// SPDX-License-Identifier: Apache-2.0
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  assessClaim, canonicalJson, claimFingerprint, digestOf, foldLedger, openConflicts, sealRecord, sha256Hex, validateLedger, validateRecord,
  type ClaimConcept, type Registry, type TrustRecord, type TrustRecordBody,
} from '../src/index.js';

const node = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');

describe('sha256 and canonical JSON', () => {
  it('matches FIPS 180-4 test vectors and Node across block boundaries and Unicode', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
    for (const text of ['a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'a'.repeat(1000), '§ 32 SGB II – Meldeversäumnis', 'Ärger 🧾 ∑', 'x'.repeat(100_003)]) expect(sha256Hex(text)).toBe(node(text));
    expect(() => sha256Hex('\ud800')).toThrow(/surrogate/);
  });

  it('gives the same text for the same content however it was written', () => {
    expect(canonicalJson({ b: 1, a: [true, null, 'x'] })).toBe('{"a":[true,null,"x"],"b":1}');
    expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 }));
    // NFC: a precomposed and a decomposed "ä" are the same claim.
    expect(digestOf({ t: 'Mehrbedarf für Ernährung' })).toBe(digestOf({ t: 'Mehrbedarf für Ernährung' }));
    for (const bad of [{ a: undefined }, { a: Number.NaN }, { a: Infinity }, new Date(0), { a: () => 1 }]) expect(() => canonicalJson(bad)).toThrow();
  });
});

// ------------------------------------------------------------------------------------- a small synthetic world

const SRC = (id: string, digest: string) => ({ sourceId: id, authority: 'BUNDESGESETZ', verificationStatus: 'VERIFIED_OFFICIAL' as const, stableUrl: `https://www.gesetze-im-internet.de/${id}`, contentDigest: digest, retrievalDate: '2026-10-01', effectiveWindow: { effectiveFrom: null, effectiveUntil: null, isCurrentFassung: true } });
const D1 = 'a'.repeat(64), D2 = 'b'.repeat(64), D3 = 'c'.repeat(64);
const concept: ClaimConcept = {
  id: 'MELDEVERSAEUMNIS', legalReviewStatus: 'NEEDS_REVIEW', temporalValidity: { effectiveFrom: '2023-01-01', effectiveUntil: null },
  labelDe: 'Meldeversäumnis', definitionDe: 'Wer ohne wichtigen Grund einen Meldetermin versäumt, dem wird der Regelbedarf gemindert.',
  category: 'SANCTION', relatedConcepts: [], legalReferences: ['§ 32 SGB II'], crosswalk: { normKeys: ['sgb2_32'] },
};
const mapping = (sourceId: string, status: 'VERIFIED_OFFICIAL' | 'NEEDS_HUMAN_REVIEW' = 'VERIFIED_OFFICIAL') => ({ conceptId: concept.id, sourceId, verificationStatus: status, evidenceNature: 'statutory_crosswalk', humanDecision: null });
const registry: Registry = { sources: [SRC('SRC_NORM_SGB2_32', D1)], claimMappings: [mapping('SRC_NORM_SGB2_32')] };
const FP = claimFingerprint(concept);

const base = (recordedAt: string, role: 'maintainer' | 'reviewer' | 'automation', ref: string) => ({ format: 'trust-record-v1' as const, recordedAt, actor: { role, ref } });
const admit = (reviewerId: string, recordedAt = '2026-10-01', extra: Partial<TrustRecordBody> = {}) => sealRecord({ ...base(recordedAt, 'maintainer', 'maintainer'), kind: 'reviewer_admission', reviewerId, qualification: 'Fachanwältin für Sozialrecht', scopes: ['claims', 'relations', 'conflicts', 'fixtures'], validFrom: recordedAt, validUntil: null, ...extra } as TrustRecordBody);
const decide = (reviewer: string, verdict: 'endorse' | 'reject' | 'needs_changes', recordedAt = '2026-10-05', extra: Record<string, unknown> = {}) => sealRecord({
  ...base(recordedAt, 'reviewer', reviewer), kind: 'review_decision', conceptId: concept.id, claimFingerprint: FP,
  sources: [{ sourceId: 'SRC_NORM_SGB2_32', contentDigest: D1 }], verdict, rationale: 'Wortlaut deckt § 32 Abs. 1 SGB II.', validFrom: recordedAt, validUntil: null, supersedes: [], ...extra,
} as TrustRecordBody);
const revoke = (target: TrustRecord, recordedAt: string, ref = 'maintainer', role: 'maintainer' | 'reviewer' = 'maintainer') => sealRecord({ ...base(recordedAt, role, ref), kind: 'revocation', target: target.id, reason: 'Zurückgezogen.' } as TrustRecordBody);
const assess = (records: TrustRecord[], asOf = '2026-10-21', reg = registry, c = concept, options = {}) => {
  expect(validateLedger(records)).toEqual([]);
  return assessClaim(c, reg, foldLedger(records, asOf), options);
};

describe('records', () => {
  it('are sealed by their content and refuse any edit, extra field or wrong author', () => {
    const record = decide('rev-a', 'endorse');
    expect(validateRecord(record)).toEqual([]);
    expect(validateRecord({ ...record, rationale: 'anders' })).toContain('id does not match content');
    expect(validateRecord({ ...record, note: 'x' })).toContain('unexpected field note');
    expect(validateRecord({ ...record, kind: 'approval' })).toEqual(['unknown kind approval']);
    expect(() => sealRecord({ ...base('2026-10-05', 'automation', 'drift-bot'), kind: 'review_decision', conceptId: 'X', claimFingerprint: FP, sources: [], verdict: 'endorse', rationale: 'x', validFrom: '2026-10-05', validUntil: null, supersedes: [] })).toThrow(/automation may not write review_decision/);
    expect(() => decide('rev-a', 'endorse', '2026-10-05', { sources: [] })).toThrow(/at least one pinned source/);
    expect(() => decide('rev-a', 'endorse', '2026-02-30')).toThrow(/invalid recordedAt/);
    expect(() => decide('Rev A', 'endorse')).toThrow(/invalid actor/);
  });

  it('refuse records by someone not admitted on that day, and references to unknown or later records', () => {
    const early = decide('rev-a', 'endorse', '2026-09-30');
    expect(validateLedger([admit('rev-a'), early]).map(p => p.problem)).toEqual(['rev-a was not an admitted reviewer for claims on 2026-09-30']);
    const later = decide('rev-a', 'endorse', '2026-10-09');
    const bad = decide('rev-a', 'endorse', '2026-10-05', { supersedes: [later.id] });
    expect(validateLedger([admit('rev-a'), later, bad]).map(p => p.problem)).toEqual([`supersedes the later record ${later.id}`]);
    expect(validateLedger([admit('rev-a'), revoke(later, '2026-10-10', 'rev-b', 'reviewer'), later]).map(p => p.problem)).toEqual(['only the author or the maintainer may revoke']);
    const record = decide('rev-a', 'endorse');
    expect(validateLedger([admit('rev-a'), record, record]).map(p => p.problem)).toEqual(['duplicate record']);
  });
});

describe('claim assessment', () => {
  it('needs review without a decision, and is REVIEWED by an admitted reviewer for exactly this wording and source', () => {
    expect(assess([]).status).toBe('REVIEW_REQUIRED');
    const reviewed = assess([admit('rev-a'), decide('rev-a', 'endorse')]);
    expect(reviewed.status).toBe('REVIEWED');
    expect(reviewed.endorsedBy).toEqual(['rev-a']);
    expect(reviewed.issues.map(i => i.code)).not.toContain('LEGAL_REVIEW_REQUIRED');
  });

  it('voids the review when one word of the claim, the source text or the set of sources changes', () => {
    const records = [admit('rev-a'), decide('rev-a', 'endorse')];
    const reworded = assess(records, '2026-10-21', registry, { ...concept, definitionDe: `${concept.definitionDe} Immer.` });
    expect(reworded.status).toBe('REVIEW_REQUIRED');
    expect(reworded.decisions[0].reasons).toEqual(['FINGERPRINT_CHANGED']);
    const amended = assess(records, '2026-10-21', { ...registry, sources: [SRC('SRC_NORM_SGB2_32', D2)] });
    expect(amended.decisions[0]).toMatchObject({ applies: false, reasons: ['SOURCE_CHANGED'], sourceIds: ['SRC_NORM_SGB2_32'] });
    const widened = assess(records, '2026-10-21', { sources: [...registry.sources, SRC('SRC_NORM_SGB10_37', D3)], claimMappings: [...registry.claimMappings, mapping('SRC_NORM_SGB10_37')] });
    expect(widened.decisions[0]).toMatchObject({ reasons: ['SOURCE_NOT_PINNED'], sourceIds: ['SRC_NORM_SGB10_37'] });
    // Bookkeeping fields are not part of the claim.
    expect(claimFingerprint({ ...concept, legalReviewStatus: 'APPROVED' })).toBe(FP);
  });

  it('reproduces every past state: before the review, during its window, after expiry, after revocation', () => {
    const decision = decide('rev-a', 'endorse', '2026-10-05', { validUntil: '2026-12-31' });
    const records = [admit('rev-a'), decision];
    expect(assess(records, '2026-10-04').status).toBe('REVIEW_REQUIRED');
    expect(assess(records, '2026-10-05').status).toBe('REVIEWED');
    expect(assess(records, '2027-01-01').decisions[0].reasons).toEqual(['EXPIRED']);
    const withdrawn = [...records, revoke(decision, '2026-11-01', 'rev-a', 'reviewer')];
    expect(assess(withdrawn, '2026-10-31').status).toBe('REVIEWED');
    expect(assess(withdrawn, '2026-11-01').decisions[0].reasons).toEqual(['REVOKED']);
  });

  it('keeps what we knew apart from when the law applied (knowledge time vs valid time)', () => {
    // Reviewed on 1 November for law applying from 1 July to 31 December 2026.
    const records = [admit('rev-a'), decide('rev-a', 'endorse', '2026-11-01', { validFrom: '2026-07-01', validUntil: '2026-12-31' })];
    const ask = (knownAt: string, validAt: string) => { const r = assessClaim(concept, registry, foldLedger(records, knownAt), { validAt }); return [r.status, r.knownAt, r.validAt]; };
    // On 21 October nobody had reviewed it yet, also for July: a later review does not rewrite what was known then.
    expect(ask('2026-10-21', '2026-07-15')).toEqual(['REVIEW_REQUIRED', '2026-10-21', '2026-07-15']);
    // Known on 2 November, the same July date is covered retroactively.
    expect(ask('2026-11-02', '2026-07-15')).toEqual(['REVIEWED', '2026-11-02', '2026-07-15']);
    // Law before or after the reviewed window is not covered, whatever we know.
    expect(ask('2026-11-02', '2026-06-30')[0]).toBe('REVIEW_REQUIRED');
    expect(ask('2027-03-01', '2027-01-01')[0]).toBe('REVIEW_REQUIRED');
    expect(assessClaim(concept, registry, foldLedger(records, '2027-03-01'), { validAt: '2027-01-01' }).decisions[0].reasons).toEqual(['EXPIRED']);
  });

  it('voids everything a reviewer did once the admission is withdrawn, without making the ledger invalid', () => {
    const admission = admit('rev-a');
    const records = [admission, decide('rev-a', 'endorse'), revoke(admission, '2026-11-01')];
    // Before the withdrawal the review stood; from then on it never counts again, also for later evaluations.
    expect(assess(records, '2026-10-31').status).toBe('REVIEWED');
    expect(assess(records, '2026-11-01').status).toBe('REVIEW_REQUIRED');
    expect(assess(records, '2026-11-01').decisions[0].reasons).toEqual(['REVIEWER_NOT_ADMITTED']);
  });

  it('lets an objection outweigh endorsements, counts each reviewer once and supports a four-eyes rule', () => {
    const records = [admit('rev-a'), admit('rev-b'), decide('rev-a', 'endorse')];
    expect(assess([...records, decide('rev-b', 'reject', '2026-10-06')]).status).toBe('BLOCKED');
    expect(assess([...records, decide('rev-b', 'needs_changes', '2026-10-06')]).status).toBe('REVIEW_REQUIRED');
    const twice = [...records, decide('rev-a', 'endorse', '2026-10-07')];
    expect(assess(twice, '2026-10-21', registry, concept, { minReviewers: 2 }).issues.map(i => i.code)).toContain('TOO_FEW_REVIEWERS');
    expect(assess([...records, decide('rev-b', 'endorse', '2026-10-06')], '2026-10-21', registry, concept, { minReviewers: 2 }).endorsedBy).toEqual(['rev-a', 'rev-b']);
    // A reviewer who changes their mind: the newer decision supersedes the older one.
    const first = decide('rev-a', 'reject');
    const second = decide('rev-a', 'endorse', '2026-10-08', { supersedes: [first.id] });
    expect(assess([admit('rev-a'), first, second]).status).toBe('REVIEWED');
    expect(assess([admit('rev-a'), first, second]).decisions[0].reasons).toEqual(['SUPERSEDED']);
  });

  it('blocks while a documented conflict is open and while drift of a pinned source is unanswered', () => {
    const conflict = sealRecord({ ...base('2026-10-06', 'maintainer', 'maintainer'), kind: 'conflict', conceptId: concept.id, question: 'Gilt die Minderung auch bei Erstverstoß?', positions: [
      { sourceId: 'SRC_NORM_SGB2_32', excerpt: 'Auszug A aus einer synthetischen Norm', verbatim: true, authority: 'BUNDESGESETZ', date: '2023-01-01', position: 'Ja, ab dem ersten Versäumnis.' },
      { sourceId: null, excerpt: 'Zusammenfassung einer synthetischen Weisung', verbatim: false, authority: 'BA_FACHLICHE_WEISUNG', date: '2025-07-01', position: 'Erst nach Anhörung.' },
    ] } as TrustRecordBody);
    const records = [admit('rev-a'), decide('rev-a', 'endorse'), conflict];
    expect(assess(records).status).toBe('BLOCKED');
    expect(openConflicts(foldLedger(records, '2026-10-21'))).toHaveLength(1);
    const resolution = sealRecord({ ...base('2026-10-07', 'reviewer', 'rev-a'), kind: 'conflict_resolution', conflict: conflict.id, kept: null, rationale: 'Beide Lesarten zeigen.', fixtures: [], supersedes: [] } as TrustRecordBody);
    expect(assess([...records, resolution]).status).toBe('REVIEWED');
    const { id: _, ...body } = resolution;
    expect(() => sealRecord({ ...body, kept: 0 })).toThrow(/needs a regression case/);
    const outOfRange = { ...body, kept: 5, fixtures: ['meldeversaeumnis-unterbrechung'] };
    expect(validateLedger([...records, { ...outOfRange, id: digestOf(outOfRange) }]).map(p => p.problem)).toEqual(['keeps a position the conflict does not have']);

    const drift = sealRecord({ ...base('2026-10-08', 'automation', 'drift-monitor'), kind: 'drift_observation', sourceId: 'SRC_NORM_SGB2_32', recordedDigest: D1, observation: 'excerpt_mismatch', snapshot: 'drift/2026-10-08.json', observedTextDigest: D2 } as TrustRecordBody);
    expect(assess([admit('rev-a'), decide('rev-a', 'endorse'), drift]).issues).toContainEqual({ code: 'OPEN_SOURCE_DRIFT', sourceId: 'SRC_NORM_SGB2_32' });
    // After the excerpt is re-checked the registry digest changes: the drift is answered, and the old review no longer fits.
    const updated = assess([admit('rev-a'), decide('rev-a', 'endorse'), drift], '2026-10-21', { ...registry, sources: [SRC('SRC_NORM_SGB2_32', D2)] });
    expect(updated.issues.map(i => i.code)).not.toContain('OPEN_SOURCE_DRIFT');
    expect(updated.status).toBe('REVIEW_REQUIRED');
  });

  it('settles a SEM-02 reference only by an admitted reviewer, for every concept that uses it', () => {
    const hygiene = { ambiguousRawIdMappings: [{ rawId: 'ANHOERUNG', referencedFrom: [concept.id, 'OTHER'], reviewStatus: 'NEEDS_HUMAN_REVIEW', humanDecision: null }], unresolvedReferenceMappings: [] };
    const settle = (conceptId: string, by = 'rev-a') => sealRecord({ ...base('2026-10-06', 'reviewer', by), kind: 'relation_adjudication', conceptId, reference: 'ANHOERUNG', resolvedTo: 'ANHOERUNG_SCHRIFTLICH', rationale: 'Gemeint ist die schriftliche Anhörung.', supersedes: [] } as TrustRecordBody);
    const records = [admit('rev-a'), decide('rev-a', 'endorse')];
    expect(assess(records, '2026-10-21', registry, concept, { referenceHygiene: hygiene }).status).toBe('BLOCKED');
    expect(assess([...records, settle(concept.id)], '2026-10-21', registry, concept, { referenceHygiene: hygiene }).status).toBe('BLOCKED');
    expect(assess([...records, settle(concept.id), settle('OTHER')], '2026-10-21', registry, concept, { referenceHygiene: hygiene }).status).toBe('REVIEWED');
  });
});

it('assesses a synthetic inventory deterministically and requires ledger decisions', () => {
  const state = foldLedger([], '2026-10-21');
  const other = { ...concept, id: 'OTHER', definitionDe: 'Synthetischer zweiter Begriff.' };
  const run = () => [concept, other].map(item => assessClaim(item, registry, state));
  const first = run();
  expect(first.map(result => result.status)).toEqual(['REVIEW_REQUIRED', 'BLOCKED']);
  expect(new Set(first.map(result => result.fingerprint)).size).toBe(2);
  expect(run()).toEqual(first);
});
