// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { buildSemanticSourceImpactReport, diffSemanticSourceRegistry } from '../src/knowledge/semanticImpact.js';
import type { SemanticImpactConcept, SemanticProvenance, ReferenceHygiene } from '../src/knowledge/semanticImpact.js';
import type { EvidenceSource } from '../src/knowledge/evidenceGate.js';

const makeSource = (id: string, digest = 'a'.repeat(64)): EvidenceSource => ({
  sourceId: id, authority: 'BUNDESGESETZ',
  verificationStatus: 'VERIFIED_OFFICIAL', stableUrl: 'https://www.gesetze-im-internet.de/sgb_2/',
  contentDigest: digest, retrievalDate: '2026-10-20',
  effectiveWindow: { effectiveFrom: null, effectiveUntil: null, isCurrentFassung: true },
});
const makeConcept = (id: string, relatedConcepts: string[] = [], rawConceptId = id): SemanticImpactConcept => ({
  id, rawConceptId, labelDe: id, relatedConcepts, legalReviewStatus: 'NEEDS_REVIEW',
  temporalValidity: { effectiveFrom: '2023-01-01', effectiveUntil: null },
});
const mapping = (sourceId: string, conceptId: string) => ({
  sourceId, conceptId, verificationStatus: 'VERIFIED_OFFICIAL' as const,
  evidenceNature: 'statutory_crosswalk', humanDecision: null,
});
const oldSource = makeSource('SRC_A');
const newSource = makeSource('SRC_A', 'b'.repeat(64));
const concepts = [
  makeConcept('A', ['B']), // A depends on B
  makeConcept('B', ['C']),
  makeConcept('C'),
  makeConcept('UNRELATED'),
];
const before: SemanticProvenance = {
  sources: [oldSource], claimMappings: [mapping('SRC_A', 'C')],
};
const after: SemanticProvenance = {
  sources: [newSource], claimMappings: [mapping('SRC_A', 'C')],
};
const run = (change: Partial<Parameters<typeof buildSemanticSourceImpactReport>[0]> = {}) =>
  buildSemanticSourceImpactReport({ concepts, before, after, asOf: '2026-10-21', ...change });

