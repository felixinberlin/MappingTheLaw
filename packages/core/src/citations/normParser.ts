// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Pure German statutory citation parser ("§ 31a Abs. 1 Satz 2 SGB II") following the Handbuch der Rechtsförmlichkeit
// (Rn. 77–83): units in rank, lists/ranges ("bis", "und", "oder"), SGB books by numeral/digit/ordinal, and exact
// UTF-16 spans after stripping invisible characters and joining line-end hyphenation. No DOM, network, or clock.

/** Words that follow a hyphen at a line end without being its second half: "Widerspruchs- oder Klageverfahren". */
const CONJUNCTIONS = new Set(['und', 'oder', 'bzw', 'sowie', 'als', 'bis']);
const INVISIBLE_CHAR = /[\u00AD\u200B-\u200D\u2060\uFEFF]/u;
const NEEDS_CHAR_NORMALIZATION = /[\u00AD\u200B-\u200D\u2060\uFEFF\uFB00-\uFB06\u00A0\u202F]|\u0308/u;
const LINE_HYPHEN = /(?<=\p{L})-[ \t\u00A0]*(?:\r\n|\r|\n)[ \t\u00A0]*(?=(\p{Ll}+))/gu;

const LIGATURES: Readonly<Record<string, string>> = {
  '\uFB00': 'ff',
  '\uFB01': 'fi',
  '\uFB02': 'fl',
  '\uFB03': 'ffi',
  '\uFB04': 'ffl',
  '\uFB05': 'ft',
  '\uFB06': 'st',
};

const NFD_UMLAUTS: Readonly<Record<string, string>> = {
  a: 'ä',
  o: 'ö',
  u: 'ü',
  A: 'Ä',
  O: 'Ö',
  U: 'Ü',
};

export interface NormalizedText {
  text: string;
  at: number[];
  endAt: number[];
}

function normalizeChars(text: string): NormalizedText | null {
  if (!NEEDS_CHAR_NORMALIZATION.test(text)) return null;
  const out: string[] = [];
  const at: number[] = [];
  const endAt: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (INVISIBLE_CHAR.test(ch)) continue;
    if (ch === '\u00A0' || ch === '\u202F') {
      out.push(' ');
      at.push(i);
      endAt.push(i + 1);
      continue;
    }
    const lig = LIGATURES[ch];
    if (lig) {
      for (const c of lig) {
        out.push(c);
        at.push(i);
        endAt.push(i + 1);
      }
      continue;
    }
    if (text[i + 1] === '\u0308' && Object.prototype.hasOwnProperty.call(NFD_UMLAUTS, ch)) {
      out.push(NFD_UMLAUTS[ch]);
      at.push(i);
      endAt.push(i + 2);
      i++;
      continue;
    }
    out.push(ch);
    at.push(i);
    endAt.push(i + 1);
  }
  at.push(text.length);
  endAt.push(text.length);
  return { text: out.join(''), at, endAt };
}

/**
 * Text with invisible characters removed, ligatures expanded, NFD German umlauts composed,
 * narrow/no-break spaces normalized, and line-end hyphenation joined, plus `at[i]` / `endAt[i]`
 * mapping each output character back to its UTF-16 span in the original text.
 */
export function joinHyphenation(text: string): NormalizedText {
  const clean = normalizeChars(text);
  const src = clean ? clean.text : text;
  const out: string[] = [];
  const at: number[] = [];
  const endAt: number[] = [];
  let from = 0;
  LINE_HYPHEN.lastIndex = 0;
  for (let m = LINE_HYPHEN.exec(src); m; m = LINE_HYPHEN.exec(src)) {
    if (CONJUNCTIONS.has(m[1])) continue;
    for (let i = from; i < m.index; i++) {
      out.push(src[i]);
      at.push(clean ? clean.at[i] : i);
      endAt.push(clean ? clean.endAt[i] : i + 1);
    }
    from = m.index + m[0].length;
  }
  for (let i = from; i < src.length; i++) {
    out.push(src[i]);
    at.push(clean ? clean.at[i] : i);
    endAt.push(clean ? clean.endAt[i] : i + 1);
  }
  at.push(text.length);
  endAt.push(text.length);
  return { text: out.join(''), at, endAt };
}

