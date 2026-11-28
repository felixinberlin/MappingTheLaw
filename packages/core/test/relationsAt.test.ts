// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { relationsAt } from '../src/index.js';

const cooperation = {
  relations: [
    { id: 'mitwirkung', applicability: { mode: 'atemporal', from: null, until: null } },
    { id: 'untersuchung', applicability: { mode: 'open_ended', from: '2026-07-01' } },
    {
      id: 'nachweis',
      applicability: { mode: 'bounded', from: '2026-07-01', until: '2026-07-31' },
    },
    { id: 'grenze', applicability: { mode: 'unspecified' } },
  ],
};

describe('relationsAt', () => {
  it.each([
    ['2026-06-30', 'does_not_apply', 'does_not_apply'],
    ['2026-07-01', 'applies', 'applies'],
    ['2026-07-31', 'applies', 'applies'],
    ['2026-08-01', 'applies', 'does_not_apply'],
  ])('keeps both bounds inclusive on %s', (date, openEnded, bounded) => {
    expect(relationsAt(cooperation, date)).toEqual(
      cooperation.relations.map((relation, i) => ({
        relation,
        status: ['applies', openEnded, bounded, 'unknown'][i],
      })),
    );
  });

  it('handles synthetic housing benefit relations independently of the legal domain', () => {
    const housing = {
      relations: [
        { id: 'wohngeld-antrag', applicability: { mode: 'atemporal' } },
        {
          id: 'wohngeld-zeitraum',
          applicability: { mode: 'bounded', from: '2028-02-29', until: '2028-02-29' },
        },
        { id: 'wohngeld-nachweis', applicability: null },
      ],
    };
    expect(relationsAt(housing, '2028-02-29').map(result => result.status))
      .toEqual(['applies', 'applies', 'unknown']);
    expect(relationsAt(housing, '2028-03-01').map(result => result.status))
      .toEqual(['applies', 'does_not_apply', 'unknown']);
  });

  it('leaves malformed or unfamiliar applicability data unknown', () => {
    const relations = [
      { id: 'missing' },
      { id: 'unexpected-bound', applicability: { mode: 'atemporal', until: '2026-08-01' } },
      { id: 'missing-start', applicability: { mode: 'open_ended' } },
      { id: 'unexpected-end', applicability: { mode: 'open_ended', from: '2026-07-01', until: '2026-08-01' } },
      { id: 'invalid-start', applicability: { mode: 'open_ended', from: '2026-02-30' } },
      { id: 'backwards', applicability: { mode: 'bounded', from: '2026-08-01', until: '2026-07-01' } },
      { id: 'future-format', applicability: { mode: 'other', from: '2026-07-01' } },
    ];
    expect(relationsAt({ relations }, '2026-07-15').map(result => result.status))
      .toEqual(relations.map(() => 'unknown'));
  });

  it.each(['2026-02-29', '2026-7-01', '2026-07-01T00:00:00Z', ''])(
    'rejects the invalid query date %j',
    date => expect(() => relationsAt({ relations: [] }, date)).toThrow(RangeError),
  );
});
