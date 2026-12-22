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

  it('handles i. V. m. chains without swallowing i as a paragraph suffix and shares trailing law', () => {
    expect(read('§ 59 i. V. m. § 309 SGB III')).toEqual([['§ 59 SGB III', '§ 309 SGB III']]);
    expect(read('§ 59 i.V.m. § 309 SGB III')).toEqual([['§ 59 SGB III', '§ 309 SGB III']]);
    const chain = analyseNormTitle('§ 32 i.V.m. § 31b SGB II');
    expect(chain.addresses.map(formatAddress)).toEqual(['§ 32 SGB II', '§ 31b SGB II']);
    expect(chain.chainStarts).toEqual([1]);

    const mixed = analyseNormTitle('§§ 45, 47, 48 Abs. 1 S. 2 Nr. 2 i.V.m. § 50 SGB X');
    expect(mixed.addresses.map(formatAddress)).toEqual([
      '§ 45 SGB X', '§ 47 SGB X', '§ 48 Abs. 1 Satz 2 Nr. 2 SGB X', '§ 50 SGB X',
    ]);
    expect(mixed.chainStarts).toEqual([3]);

    const bareChain = analyseNormTitle('§ 76 in Verbindung mit 69 SGB X');
    expect(bareChain.addresses.map(formatAddress)).toEqual(['§ 76 SGB X', '§ 69 SGB X']);
    expect(bareChain.chainStarts).toEqual([1]);

    // Distinct explicit laws on each side of a chain stay distinct.
    const distinct = analyseNormTitle('§ 59 SGB II i. V. m. § 309 Abs. 2 SGB III');
    expect(distinct.addresses.map(formatAddress)).toEqual(['§ 59 SGB II', '§ 309 Abs. 2 SGB III']);
    expect(distinct.chainStarts).toEqual([1]);

    // A prefix law appearing right after i. V. m. before the next § must not jump backwards.
    const prefixLaw = analyseNormTitle('SGB III § 88 ff. i.V.m. SGB II § 16');
    expect(prefixLaw.addresses.map(formatAddress)).not.toContain('§ 88 SGB II');
    expect(prefixLaw.addresses[0]).toEqual({ law: null, paragraph: '88' });
  });

  it('recognizes singular f. without swallowing f as a paragraph suffix while preserving § 16f', () => {
    const [single] = findNormCitations([{ page: 1, text: '§ 60 f. SGB I' }]);
    expect(single.following).toBe(true);
    expect(single.addresses.map(formatAddress)).toEqual(['§ 60 SGB I']);

    const [attached] = findNormCitations([{ page: 1, text: '§ 179f. SGB III' }]);
    expect(attached.following).toBe(true);
    expect(attached.addresses.map(formatAddress)).toEqual(['§ 179 SGB III']);

    const [lettered] = findNormCitations([{ page: 1, text: '§ 16f SGB II' }]);
    expect(lettered.following).toBe(false);
    expect(lettered.addresses.map(formatAddress)).toEqual(['§ 16f SGB II']);
  });

  it('reads compact slash-separated paragraph lists without absorbing spaced dates', () => {
    expect(read('§ 45/48 SGB X')).toEqual([['§ 45 SGB X', '§ 48 SGB X']]);
    expect(read('§ 159/161 SGB III')).toEqual([['§ 159 SGB III', '§ 161 SGB III']]);
    expect(read('§ 136 SGB III / 01.01.2025')).toEqual([['§ 136 SGB III']]);
    expect(read('§ 45 / 48 SGB X')).toEqual([['§ 45']]);
  });

  it('normalizes NFD umlauts, ligatures and narrow no-break spaces while keeping exact UTF-16 spans', () => {
    const nfd = 'siehe § 7 des Fu\u0308nften Buches.';
    const [c1] = findNormCitations([{ page: 1, text: nfd }]);
    expect(c1.addresses.map(formatAddress)).toEqual(['§ 7 SGB V']);
    expect(c1.quote).toBe(nfd.slice(c1.start, c1.end));

    const nfdEnd = 'gem. § 3 Bu\u0308rgergeld-V';
    const [c2] = findNormCitations([{ page: 1, text: nfdEnd }]);
    expect(c2.addresses.map(formatAddress)).toEqual(['§ 3 GrusiGV']);
    expect(c2.quote).toBe(nfdEnd.slice(c2.start, c2.end));

    const lig = 'nach §\u202F24\u202Fdes Fu\u0308n\uFB00ten?';
    expect(joinHyphenation('ﬁndet ﬂach').text).toBe('findet flach');
    expect(joinHyphenation(lig).text).toBe('nach § 24 des Fünfften?');
    const narrow = 'gem. §\u202F31a\u202FAbs.\u202F1\u202FSGB\u202FII';
    const [c3] = findNormCitations([{ page: 1, text: narrow }]);
    expect(c3.addresses.map(formatAddress)).toEqual(['§ 31a Abs. 1 SGB II']);
    expect(c3.quote).toBe(narrow.slice(c3.start, c3.end));
  });

  it('recognizes parenthetical SGB titles, renamed GrusiGV forms and additional federal statutes', () => {
    expect(read('§ 60 Sozialgesetzbuch – Allgemeiner Teil – (SGB I)')).toEqual([['§ 60 SGB I']]);
    expect(read('§ 3 Grundsicherungsgeld-Verordnung')).toEqual([['§ 3 GrusiGV']]);
    expect(read('§ 3 Bürgergeld-V')).toEqual([['§ 3 GrusiGV']]);
    expect(lawUrl({ law: 'GrusiGV', paragraph: '3' })).toBeNull();

    expect(read('§ 263 des Strafgesetzbuches')).toEqual([['§ 263 StGB']]);
    expect(lawUrl({ law: 'StGB', paragraph: '263' })).toBe('https://www.gesetze-im-internet.de/stgb/__263.html');
    expect(read('§ 4 KSchG, § 10 GwG, § 2 PflegeZG, § 1 EheG')).toEqual([[
      '§ 4 KSchG', '§ 10 GwG', '§ 2 PflegeZG', '§ 1 EheG',
    ]]);
    expect(lawUrl({ law: 'KSchG', paragraph: '4' })).toBe('https://www.gesetze-im-internet.de/kschg/__4.html');
    expect(lawUrl({ law: 'GwG', paragraph: '10' })).toBe('https://www.gesetze-im-internet.de/gwg_2017/__10.html');
    expect(lawUrl({ law: 'PflegeZG', paragraph: '2' })).toBe('https://www.gesetze-im-internet.de/pflegezg/__2.html');
  });

  it('recognizes BEEG and VwVG without reading other administrative laws as VwVG', () => {
    expect(read('§ 10 Abs. 5 BEEG und § 3 Abs. 3 VwVG')).toEqual([['§ 10 Abs. 5 BEEG', '§ 3 Abs. 3 VwVG']]);
    expect(read('§ 1 des Bundeselterngeld- und Elternzeitgesetzes (BEEG)')).toEqual([['§ 1 BEEG']]);
    expect(read('§ 3 des Verwaltungs-Vollstreckungsgesetzes (VwVG)')).toEqual([['§ 3 VwVG']]);
    expect(parseNormTitle('§ 28 VwVfG').some(a => a.law === 'VwVG')).toBe(false);
    expect(lawUrl(parseNormTitle('§ 10 Abs. 5 BEEG')[0])).toBe('https://www.gesetze-im-internet.de/beeg/__10.html');
    expect(lawUrl(parseNormTitle('§ 3 VwVG')[0])).toBe('https://www.gesetze-im-internet.de/vwvg/__3.html');
  });

  it('starts a new paragraph in plural §§ lists before same-or-higher units while preserving sub-unit lists', () => {
    const multi = analyseNormTitle('§§ 22 Abs. 1 Satz 9, 40 Abs. 1 Satz 2 Nr. 2 SGB II');
    expect(multi.addresses.map(formatAddress)).toEqual([
      '§ 22 Abs. 1 Satz 9 SGB II',
      '§ 40 Abs. 1 Satz 2 Nr. 2 SGB II',
    ]);
    expect(multi.addresses).toEqual(parseNormTitle('§§ 22 Abs. 1 Satz 9, 40 Abs. 1 Satz 2 Nr. 2 SGB II'));
    expect(multi.chainStarts).toEqual([]);
    expect(multi.diagnostics).toEqual([]);

    expect(read('§§ 45 Abs. 1, 48 Abs. 1 SGB X')).toEqual([['§ 45 Abs. 1 SGB X', '§ 48 Abs. 1 SGB X']]);
    expect(read('§§ 22 Abs. 1 Satz 9 und 40 Abs. 1 Satz 2 Nr. 2 SGB II')).toEqual([[
      '§ 22 Abs. 1 Satz 9 SGB II', '§ 40 Abs. 1 Satz 2 Nr. 2 SGB II',
    ]]);
    expect(read('§§ 31 Abs. 1, 31a Abs. 1 Satz 1, 31b Abs. 1 SGB II')).toEqual([[
      '§ 31 Abs. 1 SGB II', '§ 31a Abs. 1 Satz 1 SGB II', '§ 31b Abs. 1 SGB II',
    ]]);
    expect(read('§§ 40 Satz 1, 41 Satz 2 SGB II')).toEqual([['§ 40 Satz 1 SGB II', '§ 41 Satz 2 SGB II']]);
    expect(read('§§ 22 Abs. 1 Nr. 2, 37 Satz 1 SGB II')).toEqual([['§ 22 Abs. 1 Nr. 2 SGB II', '§ 37 Satz 1 SGB II']]);
    expect(read('§§ 11b Nr. 1, 12 Nr. 2 SGB II')).toEqual([['§ 11b Nr. 1 SGB II', '§ 12 Nr. 2 SGB II']]);
    expect(read('§§ 7 Buchst. a, 8 Buchst. b SGB II')).toEqual([['§ 7 Buchst. a SGB II', '§ 8 Buchst. b SGB II']]);
    expect(read('§§ 22 Abs. 1, 2, 40 Abs. 1 SGB II')).toEqual([[
      '§ 22 Abs. 1 SGB II', '§ 22 Abs. 2 SGB II', '§ 40 Abs. 1 SGB II',
    ]]);
    expect(read('§§ 22 Abs. 1/2, 40 Abs. 1 SGB II')).toEqual([[
      '§ 22 Abs. 1 SGB II', '§ 22 Abs. 2 SGB II', '§ 40 Abs. 1 SGB II',
    ]]);
    expect(read('§§ 22 Abs. 1–2, 40 Abs. 1 SGB II')).toEqual([[
      '§ 22 Abs. 1 SGB II', '§ 22 Abs. 2 SGB II', '§ 40 Abs. 1 SGB II',
    ]]);

    // A following single § resets plural multi-paragraph mode.
    const chained = analyseNormTitle('§§ 22 Abs. 1 Satz 9, 40 Abs. 1 SGB II i. V. m. § 45 Abs. 1, 2 SGB X');
    expect(chained.addresses.map(formatAddress)).toEqual([
      '§ 22 Abs. 1 Satz 9 SGB II',
      '§ 40 Abs. 1 SGB II',
      '§ 45 Abs. 1 SGB X',
      '§ 45 Abs. 2 SGB X',
    ]);
    expect(chained.chainStarts).toEqual([2]);

    // Exact UTF-16 span stays intact.
    const sentence = 'Gemäß §§ 22 Abs. 1 Satz 9, 40 Abs. 1 Satz 2 Nr. 2 SGB II gilt die Regel.';
    const [found] = findNormCitations([{ page: 1, text: sentence }]);
    expect(found.quote).toBe(sentence.slice(found.start, found.end));
    expect(found.addresses.map(formatAddress)).toEqual([
      '§ 22 Abs. 1 Satz 9 SGB II',
      '§ 40 Abs. 1 Satz 2 Nr. 2 SGB II',
    ]);

    // Negative / control cases: single §, plain §§ lists, lower-level refinements, and dangling unit.
    expect(read('§ 22 Abs. 1 Satz 1, 9 SGB II')).toEqual([['§ 22 Abs. 1 Satz 1 SGB II', '§ 22 Abs. 1 Satz 9 SGB II']]);
    expect(read('§ 3 Abs. 2, 3, 4, 7 GrusiGV')).toEqual([[
      '§ 3 Abs. 2 GrusiGV', '§ 3 Abs. 3 GrusiGV', '§ 3 Abs. 4 GrusiGV', '§ 3 Abs. 7 GrusiGV',
    ]]);
    expect(read('§§ 31, 31a, 32 SGB II')).toEqual([['§ 31 SGB II', '§ 31a SGB II', '§ 32 SGB II']]);
    const lowerLevel = parseNormTitle('§§ 22 Abs. 1, 2 Satz 1, 40 Abs. 1 SGB II');
    expect(lowerLevel.map(a => a.paragraph)).toEqual(['22', '22', '40']);
    expect(read('§§ 22 Abs. 1, 40 Abs.')).toEqual([['§ 22 Abs. 1', '§ 22 Abs. 40']]);
  });
});