export const UNIT_LEVELS = ['absatz', 'satz', 'nummer', 'buchstabe'] as const;
export type UnitLevel = typeof UNIT_LEVELS[number];

export interface NormAddress {
  /** "SGB II", "SGB X", "SGG", "BGB" …; null when the text names no law for this citation. */
  law: string | null;
  /** "31a" */
  paragraph: string;
  absatz?: string;
  satz?: string;
  nummer?: string;
  buchstabe?: string;
}

export interface CitationSpan {
  kind: 'span';
  page: number;
  start: number;
  end: number;
  quote: string;
}

export interface NormCitation extends CitationSpan {
  addresses: NormAddress[];
  /** "ff.": the following paragraphs are meant too. */
  following: boolean;
}

export interface UnsupportedCitationFragment {
  kind: 'unsupported';
  /** UTF-16 offsets into the original title, with an exclusive end. */
  start: number;
  end: number;
  quote: string;
}

export interface NormTitleAnalysis {
  addresses: NormAddress[];
  /** Address indices where a new group introduced by "i. V. m." begins. */
  chainStarts: number[];
  diagnostics: UnsupportedCitationFragment[];
}

export interface ReadingPageInput {
  page: number;
  text: string;
}

export interface FindCitationsOptions {
  /** Maximum number of citations to emit (defaults to 500). */
  maxFacts?: number;
  /** Maximum character span length per extracted citation quote (defaults to 500). */
  maxQuoteChars?: number;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];
const ORDINALS = ['Erst', 'Zweit', 'Dritt', 'Viert', 'Fünft', 'Sechst', 'Siebt', 'Acht', 'Neunt', 'Zehnt', 'Elft', 'Zwölft', 'Dreizehnt', 'Vierzehnt'];
const SGB_SLUG: Partial<Record<string, string>> = { I: 'sgb_1', II: 'sgb_2', III: 'sgb_3', IV: 'sgb_4', V: 'sgb_5', VI: 'sgb_6', VII: 'sgb_7', VIII: 'sgb_8', IX: 'sgb_9_2018', X: 'sgb_10', XI: 'sgb_11', XII: 'sgb_12', XIV: 'sgb_14' };
const ORD = `(?:${ORDINALS.join('|')})(?:e[snrm]?)?`;
const BUCH = 'Buch(?:e?s)?';
const SGBW = 'Sozialgesetzbuch(?:e?s)?';
const ECHO = `(?:\\s*(?:\\(|[-–]\\s*)SGB\\s+[IVX]+\\s*\\)?)?`;