describe('semantic source impact (SEM-02/03 graph triage)', () => {
  it('blocks the evidence of a concept with a flagged relation until a person records a decision', () => {
    const flagged = (reviewStatus: string, humanDecision: string | null): ReferenceHygiene => ({
      ambiguousRawIdMappings: [{ rawId: 'X', referencedFrom: ['C'], reviewStatus, humanDecision }],
      unresolvedReferenceMappings: [],
    });
    const open = run({ referenceHygiene: flagged('NEEDS_HUMAN_REVIEW', null) }).impactedConcepts.find(item => item.conceptId === 'C')!;
    expect(open.referenceWarnings).toEqual([{ code: 'AMBIGUOUS_RELATION', target: 'X', reviewStatus: 'NEEDS_HUMAN_REVIEW' }]);
    expect(open.evidence.issues).toContainEqual({ code: 'AMBIGUOUS_CONCEPT_RELATION', sourceId: 'X' });
    expect(open.evidence.status).toBe('BLOCKED');
    const decided = run({ referenceHygiene: flagged('HUMAN_REVIEWED', 'X is concept B.') }).impactedConcepts.find(item => item.conceptId === 'C')!;
    expect(decided.referenceWarnings).toEqual([]);
    expect(decided.evidence.issues.map(issue => issue.code)).not.toContain('AMBIGUOUS_CONCEPT_RELATION');
  });

  it('does not confuse rechecking a source with legal content drift', () => {
    expect(diffSemanticSourceRegistry([oldSource], [{ ...oldSource, retrievalDate: '2026-10-21' }])).toEqual([]);
    expect(diffSemanticSourceRegistry([oldSource], [newSource])).toEqual([
      { sourceId: 'SRC_A', changedFields: ['CONTENT_DIGEST'] },
    ]);
  });

  it('classifies additions, removals, provenance and temporal metadata changes', () => {
    const changes = diffSemanticSourceRegistry([oldSource], [{
      ...newSource,
      verificationStatus: 'UNKNOWN',
      effectiveWindow: { ...newSource.effectiveWindow, isCurrentFassung: false },
    }, makeSource('SRC_NEW')]);
    expect(changes.find(change => change.sourceId === 'SRC_A')?.changedFields)
      .toEqual(['CONTENT_DIGEST', 'VERIFICATION', 'EFFECTIVE_WINDOW']);
    expect(changes.find(change => change.sourceId === 'SRC_NEW')?.changedFields).toEqual(['ADDED']);
    expect(diffSemanticSourceRegistry([oldSource], [])[0].changedFields).toEqual(['REMOVED']);
  });

  it('finds direct and downstream concepts with deterministic depth and evidence status', () => {
    const impact = run();
    expect(impact.changes).toHaveLength(1);
    expect(impact.impactedConcepts.map(item => [item.conceptId, item.depth]))
      .toEqual([['C', 0], ['B', 1], ['A', 2]]);
    expect(impact.impactedConcepts.every(item => item.rootConceptIds[0] === 'C')).toBe(true);
    expect(impact.impactedConcepts.every(item => item.changedSourceIds[0] === 'SRC_A')).toBe(true);
    expect(impact.impactedConcepts.every(item => item.evidence.status !== ('APPROVED' as string))).toBe(true);
    expect(impact.graphComplete).toBe(true);
    expect(run({ maxDepth: 1 }).impactedConcepts.map(item => item.conceptId)).toEqual(['C', 'B']);
  });

  it('can deliberately request review without falsely claiming that a statute changed', () => {
    const report = run({ before: after, after, reviewSourceIds: ['SRC_A'] });
    expect(report.changes).toEqual([
      { sourceId: 'SRC_A', changedFields: ['MANUAL_REVIEW_REQUEST'] },
    ]);
    expect(report.impactedConcepts.map(item => item.conceptId)).toEqual(['C', 'B', 'A']);
    expect(() => run({ reviewSourceIds: ['DOES_NOT_EXIST'] })).toThrow('Unknown source selected');
  });

  it('respects source removals and uses old mappings for former dependents', () => {
    const report = run({ after: { sources: [], claimMappings: [] } });
    expect(report.impactedConcepts.map(item => item.conceptId)).toEqual(['C', 'B', 'A']);
    expect(report.impactedConcepts[0].evidence.status).toBe('BLOCKED');
    expect(report.unmappedSourceIds).toEqual([]);
  });

  it('does not guess an ambiguous raw ID and marks incomplete graph coverage', () => {
    const ambiguous = [
      makeConcept('FIRST', [], 'duplicate'),
      makeConcept('SECOND', [], 'duplicate'),
      makeConcept('D', ['duplicate']), // deliberately unresolved
    ];
    const report = run({
      concepts: ambiguous, before: { sources: [oldSource], claimMappings: [mapping('SRC_A', 'FIRST')] },
      after: { sources: [newSource], claimMappings: [mapping('SRC_A', 'FIRST')] },
    });
    expect(report.impactedConcepts.map(item => item.conceptId)).toEqual(['FIRST']);
    expect(report.graphComplete).toBe(false);
  });

  it('preserves SEM-02 editorial ambiguity warnings without converting them into legal disputes', () => {
    const syntheticHygiene: ReferenceHygiene = {
      ambiguousRawIdMappings: [{ rawId: 'raw-B', referencedFrom: ['B'],
        reviewStatus: 'NEEDS_HUMAN_REVIEW', humanDecision: null }],
      unresolvedReferenceMappings: [{ target: 'not-loaded', referencedFrom: ['A'],
        reviewStatus: 'PROPOSED', humanDecision: null }],
    };
    const impacted = run({ referenceHygiene: syntheticHygiene });
    expect(impacted.impactedConcepts.find(item => item.conceptId === 'B')?.referenceWarnings)
      .toContainEqual({ code: 'AMBIGUOUS_RELATION', target: 'raw-B', reviewStatus: 'NEEDS_HUMAN_REVIEW' });
    expect(impacted.impactedConcepts.find(item => item.conceptId === 'A')?.referenceWarnings)
      .toContainEqual({ code: 'UNRESOLVED_RELATION', target: 'not-loaded', reviewStatus: 'PROPOSED' });
    expect(impacted.graphComplete).toBe(false);
  });

  it('identifies added sources without concept mappings for editorial follow-up', () => {
    const report = run({ after: { sources: [newSource, makeSource('ORPHAN')], claimMappings: [mapping('SRC_A', 'C')] } });
    expect(report.unmappedSourceIds).toEqual(['ORPHAN']);
    expect(report.graphComplete).toBe(false);
  });

  it('rejects invalid depth, duplicate stable concept IDs and dangling claim mappings', () => {
    expect(() => run({ maxDepth: -1 })).toThrow('maxDepth');
    expect(() => run({ concepts: [makeConcept('A'), makeConcept('A')] })).toThrow('Duplicate canonical');
    expect(() => run({ after: { sources: [newSource], claimMappings: [mapping('SRC_A', 'NOT_PRESENT')] } }))
      .toThrow('unknown concept');
  });

  it('marks every concept mapped to a changed source as directly affected', () => {
    const claimMappings = [mapping('SRC_A', 'C'), mapping('SRC_A', 'A')];
    const report = run({
      before: { ...before, claimMappings },
      after: { ...after, claimMappings },
    });
    expect(report.impactedConcepts.map(item => [item.conceptId, item.depth]))
      .toEqual([['A', 0], ['C', 0], ['B', 1]]);
    expect(report.totalConcepts).toBe(concepts.length);
    expect(report.changes).toEqual([{ sourceId: 'SRC_A', changedFields: ['CONTENT_DIGEST'] }]);
  });
});
