// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
import { describe, expect, it } from 'vitest';
import { analyseNormTitle, findNormCitations, formatAddress, joinHyphenation, lawUrl, parseNormTitle } from '../src/citations/index.js';

const read = (text: string, opts?: Parameters<typeof findNormCitations>[1]) =>
  findNormCitations([{ page: 1, text }], opts).map(c => c.addresses.map(formatAddress));

describe('citation grammar (Handbuch der Rechtsförmlichkeit, Rn. 77–83)', () => {
  it('reads units in rank, lists, ranges, ordinals, and chains', () => {
    expect(read('nach § 31a Absatz 1 Satz 2 Nummer 3 SGB II')).toEqual([['§ 31a Abs. 1 Satz 2 Nr. 3 SGB II']]);
    expect(read('gem. § 31 Abs. 1 S. 1 Nr. 2 SGB II')).toEqual([['§ 31 Abs. 1 Satz 1 Nr. 2 SGB II']]);
    expect(read('§ 2 Absatz 3 Satz 1 Nummer 2 Buchstabe a SGB X')).toEqual([['§ 2 Abs. 3 Satz 1 Nr. 2 Buchst. a SGB X']]);
    expect(read('§§ 60 - 65 Erstes Buch Sozialgesetzbuch (SGB I)')).toEqual([['§ 60 SGB I', '§ 61 SGB I', '§ 62 SGB I', '§ 63 SGB I', '§ 64 SGB I', '§ 65 SGB I']]);
    expect(read('§ 2 Absatz 5 Satz 2 und 3, Absatz 6 SGB II')).toEqual([['§ 2 Abs. 5 Satz 2 SGB II', '§ 2 Abs. 5 Satz 3 SGB II', '§ 2 Abs. 6 SGB II']]);
    expect(read('§ 7 des Neunten Buches ist anzuwenden')).toEqual([['§ 7 SGB IX']]);
    expect(read('§ 24 SGB 10')).toEqual([['§ 24 SGB X']]);
    expect(read('§ 40 Abs. 2 Nr. 4 SGB II i. V. m. § 331 SGB III')).toEqual([['§ 40 Abs. 2 Nr. 4 SGB II', '§ 331 SGB III']]);
  });

  it('quotes original text across line-end hyphenation and preserves conjunction hyphens', () => {
    const text = 'nach § 31a Abs. 1 Sozialgesetz-\nbuch Zweites Buch wird';
    const [c] = findNormCitations([{ page: 1, text }]);
    expect(c.quote).toBe(text.slice(c.start, c.end));
    expect(c.addresses.map(formatAddress)).toEqual(['§ 31a Abs. 1 SGB II']);
    expect(joinHyphenation('Widerspruchs-\noder Klageverfahren').text).toContain('Widerspruchs-');
  });

  it('respects maxFacts and maxQuoteChars options', () => {
    const two = findNormCitations([{ page: 1, text: '§ 10 SGB I und § 11 SGB I' }], { maxFacts: 1 });
    expect(two).toHaveLength(1);
    const short = findNormCitations([{ page: 1, text: '§ 31a Abs. 1 SGB II' }], { maxQuoteChars: 4 });
    expect(short).toEqual([]);
  });

  it('parses norm titles and builds official gesetze-im-internet.de URLs', () => {
    expect(parseNormTitle('§ 41a Abs. 3 Satz 3 SGB II').map(formatAddress)).toEqual(['§ 41a Abs. 3 Satz 3 SGB II']);
    expect(lawUrl({ law: 'SGB II', paragraph: '31a' })).toBe('https://www.gesetze-im-internet.de/sgb_2/__31a.html');
    expect(lawUrl({ law: 'GrusiGV', paragraph: '1' })).toBeNull();
    expect(lawUrl({ law: null, paragraph: '31' })).toBeNull();
  });

  it('resolves residence provisions separately from the same paragraph in SGB II', () => {
    const [address] = parseNormTitle('§ 12a Abs. 1 Satz 1 AufenthG');
    expect(formatAddress(address!)).toBe('§ 12a Abs. 1 Satz 1 AufenthG');
    expect(lawUrl(address!)).toBe('https://www.gesetze-im-internet.de/aufenthg_2004/__12a.html');
    expect(parseNormTitle('§ 24 AufenthG und § 24 SGB II').map(formatAddress))
      .toEqual(['§ 24 AufenthG', '§ 24 SGB II']);
  });

  it('preserves chain boundaries after expanding lists and ranges', () => {
    const title = '§§ 60–62 SGB I i. V. m. § 24 SGB X in Verbindung mit § 40 SGB II und § 41a SGB II';
    const result = analyseNormTitle(title);
    expect(result.addresses.map(formatAddress)).toEqual([
      '§ 60 SGB I', '§ 61 SGB I', '§ 62 SGB I', '§ 24 SGB X', '§ 40 SGB II', '§ 41a SGB II',
    ]);
    expect(result.addresses).toEqual(parseNormTitle(title));
    expect(result.chainStarts).toEqual([3, 4]);
    expect(result.diagnostics).toEqual([]);
  });

  it('keeps the first 20 addresses in order across nested unit ranges and chains', () => {
    const title = '§ 1 SGB I i. V. m. § 2 Abs. 1–20 Satz 1–20 Nr. 1–20 SGB II i. V. m. § 3 SGB X';
    const result = analyseNormTitle(title);
    const expected = ['§ 1 SGB I', ...Array.from({ length: 19 }, (_, i) => `§ 2 Abs. 1 Satz 1 Nr. ${i + 1} SGB II`)];
    expect(result.addresses.map(formatAddress)).toEqual(expected);
    expect(result.chainStarts).toEqual([1]);
    expect(read(title)).toEqual([expected]);
  });

  it('reports unsupported fragments with original title offsets', () => {
    expect(analyseNormTitle('  Art. 13 DSGVO  ')).toEqual({
      addresses: [],
      chainStarts: [],
      diagnostics: [{ kind: 'unsupported', start: 2, end: 15, quote: 'Art. 13 DSGVO' }],
    });
    const title = 'Art. 13 DSGVO und § 24 SGB X i. V. m. Art. 15 DSGVO';
    const result = analyseNormTitle(title);
    expect(result.addresses.map(formatAddress)).toEqual(['§ 24 SGB X']);
    expect(result.chainStarts).toEqual([]);
    expect(result.diagnostics.map(({ start, end, quote }) => {
      expect(title.slice(start, end)).toBe(quote);
      return quote;
    })).toEqual(['Art. 13 DSGVO und', 'i. V. m. Art. 15 DSGVO']);
    expect(analyseNormTitle('§ 99 UnbekG').diagnostics[0]?.quote).toBe('UnbekG');
    expect(analyseNormTitle('  ').diagnostics).toEqual([]);
  });
});