interface LawRule { regex: RegExp; law: (m: RegExpExecArray) => string }
const sgbFromOrdinal = (word: string) => ROMAN[ORDINALS.findIndex(o => word.startsWith(o))];
const LAWS: LawRule[] = [
  { regex: new RegExp(`(?:SGB|Sozialgesetzbuch)\\s*(?:-\\s*)?(XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|1[0-4]|[1-9])(?![\\p{L}\\p{N}])${ECHO}`, 'uy'),
    law: m => `SGB ${/^\d/.test(m[1]) ? ROMAN[Number(m[1]) - 1] : m[1]}` },
  { regex: new RegExp(`${SGBW}\\s*(?:[–-]\\s*[^()\\n]{1,60}?\\s*[–-]\\s*)?\\(\\s*SGB\\s+(XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|1[0-4]|[1-9])\\s*\\)`, 'uy'),
    law: m => `SGB ${/^\d/.test(m[1]) ? ROMAN[Number(m[1]) - 1] : m[1]}` },
  { regex: new RegExp(`(${ORD})\\s+${BUCH}(?:\\s+(?:des\\s+)?${SGBW})?${ECHO}`, 'uy'), law: m => `SGB ${sgbFromOrdinal(m[1])}` },
  { regex: new RegExp(`${SGBW}\\s*[-–]?\\s*(${ORD})\\s+${BUCH}${ECHO}`, 'uy'), law: m => `SGB ${sgbFromOrdinal(m[1])}` },
  { regex: /(?:SGG|Sozialgerichtsgesetz(?:e?s)?)(?:\s*\(SGG\))?/uy, law: () => 'SGG' },
  { regex: /(?:BGB|Bürgerliche[ns]?\s+Gesetzbuch(?:e?s)?)(?:\s*\(BGB\))?/uy, law: () => 'BGB' },
  { regex: /(?:AO|Abgabenordnung)(?![\p{L}\p{N}])/uy, law: () => 'AO' },
  { regex: /(?:EStG|Einkommens?steuergesetz(?:e?s)?)/uy, law: () => 'EStG' },
  { regex: /(?:UStG|Umsatzsteuergesetz(?:e?s)?)/uy, law: () => 'UStG' },
  { regex: /(?:GewO|Gewerbeordnung)/uy, law: () => 'GewO' },
  { regex: /(?:WoGG|Wohngeldgesetz(?:e?s)?)/uy, law: () => 'WoGG' },
  { regex: /(?:BKGG|Bundeskindergeldgesetz(?:e?s)?)/uy, law: () => 'BKGG' },
  { regex: /VwZG/uy, law: () => 'VwZG' },
  { regex: /(?:BEEG|Bundeselterngeld- und Elternzeitgesetz(?:e?s)?)(?:\s*\(BEEG\))?(?![\p{L}\p{N}])/uy, law: () => 'BEEG' },
  { regex: /(?:VwVG|Verwaltungs-?[Vv]ollstreckungsgesetz(?:e?s)?)(?:\s*\(VwVG\))?(?![\p{L}\p{N}])/uy, law: () => 'VwVG' },
  { regex: /(?:Alg\s?II-V|ALG\s?II-V)/uy, law: () => 'Alg II-V' },
  { regex: /(?:GrusiGV|Grundsicherungsgeld-?[Vv]erordnung|Bürgergeld-?[Vv]erordnung|Bürgergeld-V)(?![\p{L}\p{N}])/uy, law: () => 'GrusiGV' },
  { regex: /(?:StGB|Strafgesetzbuch(?:e?s)?)(?:\s*\(StGB\))?(?![\p{L}\p{N}])/uy, law: () => 'StGB' },
  { regex: /(?:KSchG|Kündigungsschutzgesetz(?:e?s)?)(?:\s*\(KSchG\))?(?![\p{L}\p{N}])/uy, law: () => 'KSchG' },
  { regex: /(?:GwG|Geldwäschegesetz(?:e?s)?)(?:\s*\(GwG\))?(?![\p{L}\p{N}])/uy, law: () => 'GwG' },
  { regex: /(?:PflegeZG|Pflegezeitgesetz(?:e?s)?)(?:\s*\(PflegeZG\))?(?![\p{L}\p{N}])/uy, law: () => 'PflegeZG' },
  { regex: /EheG(?![\p{L}\p{N}])/uy, law: () => 'EheG' },
  { regex: /AufenthG/uy, law: () => 'AufenthG' },
  { regex: /AsylbLG/uy, law: () => 'AsylbLG' },
  { regex: /AsylG/uy, law: () => 'AsylG' },
];

const LAW_SLUG: Partial<Record<string, string>> = { SGG: 'sgg', BGB: 'bgb', AO: 'ao_1977', EStG: 'estg', UStG: 'ustg_1980', GewO: 'gewo', WoGG: 'wogg', BKGG: 'bkgg_1996', VwZG: 'vwzg_2005', BEEG: 'beeg', VwVG: 'vwvg', 'Alg II-V': 'algiiv_2008', StGB: 'stgb', KSchG: 'kschg', GwG: 'gwg_2017', PflegeZG: 'pflegezg', AufenthG: 'aufenthg_2004', AsylbLG: 'asylblg', AsylG: 'asylvfg_1992' };
const slugOf = (law: string): string | null => (law.startsWith('SGB ') ? SGB_SLUG[law.slice(4)] : LAW_SLUG[law]) ?? null;

/** The official paragraph on gesetze-im-internet.de, or null for a law it does not publish under a known name. */
export function lawUrl(address: Pick<NormAddress, 'law' | 'paragraph'>): string | null {
  const slug = address.law && slugOf(address.law);
  return slug ? `https://www.gesetze-im-internet.de/${slug}/__${address.paragraph}.html` : null;
}

