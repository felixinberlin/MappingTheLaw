// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { assessSemanticEvidence, assessSemanticInventory } from '../src/knowledge/evidenceGate.js';
import type { ClaimMapping, EvidenceSource, SemanticConceptEvidenceInput } from '../src/knowledge/evidenceGate.js';

const concept: SemanticConceptEvidenceInput = {
  id: 'synthetic-claim', legalReviewStatus: 'NEEDS_REVIEW',
  temporalValidity: { effectiveFrom: '2026-01-01', effectiveUntil: null },
};
const official: EvidenceSource = {
  sourceId: 'official-1', authority: 'BUNDESGESETZ',
  verificationStatus: 'VERIFIED_OFFICIAL', stableUrl: 'https://www.gesetze-im-internet.de/sgb_2/',
  contentDigest: 'a'.repeat(64), retrievalDate: '2026-10-01',
  effectiveWindow: { effectiveFrom: '2026-01-01', effectiveUntil: null, isCurrentFassung: true },
};
const mapping: ClaimMapping = {
  conceptId: concept.id, sourceId: official.sourceId, verificationStatus: 'VERIFIED_OFFICIAL',
  evidenceNature: 'statutory_crosswalk', humanDecision: null,
};
const run = (
  sources: EvidenceSource[] = [official],
  mappings: ClaimMapping[] = [mapping],
  at = '2026-10-21',
  extra = {},
) => assessSemanticEvidence(concept, { sources, claimMappings: mappings }, at, extra);

describe('trust evidence gate (not legal approval)', () => {
  it('never auto-approves an officially sourced legal interpretation', () => {
    const result = run();
    expect(result.status).toBe('REVIEW_REQUIRED');
    expect(result.issues).toEqual([{ code: 'LEGAL_REVIEW_REQUIRED' }]);
    expect(result.officialSources[0].sourceId).toBe('official-1');
  });

  it('blocks missing mappings, dangling sources, or provenance without official support', () => {
    const absent = run([], []);
    expect(absent.status).toBe('BLOCKED');
    expect(absent.issues.map(i => i.code)).toContain('NO_CLAIM_MAPPING');
    const dangling = run([], [mapping]);
    expect(dangling.issues.map(i => i.code)).toContain('MISSING_SOURCE');
    expect(dangling.issues.map(i => i.code)).toContain('NO_VERIFIED_OFFICIAL_SOURCE');
  });

  it('never elevates notebook research or a mismatched status to official evidence', () => {
    const source = { ...official, verificationStatus: 'NEEDS_HUMAN_REVIEW' } as EvidenceSource;
    const result = run([source]);
    expect(result.status).toBe('BLOCKED');
    expect(result.issues.map(i => i.code)).toContain('SOURCE_STATUS_MISMATCH');
    expect(result.officialSources).toEqual([]);
  });

  it('tests source and concept effective intervals on the explicit as-of date', () => {
    const older = run([{ ...official, effectiveWindow: { effectiveFrom: '2023-01-01', effectiveUntil: '2026-09-30', isCurrentFassung: false } }]);
    expect(older.issues.map(i => i.code)).toContain('SOURCE_OUTSIDE_EFFECTIVE_WINDOW');
    const future = assessSemanticEvidence({ ...concept, temporalValidity: { effectiveFrom: '2027-01-01', effectiveUntil: null } },
      { sources: [official], claimMappings: [mapping] }, '2026-10-21');
    expect(future.issues.map(i => i.code)).toContain('CONCEPT_OUTSIDE_EFFECTIVE_WINDOW');
  });

  it('separates historical-source evidence from later retrieval and editorial rechecks', () => {
    const historical = run([official], [mapping], '2026-06-01');
    expect(historical.issues.map(i => i.code)).toContain('SOURCE_FETCHED_AFTER_AS_OF');
    const old = run([{ ...official, retrievalDate: '2025-01-01' }], [mapping], '2026-10-21', { recheckAfterDays: 90 });
    expect(old.issues.map(i => i.code)).toContain('SOURCE_RECHECK_DUE');
    expect(old.status).toBe('REVIEW_REQUIRED');
  });

  it('blocks explicit unresolved source disputes without auto-selecting a winner', () => {
    expect(run([official], [mapping], '2026-10-21', { openDisputes: [
      { conceptId: concept.id, sourceIds: ['official-1', 'official-2'], status: 'OPEN' },
    ] }).issues.map(i => i.code)).toContain('OPEN_EVIDENCE_DISPUTE');
  });

  it('blocks SEM-02 unresolved and ambiguous graph edges using their referenced concept IDs', () => {
    const hygiene = {
      ambiguousRawIdMappings: [{ rawId: 'duplicate-target', referencedFrom: [concept.id], reviewStatus: 'NEEDS_HUMAN_REVIEW' }],
      unresolvedReferenceMappings: [{ target: 'missing-target', referencedFrom: [concept.id], reviewStatus: 'NEEDS_HUMAN_REVIEW' }],
    };
    const result = run([official], [mapping], '2026-10-21', { referenceHygiene: hygiene });
    expect(result.status).toBe('BLOCKED');
    expect(result.issues).toContainEqual({ code: 'AMBIGUOUS_CONCEPT_RELATION', sourceId: 'duplicate-target' });
    expect(result.issues).toContainEqual({ code: 'UNRESOLVED_CONCEPT_RELATION', sourceId: 'missing-target' });
    // Only a recorded human decision clears a relation, the same rule the impact report uses.
    const reviewed = (reviewStatus: string, humanDecision: string | null) => ({ ambiguousRawIdMappings: hygiene.ambiguousRawIdMappings.map(x => ({ ...x, reviewStatus, humanDecision })), unresolvedReferenceMappings: [] });
    expect(run([official], [mapping], '2026-10-21', { referenceHygiene: reviewed('HUMAN_REVIEWED', 'Link points to concept X.') }).status).toBe('REVIEW_REQUIRED');
    expect(run([official], [mapping], '2026-10-21', { referenceHygiene: reviewed('HUMAN_REVIEWED', null) }).status).toBe('BLOCKED');
    expect(run([official], [mapping], '2026-10-21', { referenceHygiene: reviewed('RESOLVED', null) }).status).toBe('BLOCKED');
  });

  it('rejects invalid dates and invalid editorial thresholds', () => {
    expect(() => run([official], [mapping], '2026-02-30')).toThrow('Invalid calendar date');
    expect(() => run([official], [mapping], '2026-10-21', { recheckAfterDays: -1 })).toThrow();
  });

  it('assesses the whole inventory in ID order and keeps legal review open', () => {
    const other = { ...concept, id: 'another-claim' };
    const actual = assessSemanticInventory(
      [concept, other],
      { sources: [official], claimMappings: [mapping] },
      '2026-10-21',
    );
    expect(actual.map(item => [item.conceptId, item.status])).toEqual([
      [other.id, 'BLOCKED'],
      [concept.id, 'REVIEW_REQUIRED'],
    ]);
    expect(actual.every(item => item.issues.some(issue => issue.code === 'LEGAL_REVIEW_REQUIRED'))).toBe(true);
  });
});
