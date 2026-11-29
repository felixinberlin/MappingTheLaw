// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { fimServiceUrl, linkFimServices, readFimLegalBasis, readFimLine } from '../src/index.js';

const places = (line: string) => readFimLine(line)?.map(r => `${r.law} ${r.paragraph}${r.inRange ? '*' : ''}`) ?? null;

describe('reading a legal basis of FIM', () => {
  it.each([
    ['§ 37 Zweites Buch Sozialgesetzbuch (SGB II)', ['SGB II 37']],
    ['§ 41 Absatz 3 Zweites Buch Sozialgesetzbuch (SGB II)', ['SGB II 41']],
    ['§ 22 Absatz 7, 8 und 9 Sozialgesetzbuch (SGB) Zweites Buch (II)', ['SGB II 22']],
    ['§ 24 Absatz 3 Satz 1 Sozialgesetzbuch Zweites Buch (SGB II)', ['SGB II 24']],
    ['§ 25a Sozialgesetzbuch Fünftes Buch (SGB V)', ['SGB V 25a']],
    ['§16h SGB II', ['SGB II 16h']],
    ['§ 93 Sozialgesetzbuch Vierzehntes Buch - Soziale Entschädigung - (SGB XIV)', ['SGB XIV 93']],
    ['§ 75 Absatz 2 Sozialgerichtsgesetz (SGG)', ['SGG 75']],
    ['§§ 19-21  Zweites Buch Sozialgesetzbuch (SGB II)', ['SGB II 19*', 'SGB II 20*', 'SGB II 21*']],
    ['§§ 60 bis 61 SGB I', ['SGB I 60*', 'SGB I 61*']],
  ])('reads %s', (line, expected) => expect(places(line)).toEqual(expected));

  it.each([
    'Sozialgesetzbuch Zweites Buch (SGB II)', // no paragraph
    '§ 92c Sozialgesetzbuch Elftes Buch (SGB IV)', // two different books
    '§ 16 SGB II, § 88 SGB III',
    '§ 29 ff. SGB III',
    '§§ 34 f. SGB XII',
    '§§ 2 Abs. 3 i.V.m. 151 SGB IX',
    '§ 3 SGB XII in der am 31. Dezember 2023 geltenden Fassung',
    '§ 65 Abs. 2 Nr. 3 SGB IX i. V. m. SGB III',
    '§§ 340 Abs. 1 und Abs. 3, 352 SGB V',
    '§ 5 Wohngeldgesetz',
    '§§ 1 bis 500 SGB V',
    '§§ 23-19 SGB II',
    '§ 12 SGB XV', // no such book
    '',
  ])('leaves out %s', line => expect(places(line)).toBeNull());

  it('counts what it does not read', () => {
    expect(readFimLegalBasis('§ 37 SGB II\n\n§ 29 ff. SGB III\n')).toMatchObject({ references: [{ paragraph: '37' }], unread: 1 });
    expect(readFimLegalBasis(null)).toEqual({ references: [], unread: 0 });
  });
});

describe('linking services to norms', () => {
  const norms = [
    { key: 'sgb2_37', fundstelle: '§ 37 SGB II (Antragserfordernis)' },
    { key: 'sgb2_37_1', fundstelle: '§ 37 Abs. 1 SGB II' },
    { key: 'sgb12_37', fundstelle: '§ 37 SGB XII' },
    { key: 'sgb2_37_38', fundstelle: '§§ 37, 38 SGB II' },
  ];
  const service = (key: string, basis: string | null) => ({ leistungsschluessel: key, leistungsbezeichnung: ' Name  der Leistung ', rechtsgrundlagen: basis });

  it('links by law and paragraph, not by number alone, and skips norms with several paragraphs', () => {
    expect(linkFimServices([service('99000000000001', '§ 37 SGB II')], norms).links).toEqual([{
      key: '99000000000001', name: 'Name der Leistung', url: 'https://fimportal.de/leistung-steckbriefe/99000000000001', releaseStatus: null,
      norms: [{ normKey: 'sgb2_37', inRange: false }, { normKey: 'sgb2_37_1', inRange: false }],
    }]);
  });
  it('prefers a paragraph named on its own over a range, in any order', () => {
    for (const basis of ['§§ 36-38 SGB II\n§ 37 SGB II', '§ 37 SGB II\n§§ 36-38 SGB II'])
      expect(linkFimServices([service('99000000000001', basis)], norms).links[0]!.norms.every(n => !n.inRange)).toBe(true);
  });
  it('gives the same result in any order, and skips wrong keys, repeats and services without a match', () => {
    const list = [service('99000000000002', '§ 37 SGB II'), service('99000000000001', '§ 37 SGB XII'), service('99000000000001', '§ 37 SGB II'), service('javascript:alert(1)', '§ 37 SGB II'), service('99000000000003', null)];
    expect(linkFimServices(list, norms).links.map(l => l.key)).toEqual(['99000000000001', '99000000000002']);
  });
  it('keeps the publication status, and leaves a missing or unknown one open', () => {
    const status = (freigabe_status: unknown) =>
      linkFimServices([{ ...service('99000000000001', '§ 37 SGB II'), freigabe_status }], norms).links[0]!.releaseStatus;
    expect([status('6'), status(1), status(null), status('gold'), status(9)]).toEqual([6, 1, null, null, null]);
  });
  it('builds addresses from official keys only', () => {
    expect(() => fimServiceUrl('../x')).toThrow('Not a FIM service key');
  });
});