type Token =
  | { kind: 'sec'; double: boolean }
  | { kind: 'num'; value: string }
  | { kind: 'letter'; value: string }
  | { kind: 'unit'; level: UnitLevel }
  | { kind: 'sep'; value: 'list' | 'range' | 'chain' | 'following' }
  | { kind: 'law'; law: string };

const SEC = /§§?/y;
const NUM = /(\d{1,4})(?:\s?(?!(?:i\.\s?V\.\s?m|f\.))([a-z])(?![\p{L}\p{N}]))?/uy;
const SLASH_LIST = /\/(?=\d)/uy;
const LETTER = /([a-z])(?![\p{L}\p{N}.])/uy;
const UNITS: { regex: RegExp; level: UnitLevel }[] = [
  { regex: /(?:Absatz|Absätze|Abs\.?)(?![\p{L}])/uy, level: 'absatz' },
  { regex: /(?:Satz|Sätze|S\.)(?![\p{L}])/uy, level: 'satz' },
  { regex: /(?:Nummer|Nummern|Nr\.|Ziffer|Ziff\.)(?![\p{L}])/uy, level: 'nummer' },
  { regex: /(?:Buchstabe|Buchst\.|lit\.)(?![\p{L}])/uy, level: 'buchstabe' },
];
const SEPS: { regex: RegExp; value: Extract<Token, { kind: 'sep' }>['value'] }[] = [
  { regex: /(?:i\.\s?V\.\s?m\.?|in\s+Verbindung\s+mit)/uy, value: 'chain' },
  { regex: /(?:ff\.?|f\.)(?![\p{L}])/uy, value: 'following' },
  { regex: /(?:bis|[-–])(?![\p{L}])/uy, value: 'range' },
  { regex: /(?:,|und|oder|sowie|bzw\.?)(?![\p{L}])/uy, value: 'list' },
];
const SPACE = /[\s\u00A0]*/y;
const FILLER = /(?:des|der|dem|nach\s+dem|nach\s+der|gemäß|gem\.)(?![\p{L}])/uy;

const at = (regex: RegExp, text: string, pos: number): RegExpExecArray | null => { regex.lastIndex = pos; return regex.exec(text); };
function firstAt<R extends { regex: RegExp }>(rules: readonly R[], text: string, pos: number): { rule: R; m: RegExpExecArray } | null {
  for (const rule of rules) { const m = at(rule.regex, text, pos); if (m) return { rule, m }; }
  return null;
}

function tokenize(text: string, start: number): { tokens: Token[]; ends: number[] } {
  const tokens: Token[] = [];
  const ends: number[] = [];
  let pos = start;
  const push = (t: Token, end: number) => { tokens.push(t); ends.push(end); pos = end; };
  while (tokens.length < 200) {
    const space = at(SPACE, text, pos);
    const p = pos + (space ? space[0].length : 0);
    let m: RegExpExecArray | null;
    if ((m = at(SEC, text, p))) { push({ kind: 'sec', double: m[0] === '§§' }, p + m[0].length); continue; }
    if ((m = at(NUM, text, p))) { push({ kind: 'num', value: m[1] + (m.at(2) ?? '') }, p + m[0].length); continue; }
    const unit = firstAt(UNITS, text, p);
    if (unit) { push({ kind: 'unit', level: unit.rule.level }, p + unit.m[0].length); continue; }
    const law = firstAt(LAWS, text, p);
    if (law) { push({ kind: 'law', law: law.rule.law(law.m) }, p + law.m[0].length); continue; }
    const prev = tokens.at(-1);
    if (p === pos && prev?.kind === 'num' && (m = at(SLASH_LIST, text, p))) { push({ kind: 'sep', value: 'list' }, p + m[0].length); continue; }
    const sep = firstAt(SEPS, text, p);
    if (sep) { push({ kind: 'sep', value: sep.rule.value }, p + sep.m[0].length); continue; }
    if ((m = at(LETTER, text, p)) && (prev?.kind === 'sep' || (prev?.kind === 'unit' && prev.level === 'buchstabe'))) { push({ kind: 'letter', value: m[1] }, p + m[0].length); continue; }
    if ((m = at(FILLER, text, p)) && tokens.length) {
      const after = p + m[0].length + (at(SPACE, text, p + m[0].length)?.[0].length ?? 0);
      if (LAWS.some(l => at(l.regex, text, after))) { pos = p + m[0].length; continue; }
    }
    break;
  }
  return { tokens, ends };
}

