// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { mapFederalNormReferences } from '../src/index.js';
import lookup from '../../../docs/notes/federal-norm-lookup.json' with { type: 'json' };

describe('federal norm references', () => {
  it('includes every Mitwirkung paragraph and marks the unverified identifiers unresolved', () => {
    expect(lookup.mitwirkungKeys).toEqual([
      'sgb1_60', 'sgb1_61', 'sgb1_62', 'sgb1_63', 'sgb1_64', 'sgb1_65', 'sgb1_65a', 'sgb1_66', 'sgb1_67',
    ]);
    const mapped = mapFederalNormReferences(lookup.mitwirkungKeys, lookup.verified);
    expect(Object.keys(mapped)).toEqual(lookup.mitwirkungKeys);
    expect(Object.values(mapped)).toEqual(Array(9).fill('unresolved'));
  });

  it('preserves the observed work, expression and paragraph identifiers for § 59 SGB II', () => {
    expect(mapFederalNormReferences(['sgb2_59'], lookup.verified).sgb2_59).toEqual({
      workEli: 'https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955',
      expressionEli: 'https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu',
      paragraphId: 'https://testphase.rechtsinformationen.bund.de/v1/legislation/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu#art-z59',
      elementId: 'art-z59',
      paragraphHtml: 'https://testphase.rechtsinformationen.bund.de/v1/legislation/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1/art-z59.html',
    });
  });

  it('limits the result to requested keys and ignores inherited properties', () => {
    const mapped = mapFederalNormReferences(['sgb2_591', 'constructor'], lookup.verified);
    expect(mapped).toEqual({ sgb2_591: 'unresolved', constructor: 'unresolved' });
    expect(Object.hasOwn(mapped, 'sgb2_59')).toBe(false);
  });
});
