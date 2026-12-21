// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { diffRelationsBetweenDates, inspectRelationPeriods } from '../src/index.js';

const reformRelease = {
  concepts: [
    { id: 'OLD', validity: { from: '2023-01-01', until: '2026-06-30' } },
    { id: 'NEW', validity: { from: '2026-07-01', until: null } },
    { id: 'OPEN', validity: null },
  ],
  relations: [
    {
      id: 'rel-expired',
      s: 'concept:OLD',
      p: 'governed_by',
      o: 'norm:old',
      applicability: { mode: 'bounded', from: '2023-01-01', until: '2026-06-30' },
    },
    {
      id: 'rel-activated',
      s: 'concept:NEW',
      p: 'governed_by',
      o: 'norm:new',
      applicability: { mode: 'open_ended', from: '2026-07-01' },
    },
    {
      id: 'rel-always',
      s: 'concept:OPEN',
      p: 'governed_by',
      o: 'norm:base',
      applicability: { mode: 'atemporal', from: null, until: null },
    },
    {
      id: 'rel-future',
      s: 'concept:NEW',
      p: 'requires',
      o: 'concept:OPEN',
      applicability: { mode: 'open_ended', from: '2027-01-01' },
    },
    {
      id: 'rel-unspecified',
      s: 'concept:OLD',
      p: 'related_to',
      o: 'concept:OPEN',
      applicability: { mode: 'unspecified' },
    },
    {
      id: 'rel-h1-conflict',
      s: 'concept:OLD',
      p: 'governed_by',
      o: 'norm:transition',
      applicability: { mode: 'open_ended', from: '2026-07-01' },
    },
  ],
};

describe('diffRelationsBetweenDates', () => {
  it('partitions all relations across a 2026-06-30 -> 2026-07-01 cutover in input order', () => {
    const diff = diffRelationsBetweenDates(reformRelease, '2026-06-30', '2026-07-01');
    expect(diff.beforeDate).toBe('2026-06-30');
    expect(diff.afterDate).toBe('2026-07-01');
    expect(diff.activated.map(r => r.id)).toEqual(['rel-activated', 'rel-h1-conflict']);
    expect(diff.expired.map(r => r.id)).toEqual(['rel-expired']);
    expect(diff.unchangedActive.map(r => r.id)).toEqual(['rel-always']);
    expect(diff.unchangedInactive.map(r => r.id)).toEqual(['rel-future']);
    expect(diff.unspecifiedOrUnknown.map(r => r.id)).toEqual(['rel-unspecified']);

    const allIds = [
      ...diff.activated,
      ...diff.expired,
      ...diff.unchangedActive,
      ...diff.unchangedInactive,
      ...diff.unspecifiedOrUnknown,
    ].map(r => r.id);
    expect(new Set(allIds).size).toBe(reformRelease.relations.length);
    expect(allIds).toHaveLength(reformRelease.relations.length);
  });

  it('rejects invalid beforeDate or afterDate values', () => {
    expect(() => diffRelationsBetweenDates(reformRelease, '2026-02-29', '2026-07-01')).toThrow(RangeError);
    expect(() => diffRelationsBetweenDates(reformRelease, '2026-06-30', 'invalid')).toThrow(RangeError);
  });
});

describe('inspectRelationPeriods', () => {
  it('reports H1 disjoint conflicts, missing concept/edge periods, and endpoints outside date', () => {
    const checks = inspectRelationPeriods(reformRelease, '2026-07-01');
    const byId = new Map(checks.map(c => [c.relation.id, c]));

    // Edge starts 2026-07-01 while subject concept OLD ends 2026-06-30.
    expect(byId.get('rel-h1-conflict')).toMatchObject({
      missingSlots: [],
      conflict: {
        earlierSlot: 's',
        until: '2026-06-30',
        laterSlot: 'edge',
        from: '2026-07-01',
      },
      endpointsOutsideDate: ['s'],
    });

    // Norm endpoints are ignored; atemporal edge adds no bound and is not marked missing.
    expect(byId.get('rel-always')).toMatchObject({
      missingSlots: ['s'],
      conflict: null,
      endpointsOutsideDate: [],
    });

    // Unspecified edge + concept without validity report both missing slots.
    expect(byId.get('rel-unspecified')).toMatchObject({
      missingSlots: ['edge', 'o'],
      conflict: null,
      endpointsOutsideDate: [],
    });

    // Inactive edge on 2026-07-01 reports no endpointsOutsideDate.
    expect(byId.get('rel-expired')).toMatchObject({
      missingSlots: [],
      conflict: null,
      endpointsOutsideDate: [],
    });
  });

  it('rejects invalid query dates', () => {
    expect(() => inspectRelationPeriods(reformRelease, '2026-13-01')).toThrow(RangeError);
  });

  it('flags malformed concept validity ranges as missing rather than throwing', () => {
    const checks = inspectRelationPeriods({
      concepts: [{ id: 'BAD', validity: { from: '2026-08-01', until: '2026-07-01' } }],
      relations: [
        {
          id: 'rel-bad',
          s: 'concept:BAD',
          p: 'governed_by',
          o: 'norm:x',
          applicability: { mode: 'atemporal' },
        },
      ],
    });
    expect(checks[0].missingSlots).toEqual(['s']);
    expect(checks[0].conflict).toBeNull();
  });
});