interface Path { values: Partial<Record<UnitLevel, string[]>>; level: UnitLevel | null }
interface Ref { paragraph: string; paths: Path[]; law: string | null }

const MAX_EXPAND = 20;

function expandRange(from: string, to: string): string[] {
  const a = Number(from), b = Number(to);
  if (!/^\d+$/.test(from) || !/^\d+$/.test(to) || b < a || b - a >= MAX_EXPAND) return [from, to];
  return Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
}

function neuerPfad(ref: Ref, p: Path, rank: number): Path {
  const values: Path['values'] = {};
  for (const level of UNIT_LEVELS.slice(0, rank)) if (p.values[level]) values[level] = [p.values[level].at(-1)!];
  const fresh: Path = { values, level: null };
  ref.paths.push(fresh);
  return fresh;
}

function expandAddresses(refs: Ref[], chainBoundaries: ReadonlySet<number>) {
  const addresses: NormAddress[] = [];
  const chainStarts: number[] = [];

  // Visit units in citation order and stop as soon as the output is full.
  function append(path: Path, address: NormAddress, depth: number): void {
    const level = UNIT_LEVELS[depth];
    if (level === undefined) {
      addresses.push(address);
      return;
    }
    const values = path.values[level];
    if (!values) return append(path, address, depth + 1);
    for (const value of values) {
      append(path, { ...address, [level]: value }, depth + 1);
      if (addresses.length === MAX_EXPAND) break;
    }
  }

  for (const [index, ref] of refs.entries()) {
    if (addresses.length === MAX_EXPAND) break;
    if (chainBoundaries.has(index)) chainStarts.push(addresses.length);
    for (const path of ref.paths) {
      append(path, { law: ref.law, paragraph: ref.paragraph }, 0);
      if (addresses.length === MAX_EXPAND) break;
    }
  }
  return { addresses, chainStarts };
}

function parse(tokens: readonly Token[]) {
  const refs: Ref[] = [];
  const chainBoundaries = new Set<number>();
  let groupStart = 0;
  let inDoubleSec = false;
  let pendingRange = false;
  let afterSep = false;
  let following = false;
  let used = 0;
  const path = () => refs.at(-1)?.paths.at(-1);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const ref = refs.at(-1);
    if (t.kind === 'sec') {
      const next = tokens.at(i + 1);
      if (next?.kind !== 'num') break;
      inDoubleSec = t.double;
      refs.push({ paragraph: next.value, paths: [{ values: {}, level: null }], law: null });
      i++; used = i + 1; afterSep = false; pendingRange = false;
      continue;
    }
    if (!ref) break;
    if (t.kind === 'num') {
      const p = path()!;
      if (p.level === null) {
        if (!afterSep) break;
        if (pendingRange) for (const n of expandRange(ref.paragraph, t.value).slice(1)) refs.push({ paragraph: n, paths: [{ values: {}, level: null }], law: null });
        else refs.push({ paragraph: t.value, paths: [{ values: {}, level: null }], law: null });
      } else {
        const next = tokens.at(i + 1);
        const afterNext = tokens.at(i + 2);
        const startsNewParagraph = inDoubleSec && afterSep && !pendingRange
          && next?.kind === 'unit'
          && UNIT_LEVELS.indexOf(next.level) <= UNIT_LEVELS.indexOf(p.level)
          && afterNext?.kind === (next.level === 'buchstabe' ? 'letter' : 'num');
        if (startsNewParagraph) {
          refs.push({ paragraph: t.value, paths: [{ values: {}, level: null }], law: null });
        } else {
          const list = p.values[p.level]!;
          if (pendingRange) list.push(...expandRange(list.at(-1)!, t.value).slice(1));
          else if (afterSep) list.push(t.value);
          else break;
        }
      }
      afterSep = false; pendingRange = false; used = i + 1;
      continue;
    }
    if (t.kind === 'letter' && path()!.level === 'buchstabe' && afterSep) {
      path()!.values.buchstabe!.push(t.value);
      afterSep = false; used = i + 1;
      continue;
    }
    if (t.kind === 'letter') {
      const base = /^(\d+)[a-z]$/.exec(ref.paragraph);
      if (!base || path()!.level !== null) break;
      refs.push({ paragraph: base[1] + t.value, paths: [{ values: {}, level: null }], law: null });
      afterSep = false; used = i + 1;
      continue;
    }
    if (t.kind === 'unit') {
      const next = tokens.at(i + 1);
      if (next?.kind !== (t.level === 'buchstabe' ? 'letter' : 'num')) break;
      const p = path()!;
      const rank = UNIT_LEVELS.indexOf(t.level);
      const target = p.level !== null && rank <= UNIT_LEVELS.indexOf(p.level) ? neuerPfad(ref, p, rank) : p;
      target.values[t.level] = [next.value];
      target.level = t.level;
      i++; afterSep = false; pendingRange = false; used = i + 1;
      continue;
    }
    if (t.kind === 'sep') {
      if (t.value === 'following') { following = true; used = i + 1; continue; }
      if (t.value === 'chain') {
        groupStart = refs.length;
        chainBoundaries.add(groupStart);
      }
      pendingRange = t.value === 'range';
      afterSep = true;
      continue;
    }
    if (groupStart < refs.length) {
      for (const r of refs) if (!r.law) r.law = t.law;
      groupStart = refs.length;
    }
    afterSep = false; used = i + 1;
  }
  return { ...expandAddresses(refs, chainBoundaries), following, used };
}

