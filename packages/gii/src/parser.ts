// SPDX-License-Identifier: Apache-2.0
// Offline reader for the federal statute XML published by gesetze-im-internet.de (gii-norm.dtd 1.01).
// Pure library: no files, no network, no clock. Accepts only the official DOCTYPE line and rejects any
// other declaration; error messages never repeat raw XML content.

export const GII_DTD = "https://www.gesetze-im-internet.de/dtd/1.01/gii-norm.dtd";
export const MAX_GII_BYTES = 40 * 1024 * 1024;

export interface GiiAbsatz {
  /** "1", "1a" … or null when the paragraph has a single unnumbered text. */
  readonly number: string | null;
  /** Wording without markup, number included. Every tag becomes a space, so list items never run together. */
  readonly text: string;
  /**
   * Sentences counted as statutes count them ("Satz"), found by a cautious rule: a full stop followed by a capital
   * letter, unless the full stop ends a number ("15. Lebensjahr") or a known abbreviation ("Abs.", "Nr.", "S."). A list
   * belongs to the sentence that introduces it. Heuristic: check a sentence number against the text before relying on it.
   */
  readonly sentences: readonly string[];
}

export interface GiiNorm {
  /** As printed: "§ 7", "§ 22a", "Art 2", "Anlage 1". */
  readonly designation: string;
  /** "7", "22a" for paragraphs and articles; null otherwise. */
  readonly number: string | null;
  readonly title: string | null;
  /** True when the whole provision is marked "(weggefallen)" or "(aufgehoben)". */
  readonly repealed: boolean;
  readonly text: string;
  readonly absaetze: readonly GiiAbsatz[];
}

export interface GiiLaw {
  /** Official abbreviation as printed in the file, e.g. "SGB 2". */
  readonly abbreviation: string;
  /** Official short name ("amtabk"), e.g. "SGB X", "GrusiGV"; null when the file has none. */
  readonly officialAbbreviation: string | null;
  readonly title: string;
  readonly doknr: string;
  /** Build date of the file (YYYY-MM-DD), from the builddate attribute. */
  readonly buildDate: string | null;
  /** The status lines ("Neuf", "Stand", "Hinweis" …) as "type: comment". */
  readonly status: readonly string[];
  readonly norms: readonly GiiNorm[];
}

const DECLARATION = /<!(?:DOCTYPE|ENTITY|ELEMENT|ATTLIST)\b[^>]*>/gi;
/** The official DOCTYPE; some files name the DTD over http. */
const OFFICIAL_DOCTYPES = new Set([`<!DOCTYPE dokumente SYSTEM "${GII_DTD}">`, `<!DOCTYPE dokumente SYSTEM "${GII_DTD.replace("https:", "http:")}">`]);

function decodeEntities(input: string): string {
  return input
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&shy;/g, "\u00ad")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (whole, n: string) => codePoint(Number.parseInt(n, 10), whole))
    .replace(/&#x([0-9a-fA-F]+);/g, (whole, n: string) => codePoint(Number.parseInt(n, 16), whole))
    .replace(/&amp;/g, "&");
}
function codePoint(code: number, fallback: string): string {
  return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : fallback;
}

