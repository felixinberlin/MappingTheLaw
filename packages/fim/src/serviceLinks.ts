// SPDX-License-Identifier: Apache-2.0
// Links services of the FIM catalogue (Föderales Informationsmanagement) to
// norms: a service names its legal basis, and a norm of the graph has the same
// law and paragraph. Only lines with one clear reading count; everything else
// is reported as unread. A link says what FIM names. It says nothing about the
// graph's statements and is no expert review. Pure: no files, no network.
import { parseNormTitle } from '@mappingthelaw/core';
import { fimReleaseStatus } from './catalogue.js';

/** The fields of a FIM "Leistungssteckbrief" that are read; its texts are not. */
export interface FimService {
  leistungsschluessel: string;
  leistungsbezeichnung: string;
  rechtsgrundlagen: string | null;
  freigabe_status?: unknown;
}

export interface FimLegalReference {
  law: string;
  paragraph: string;
  /** Inside a named range such as "§§ 19-23", not named on its own. */
  inRange: boolean;
}

export interface FimServiceLink {
  /** Official service key, 14 digits starting with 99. */
  key: string;
  name: string;
  url: string;
  /** Status code of the catalogue, which also holds drafts. null: not stated, so unknown. */
  releaseStatus: number | null;
  norms: { normKey: string; inRange: boolean }[];
}

const BOOKS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];
const ORDINALS = ['Erste', 'Zweite', 'Dritte', 'Vierte', 'Fünfte', 'Sechste', 'Siebte', 'Achte', 'Neunte', 'Zehnte', 'Elfte', 'Zwölfte', 'Dreizehnte', 'Vierzehnte'];
const SERVICE_KEY = /^99\d{12}$/;
/**
 * Anything that changes what a line means: more laws, following paragraphs, other versions, exceptions.
 * Letters are checked as Unicode, because `\b` would find an "F" in "Fünftes".
 */
const UNCLEAR = /(?<![\p{L}])ff?(?![\p{L}])|folgend|i\.\s*V\.\s*m|i\.V\.m|in Verbindung|(?<![\p{L}])vgl|Fassung|außer|ohne|aufgehoben|analog|entsprechend|Artikel|(?<![\p{L}])Art\./iu;
const UNIT = String.raw`(?:Abs(?:\.|atz|ätze|ätzen)?|Satz|Sätze|S\.|Nummern?|Nrn?\.|Buchstaben?|Buchst\.|Halbsatz)`;
const VALUE = String.raw`(?:\d+[a-z]?|[a-z]{1,2}\)?)`;
const UNITS = String.raw`(?:\s*,?\s*${UNIT}\s*${VALUE}(?:\s*(?:,|und|oder|bis|-|–)\s*${VALUE}(?!\w))*)*`;
const ONE = new RegExp(String.raw`^§\s*(\d+)\s?([a-z])?(?!\w)${UNITS}\s*$`);
const RANGE = /^§§\s*(\d+)\s*(?:-|–|bis)\s*(\d+)\s*$/;
/** A law's name starts at the first of these words. */
const LAW_START = /(?:des |der )?(?:Sozialgesetzbuch|SGB|Sozialgerichtsgesetz|SGG|(?:Erste|Zweite|Dritte|Vierte|Fünfte|Sechste|Siebte|Achte|Neunte|Zehnte|Elfte|Zwölfte|Dreizehnte|Vierzehnte)[sn] Buch)/;
const MAX_RANGE = 30;

/** The one law a name stands for; null when it names none, several or something else as well. */
function lawOf(name: string): string | null {
  const books = new Set<string>();
  for (const match of name.matchAll(/(?:SGB\)?|Buch)\s*\(?\s*(X?I?V|X?V?I{1,3}|I?X)(?![A-Za-z])/g)) books.add(match[1]!);
  ORDINALS.forEach((ordinal, i) => { if (new RegExp(`(?<![\\p{L}])${ordinal}[sn] Buch`, 'u').test(name)) books.add(BOOKS[i]!); });
  const court = /Sozialgerichtsgesetz|(?<![\p{L}])SGG(?![\p{L}])/u.test(name);
  if (court) return books.size === 0 ? 'SGG' : null;
  if (books.size !== 1) return null;
  const [book] = books;
  return BOOKS.includes(book!) ? `SGB ${book}` : null;
}