/** Every citation in the pages, in reading order, with its exact span in the unchanged page text. */
export function findNormCitations(pages: readonly ReadingPageInput[], options: FindCitationsOptions = {}): NormCitation[] {
  const maxFacts = options.maxFacts ?? 500;
  const maxQuoteChars = options.maxQuoteChars ?? 500;
  const out: NormCitation[] = [];
  for (const page of pages) {
    const joined = joinHyphenation(page.text);
    const text = joined.text;
    for (let from = text.indexOf('§'); from >= 0 && out.length < maxFacts; ) {
      const { tokens, ends } = tokenize(text, from);
      const { addresses, following, used } = parse(tokens);
      const endJoined = used ? ends[used - 1] : from + 1;
      if (addresses.length) {
        const start = joined.at[from];
        const end = joined.endAt[endJoined - 1];
        if (end - start <= maxQuoteChars) {
          out.push({ kind: 'span', page: page.page, start, end, quote: page.text.slice(start, end), addresses, following });
        }
      }
      from = text.indexOf('§', endJoined);
    }
  }
  return out;
}

/** Addresses of a curated norm title ("§ 41a Abs. 3 Satz 3–5 SGB II"). */
export function parseNormTitle(title: string): NormAddress[] {
  const start = title.indexOf('§');
  return start < 0 ? [] : parse(tokenize(title, start).tokens).addresses;
}

/** Analyse a curated title, retaining chain boundaries and reporting unparsed text. */
export function analyseNormTitle(title: string): NormTitleAnalysis {
  const start = title.indexOf('§');
  const { tokens, ends } = start < 0 ? { tokens: [], ends: [] } : tokenize(title, start);
  const { addresses, chainStarts, used } = parse(tokens);
  const diagnostics: UnsupportedCitationFragment[] = [];
  const unparsed = used ? [[0, start], [ends[used - 1], title.length]] : [[0, title.length]];
  for (const [from, to] of unparsed) {
    const fragment = title.slice(from, to);
    const quote = fragment.trim();
    if (!quote) continue;
    const start = from + fragment.length - fragment.trimStart().length;
    diagnostics.push({ kind: 'unsupported', start, end: start + quote.length, quote });
  }
  return { addresses, chainStarts, diagnostics };
}

/** "§ 31a Abs. 1 Satz 2 SGB II": an address written the short way letters use. */
export function formatAddress(a: NormAddress): string {
  const parts = [`§ ${a.paragraph}`];
  if (a.absatz) parts.push(`Abs. ${a.absatz}`);
  if (a.satz) parts.push(`Satz ${a.satz}`);
  if (a.nummer) parts.push(`Nr. ${a.nummer}`);
  if (a.buchstabe) parts.push(`Buchst. ${a.buchstabe}`);
  if (a.law) parts.push(a.law);
  return parts.join(' ');
}