/** Wording without markup; every tag becomes a space, soft hyphens disappear. */
export function plainText(fragment: string): string {
  return decodeEntities(fragment.replace(/<[^>]+>/g, " "))
    .replace(/­/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .trim();
}

function first(xml: string, tag: string): string | null {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(xml);
  return match ? match[1]! : null;
}

/** Top-level <P> elements of a fragment; nested P elements stay inside their parent. */
function topLevelParagraphs(content: string): string[] {
  const out: string[] = [];
  const tag = /<(\/?)P(?:\s[^>]*)?(\/?)>/g;
  let depth = 0;
  let start = -1;
  for (let m = tag.exec(content); m !== null; m = tag.exec(content)) {
    if (m[2] === "/") continue;
    if (m[1] === "") {
      if (depth === 0) start = m.index + m[0].length;
      depth += 1;
    } else if (depth > 0) {
      depth -= 1;
      if (depth === 0 && start >= 0) out.push(content.slice(start, m.index));
    }
  }
  return out;
}

const ABBREVIATIONS = new Set([
  "abs", "nr", "art", "s", "satz", "buchst", "bzw", "z", "b", "ff", "vgl", "u", "v", "d", "i", "m", "g", "a", "f",
  "bgbl", "gem", "lit", "ggf", "inkl", "evtl", "sog", "usw", "etc", "kap", "anl", "abschn", "dr", "nrn", "bek", "idf",
]);

const CITED_NUMBER = /(?:§§?|\b(?:Abs|Absatz|Absätze|Nr|Nrn|Nummer|Nummern|Satz|Sätze|Art|Artikel|Buchst|Buchstabe|Halbsatz)\.?)\s+\d+[a-z]?(?:\s+(?:bis|und|oder)\s+\d+[a-z]?)?$/;

export interface SentenceOptions {
  /** false: the count used before 22.12.2026, which joined a sentence starting with "§" to the one before it. */
  readonly provisionStarts?: boolean;
}

/** Splits an Absatz into sentences; see GiiAbsatz.sentences for the rule and its limits. */
export function splitSentences(text: string, { provisionStarts = true }: SentenceOptions = {}): string[] {
  const body = text.replace(/^\(\d+[a-z]?\)\s*/, "");
  const sentences: string[] = [];
  let start = 0;
  // A sentence may also start with a provision: "… worden ist. § 7 Absatz 1 … sind nicht anzuwenden."
  const boundary = provisionStarts ? /\.\s+(?=[A-ZÄÖÜ„"]|§§?\s*\d)/g : /\.\s+(?=[A-ZÄÖÜ„"])/g;
  for (let m = boundary.exec(body); m !== null; m = boundary.exec(body)) {
    const before = body.slice(start, m.index);
    const lastToken = /([A-Za-zÄÖÜäöüß]+|\d+)$/.exec(before)?.[1] ?? "";
    // "15. Lebensjahr" is an ordinal; "nach Abs. 2 Nr. 1. Satz 2 …" ends a sentence with a cited number.
    if (/^\d+$/.test(lastToken) && !CITED_NUMBER.test(before)) continue;
    if (ABBREVIATIONS.has(lastToken.toLowerCase())) continue;
    sentences.push(body.slice(start, m.index + 1).trim());
    start = m.index + m[0].length;
  }
  const rest = body.slice(start).trim();
  if (rest) sentences.push(rest);
  return sentences;
}

function parseNorm(xml: string, options?: SentenceOptions): GiiNorm | null {
  const meta = first(xml, "metadaten") ?? "";
  const designationRaw = first(meta, "enbez");
  if (designationRaw === null) return null;
  const designation = plainText(designationRaw);
  if (/^Inhaltsübersicht$/i.test(designation)) return null;
  const number = /^(?:§|Art\.?|Artikel)\s*(\d+[a-z]*)$/.exec(designation)?.[1] ?? null;
  const titleRaw = first(meta, "titel");
  const title = titleRaw === null ? null : plainText(titleRaw) || null;
  const content = first(first(xml, "textdaten") ?? "", "Content") ?? "";
  const paragraphs = topLevelParagraphs(content).map(plainText).filter((t) => t !== "");
  const text = paragraphs.join(" ");
  const absaetze: GiiAbsatz[] = [];
  for (const paragraph of paragraphs) {
    const numbered = /^\((\d+[a-z]?)\)\s/.exec(paragraph);
    if (numbered || absaetze.length === 0) {
      absaetze.push({ number: numbered ? numbered[1]! : null, text: paragraph, sentences: [] });
    } else {
      // An unnumbered paragraph after a numbered one continues it (e.g. text after a table).
      const last = absaetze.pop()!;
      absaetze.push({ ...last, text: `${last.text} ${paragraph}` });
    }
  }
  const withSentences = absaetze.map((a) => ({ ...a, sentences: splitSentences(a.text, options) }));
  const repealed = /^\((?:weggefallen|aufgehoben)\)$|^-$/.test(text) || (title !== null && /^\((?:weggefallen|aufgehoben)\)$/.test(title));
  return { designation, number, title, repealed, text, absaetze: withSentences };
}

/** Parses one gii-norm XML file (one law). */
export function parseGiiLaw(xml: string, options?: SentenceOptions): GiiLaw {
  if (typeof xml !== "string" || xml.trim() === "") throw new Error("Empty GII input.");
  if (xml.length > MAX_GII_BYTES) throw new Error("GII input is larger than the limit.");
  for (const declaration of xml.match(DECLARATION) ?? []) {
    if (!OFFICIAL_DOCTYPES.has(declaration)) throw new Error("GII input contains a declaration other than the official DOCTYPE.");
  }
  const root = /<dokumente\b([^>]*)>/.exec(xml);
  if (!root) throw new Error("GII input has no <dokumente> root.");
  const doknr = /doknr="([^"]+)"/.exec(root[1]!)?.[1] ?? "";
  const build = /builddate="(\d{4})(\d{2})(\d{2})/.exec(root[1]!);
  const norms = [...xml.matchAll(/<norm\b[^>]*>[\s\S]*?<\/norm>/g)].map((m) => m[0]);
  if (norms.length === 0) throw new Error("GII input has no <norm> elements.");
  const head = first(norms[0]!, "metadaten") ?? "";
  const status = [...head.matchAll(/<standangabe\b[^>]*>([\s\S]*?)<\/standangabe>/g)].map((m) => {
    const type = plainText(first(m[1]!, "standtyp") ?? "");
    const comment = plainText(first(m[1]!, "standkommentar") ?? "");
    return `${type}: ${comment}`;
  });
  return {
    abbreviation: plainText(first(head, "jurabk") ?? ""),
    officialAbbreviation: first(head, "amtabk") === null ? null : plainText(first(head, "amtabk")!),
    title: plainText(first(head, "langue") ?? first(head, "kurzue") ?? ""),
    doknr,
    buildDate: build ? `${build[1]}-${build[2]}-${build[3]}` : null,
    status,
    norms: norms.map((norm) => parseNorm(norm, options)).filter((n): n is GiiNorm => n !== null),
  };
}

/** The paragraph or article with this number ("7", "22a"), or undefined. */
export function findNorm(law: GiiLaw, number: string): GiiNorm | undefined {
  return law.norms.find((n) => n.number === number);
}

/** The Absatz with this number, or the single unnumbered text when number is null. */
export function findAbsatz(norm: GiiNorm, number: string | null): GiiAbsatz | undefined {
  return norm.absaetze.find((a) => a.number === number);
}
