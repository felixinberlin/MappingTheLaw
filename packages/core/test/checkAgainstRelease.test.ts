// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_KNOWN_BOOK_MAX_SECTION,
  assertKeinVersprechen,
  checkCitationsAgainstRelease,
  type CitationGroundRelease,
} from '../src/index.js';

const baseRelease: CitationGroundRelease = {
  norms: [
    { key: 'sgb10_44_1', fundstelle: '§ 44 Abs. 1 SGB X' },
    { key: 'sgb2_40', fundstelle: '§ 40 Abs. 1 Satz 2 SGB II' },
    { key: 'sgb2_40_50', fundstelle: '§ 40 Abs. 1 Satz 3 SGB II' },
    { key: 'sgb2_65a2', fundstelle: '§ 65a Abs. 2 SGB II' },
    { key: 'sgb2_22_1', fundstelle: '§ 22 Abs. 1 SGB II' },
    { key: 'sgb2_12', fundstelle: '§ 12 SGB II' },
  ],
  relations: [
    {
      s: 'concept:A',
      o: 'norm:sgb10_44_1',
      applicability: { mode: 'atemporal' },
      evidenceStatus: 'geprueft',
    },
    {
      s: 'concept:B',
      o: 'norm:sgb10_44_1',
      applicability: { mode: 'atemporal' },
      evidenceStatus: 'ausstehend',
    },
    {
      s: 'concept:OLD',
      o: 'norm:sgb2_65a2',
      applicability: { mode: 'bounded', from: '2023-01-01', until: '2026-06-30' },
      evidenceStatus: 'ausstehend',
    },
    {
      s: 'concept:MIX_OLD',
      o: 'norm:sgb2_22_1',
      applicability: { mode: 'bounded', from: '2023-01-01', until: '2026-06-30' },
      evidenceStatus: 'ausstehend',
    },
    {
      s: 'concept:MIX_UNKNOWN',
      o: 'norm:sgb2_22_1',
      applicability: { mode: 'unspecified' },
      evidenceStatus: 'ausstehend',
    },
    {
      s: 'norm:sgb2_12',
      o: 'norm:sgb2_12',
      applicability: { mode: 'open_ended', from: '2026-07-01' },
      evidenceStatus: 'ausstehend',
    },
  ],
};