/** Reads one line of a legal basis; null when it has no single clear reading. */
export function readFimLine(line: string): FimLegalReference[] | null {
  const text = line.replace(/[ \s]+/g, ' ').trim();
  const start = LAW_START.exec(text);
  if (!start || start.index === 0 || UNCLEAR.test(text) || (text.match(/§+/g) ?? []).length !== 1) return null;
  const law = lawOf(text.slice(start.index));
  if (!law) return null;
  const place = text.slice(0, start.index).trim().replace(/\s*,$/, '');
  const one = ONE.exec(place);
  if (one) return [{ law, paragraph: `${one[1]}${one[2] ?? ''}`, inRange: false }];
  const range = RANGE.exec(place);
  if (!range) return null;
  const [from, to] = [Number(range[1]), Number(range[2])];
  if (to <= from || to - from > MAX_RANGE) return null;
  // Whole numbers only: whether "§§ 19-23" includes a § 22a is not certain.
  return Array.from({ length: to - from + 1 }, (_, i) => ({ law, paragraph: String(from + i), inRange: true }));
}

export function readFimLegalBasis(text: string | null): { references: FimLegalReference[]; unread: number } {
  const lines = (text ?? '').split('\n').filter(line => line.trim());
  const read = lines.map(readFimLine);
  return { references: read.flatMap(r => r ?? []), unread: read.filter(r => r === null).length };
}

/** The public page of a service. */
export const fimServiceUrl = (key: string): string => {
  if (!SERVICE_KEY.test(key)) throw new Error('Not a FIM service key');
  return `https://fimportal.de/leistung-steckbriefe/${key}`;
};

/**
 * Services that name a paragraph of the graph, by law and paragraph only (a norm for one subsection is linked through
 * its paragraph). A norm whose citation names several paragraphs is left out. Sorted, so the same input gives the same result.
 */
export function linkFimServices(
  services: readonly FimService[],
  norms: readonly { key: string; fundstelle: string }[],
): { links: FimServiceLink[]; services: number; unreadLines: number } {
  const byParagraph = new Map<string, string[]>();
  for (const norm of norms) {
    const places = new Set(parseNormTitle(norm.fundstelle).map(a => `${a.law ?? ''}|${a.paragraph}`));
    const [place] = places;
    if (places.size === 1 && place) byParagraph.set(place, [...byParagraph.get(place) ?? [], norm.key]);
  }
  let unreadLines = 0;
  const links: FimServiceLink[] = [];
  const seen = new Set<string>();
  for (const service of services) {
    const { references, unread } = readFimLegalBasis(service.rechtsgrundlagen);
    unreadLines += unread;
    if (!SERVICE_KEY.test(service.leistungsschluessel) || seen.has(service.leistungsschluessel)) continue;
    seen.add(service.leistungsschluessel);
    const found = new Map<string, boolean>();
    for (const { law, paragraph, inRange } of references)
      for (const key of byParagraph.get(`${law}|${paragraph}`) ?? []) found.set(key, (found.get(key) ?? true) && inRange);
    if (found.size === 0) continue;
    links.push({
      key: service.leistungsschluessel,
      name: service.leistungsbezeichnung.replace(/\s+/g, ' ').trim(),
      url: fimServiceUrl(service.leistungsschluessel),
      releaseStatus: fimReleaseStatus(service.freigabe_status),
      norms: [...found].sort(([a], [b]) => (a < b ? -1 : 1)).map(([normKey, inRange]) => ({ normKey, inRange })),
    });
  }
  return { links: links.sort((a, b) => (a.key < b.key ? -1 : 1)), services: services.length, unreadLines };
}