describe('checkCitationsAgainstRelease', () => {
  it('matches exact and enclosing provisions without Satz/Nr. hijacking', () => {
    const report = checkCitationsAgainstRelease(
      'Nach § 44 Abs. 1 SGB X, § 40 Abs. 1 Satz 2 Nr. 2 SGB II und § 40 Abs. 1 SGB II.',
      baseRelease,
    );

    expect(report.citationCount).toBe(1);
    expect(report.addresses).toHaveLength(3);
    expect(report.counts).toEqual({
      in_release: 2,
      superseded_at_date: 0,
      out_of_statutory_bounds: 0,
      external_unindexed: 1,
    });

    const [first, second, third] = report.addresses;
    expect(first).toMatchObject({
      formatted: '§ 44 Abs. 1 SGB X',
      status: 'in_release',
      matchGranularity: 'exact',
      matchedNormKeys: ['sgb10_44_1'],
      linkedRelationCount: 2,
      checkedEvidenceCount: 1,
      applicabilitySummary: null,
    });

    // Satz 2 Nr. 2 matches enclosing Satz 2 (sgb2_40), never Satz 3 (sgb2_40_50).
    expect(second).toMatchObject({
      formatted: '§ 40 Abs. 1 Satz 2 Nr. 2 SGB II',
      status: 'in_release',
      matchGranularity: 'satz',
      matchedNormKeys: ['sgb2_40'],
      linkedRelationCount: 0,
      checkedEvidenceCount: 0,
    });

    // Broader Abs. 1 citation is not hijacked by Satz-specific entries when no Abs. 1/§ 40 norm exists.
    expect(third).toMatchObject({
      formatted: '§ 40 Abs. 1 SGB II',
      status: 'external_unindexed',
      matchGranularity: null,
      matchedNormKeys: [],
    });

    // With a whole-paragraph norm present, the broader citation falls back cleanly to paragraph granularity.
    const withBaseNorm: CitationGroundRelease = {
      norms: [...baseRelease.norms, { key: 'sgb2_40_base', fundstelle: '§ 40 SGB II' }],
    };
    const fallback = checkCitationsAgainstRelease('§ 40 Abs. 1 SGB II', withBaseNorm);
    expect(fallback.addresses[0]).toMatchObject({
      status: 'in_release',
      matchGranularity: 'paragraph',
      matchedNormKeys: ['sgb2_40_base'],
    });
  });

  it('classifies out-of-bounds citations while letting indexed norms take precedence', () => {
    const report = checkCitationsAgainstRelease('§ 99 SGB II und § 0 SGB II', baseRelease);
    expect(report.counts.out_of_statutory_bounds).toBe(2);
    expect(report.addresses.map(a => a.status)).toEqual([
      'out_of_statutory_bounds',
      'out_of_statutory_bounds',
    ]);

    const releaseWithSyntheticHigh: CitationGroundRelease = {
      norms: [{ key: 'sgb2_99', fundstelle: '§ 99 SGB II' }],
    };
    const indexed = checkCitationsAgainstRelease('§ 99 SGB II', releaseWithSyntheticHigh);
    expect(indexed.addresses[0]).toMatchObject({
      status: 'in_release',
      matchedNormKeys: ['sgb2_99'],
    });

    const customBounds = checkCitationsAgainstRelease('§ 99 SGB II', baseRelease, {
      knownBookMaxSection: { 'SGB II': 120 },
    });
    expect(customBounds.addresses[0].status).toBe('external_unindexed');
    expect(DEFAULT_KNOWN_BOOK_MAX_SECTION['SGB II']).toBe(86);
  });

  it('evaluates asOfDate conservatively and marks superseded only when every relation does not apply', () => {
    const before = checkCitationsAgainstRelease('§ 65a Abs. 2 SGB II und § 22 Abs. 1 SGB II', baseRelease, {
      asOfDate: '2026-06-30',
    });
    expect(before.asOfDate).toBe('2026-06-30');
    expect(before.addresses[0]).toMatchObject({
      status: 'in_release',
      applicabilitySummary: { applies: 1, doesNotApply: 0, unknown: 0 },
    });
    expect(before.addresses[1]).toMatchObject({
      status: 'in_release',
      applicabilitySummary: { applies: 1, doesNotApply: 0, unknown: 1 },
    });

    const after = checkCitationsAgainstRelease('§ 65a Abs. 2 SGB II und § 22 Abs. 1 SGB II', baseRelease, {
      asOfDate: '2026-07-01',
    });
    expect(after.addresses[0]).toMatchObject({
      status: 'superseded_at_date',
      applicabilitySummary: { applies: 0, doesNotApply: 1, unknown: 0 },
    });
    // Mixed does_not_apply + unknown stays in_release rather than falsely claiming supersession.
    expect(after.addresses[1]).toMatchObject({
      status: 'in_release',
      applicabilitySummary: { applies: 0, doesNotApply: 1, unknown: 1 },
    });
  });

  it('deduplicates self-referencing relations on the same norm key', () => {
    const report = checkCitationsAgainstRelease('§ 12 SGB II', baseRelease, { asOfDate: '2026-07-01' });
    expect(report.addresses[0]).toMatchObject({
      status: 'in_release',
      linkedRelationCount: 1,
      applicabilitySummary: { applies: 1, doesNotApply: 0, unknown: 0 },
    });
  });

  it('marks external statutes and bare citations without a law as external_unindexed', () => {
    const report = checkCitationsAgainstRelease('§ 536 BGB sowie § 22', baseRelease);
    expect(report.addresses.map(a => ({ formatted: a.formatted, status: a.status }))).toEqual([
      { formatted: '§ 536 BGB', status: 'external_unindexed' },
      { formatted: '§ 22', status: 'external_unindexed' },
    ]);
  });

  it('preserves original UTF-16 spans across invisible characters and line-end hyphenation', () => {
    const text = 'Vorab\u200B nach § 44 Abs. 1 Sozialgesetz-\nbuch Zehntes Buch.';
    const report = checkCitationsAgainstRelease(text, baseRelease);
    expect(report.addresses).toHaveLength(1);
    const entry = report.addresses[0];
    expect(entry.quote).toBe(text.slice(entry.start, entry.end));
    expect(entry.status).toBe('in_release');
    expect(entry.matchedNormKeys).toEqual(['sgb10_44_1']);
  });

  it('rejects invalid asOfDate and keeps the German notice free of promise words', () => {
    expect(() => checkCitationsAgainstRelease('§ 12 SGB II', baseRelease, { asOfDate: '2026-02-29' }))
      .toThrow(RangeError);
    const report = checkCitationsAgainstRelease('§ 12 SGB II', baseRelease);
    expect(() => assertKeinVersprechen(report.noticeDe)).not.toThrow();
  });

  it('grounds plural §§ multi-paragraph citations without phantom Satz numbers', () => {
    const report = checkCitationsAgainstRelease(
      'Gemäß §§ 22 Abs. 1 Satz 9, 40 Abs. 1 Satz 2 Nr. 2 SGB II.',
      baseRelease,
    );
    expect(report.citationCount).toBe(1);
    expect(report.addresses).toHaveLength(2);
    expect(report.counts.in_release).toBe(2);
    expect(report.addresses[0]).toMatchObject({
      formatted: '§ 22 Abs. 1 Satz 9 SGB II',
      status: 'in_release',
      matchGranularity: 'absatz',
      matchedNormKeys: ['sgb2_22_1'],
    });
    expect(report.addresses[1]).toMatchObject({
      formatted: '§ 40 Abs. 1 Satz 2 Nr. 2 SGB II',
      status: 'in_release',
      matchGranularity: 'satz',
      matchedNormKeys: ['sgb2_40'],
    });
  });
});
