// SPDX-License-Identifier: Apache-2.0
// Offline parser for official German LegalDocML.de 1.9 / RIS Regelungstext XML files.
// Pure library: no files, no network, no clock. Rejects DTD/ENTITY declarations and
// legacy prototype namespaces; error messages never repeat raw XML content.

export const LEGALDOCML_RIS_NAMESPACE = "http://rechtsinformationen.bund.de/schema/norm/0.1";
export const MAX_LEGALDOCML_BYTES = 5 * 1024 * 1024;

export interface LegalDocMlParagraph {
  readonly eId: string;
  readonly numText: string;
  readonly number: string | null;
  /** Wording without markup, number included. Every tag becomes a space, so list items never run together. */
  readonly text: string;
}

export interface LegalDocMlArticle {
  readonly eId: string;
  readonly numText: string;
  readonly number: string | null;
  readonly heading: string;
  readonly repealed: boolean;
  /** Wording of the whole article without markup, number and heading included. */
  readonly text: string;
  readonly paragraphs: readonly LegalDocMlParagraph[];
}

export interface LegalDocMlDocument {
  readonly namespace: string;
  readonly workEli: string;
  readonly workDate: string | null;
  readonly expressionEli: string;
  readonly expressionDate: string | null;
  readonly expressionVersion: string | null;
  readonly expressionLanguage: string | null;
  readonly manifestationEli: string | null;
  readonly manifestationDate: string | null;
  readonly title: string;
  readonly abbreviations: readonly string[];
  readonly articles: readonly LegalDocMlArticle[];
}

const UNSAFE_XML_DECLARATION = /<!(?:DOCTYPE|ENTITY|ELEMENT|ATTLIST)\b/i;

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (whole, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (whole, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/&amp;/g, "&");
}

function stripTags(fragment: string): string {
  return decodeXmlEntities(fragment.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (let match = attrRe.exec(raw); match !== null; match = attrRe.exec(raw)) {
    attrs[match[1]!] = decodeXmlEntities(match[2] ?? match[3] ?? "");
  }
  return attrs;
}

function extractTagBlocks(
  xml: string,
  localName: string,
): Array<{ attrs: Record<string, string>; inner: string }> {
  const re = new RegExp(
    `<(?:[A-Za-z0-9_-]+:)?${localName}\\b([^>]*?)(?:\\/>|>([\\s\\S]*?)<\\/(?:[A-Za-z0-9_-]+:)?${localName}>)`,
    "gi",
  );
  const out: Array<{ attrs: Record<string, string>; inner: string }> = [];
  for (let match = re.exec(xml); match !== null; match = re.exec(xml)) {
    out.push({
      attrs: parseAttributes(match[1] ?? ""),
      inner: match[2] ?? "",
    });
  }
  return out;
}

function extractFirstBlock(xml: string, localName: string): { attrs: Record<string, string>; inner: string } | null {
  const re = new RegExp(
    `<(?:[A-Za-z0-9_-]+:)?${localName}\\b([^>]*?)(?:\\/>|>([\\s\\S]*?)<\\/(?:[A-Za-z0-9_-]+:)?${localName}>)`,
    "i",
  );
  const match = xml.match(re);
  if (!match) return null;
  return { attrs: parseAttributes(match[1] ?? ""), inner: match[2] ?? "" };
}

function extractElementText(xml: string, localName: string): string {
  const block = extractFirstBlock(xml, localName);
  return block ? stripTags(block.inner) : "";
}

function parseArticleNumber(numText: string): string | null {
  const match = numText.match(/^§\s*(\d+[a-z]?)\b/i);
  return match ? match[1]!.toLowerCase() : null;
}

function parseParagraphNumber(numText: string): string | null {
  const match = numText.match(/^\((\d+[a-z]?)\)$/i);
  return match ? match[1]!.toLowerCase() : null;
}

function extractFrbrMeta(sectionXml: string | null): {
  uri: string | null;
  date: string | null;
  version: string | null;
  language: string | null;
} {
  if (!sectionXml) return { uri: null, date: null, version: null, language: null };
  const uri = extractFirstBlock(sectionXml, "FRBRuri")?.attrs.value ?? null;
  const date = extractFirstBlock(sectionXml, "FRBRdate")?.attrs.date ?? null;
  const version = extractFirstBlock(sectionXml, "FRBRversionNumber")?.attrs.value ?? null;
  const language = extractFirstBlock(sectionXml, "FRBRlanguage")?.attrs.language ?? null;
  return { uri, date, version, language };
}

/** Parse an official RIS / LegalDocML.de 1.9 XML string without network or DTD expansion. */
export function parseLegalDocMl(xml: string): LegalDocMlDocument {
  if (typeof xml !== "string" || xml.trim() === "") {
    throw new Error("LegalDocML XML must not be empty");
  }
  if (Buffer.byteLength(xml, "utf8") > MAX_LEGALDOCML_BYTES) {
    throw new Error("LegalDocML XML exceeds maximum size limit");
  }
  if (UNSAFE_XML_DECLARATION.test(xml)) {
    throw new Error("LegalDocML XML must not contain DTD or entity declarations");
  }

  const root = extractFirstBlock(xml, "akomaNtoso");
  if (!root) {
    throw new Error("Missing akomaNtoso root element");
  }
  const namespace = Object.entries(root.attrs).find(
    ([key, value]) => (key === "xmlns" || key.startsWith("xmlns:")) && value === LEGALDOCML_RIS_NAMESPACE,
  )?.[1];
  if (!namespace) {
    throw new Error("Unsupported LegalDocML namespace: expected RIS norm/0.1");
  }

  const identification = extractFirstBlock(xml, "identification");
  if (!identification) {
    throw new Error("Missing LegalDocML identification block");
  }

  const work = extractFrbrMeta(extractFirstBlock(identification.inner, "FRBRWork")?.inner ?? null);
  const expression = extractFrbrMeta(extractFirstBlock(identification.inner, "FRBRExpression")?.inner ?? null);
  const manifestation = extractFrbrMeta(extractFirstBlock(identification.inner, "FRBRManifestation")?.inner ?? null);

  if (!work.uri || !expression.uri) {
    throw new Error("Missing FRBRWork or FRBRExpression URI");
  }

  const title = extractElementText(xml, "docTitle");
  const abbreviations = [...new Set(
    extractTagBlocks(xml, "abkuerzung")
      .map((block) => stripTags(block.inner))
      .filter(Boolean),
  )];

  const articles: LegalDocMlArticle[] = [];
  for (const articleBlock of extractTagBlocks(xml, "article")) {
    const eId = articleBlock.attrs.eId ?? "";
    if (!eId) continue;

    // Read the article's own <num> and <heading> before any child <paragraph> elements.
    const firstParagraphOffset = articleBlock.inner.search(/<(?:[A-Za-z0-9_-]+:)?paragraph\b/i);
    const headerSlice = firstParagraphOffset >= 0
      ? articleBlock.inner.slice(0, firstParagraphOffset)
      : articleBlock.inner;
    const numText = extractElementText(headerSlice, "num");
    const heading = extractElementText(headerSlice, "heading");
    const paragraphs: LegalDocMlParagraph[] = extractTagBlocks(articleBlock.inner, "paragraph")
      .map((p) => {
        const pId = p.attrs.eId ?? "";
        const pNumText = extractElementText(p.inner, "num");
        return {
          eId: pId,
          numText: pNumText,
          number: parseParagraphNumber(pNumText),
          text: stripTags(p.inner),
        };
      })
      .filter((p) => p.eId !== "");

    articles.push({
      eId,
      numText,
      number: parseArticleNumber(numText),
      heading,
      repealed: heading.toLowerCase() === "(weggefallen)",
      text: stripTags(articleBlock.inner),
      paragraphs,
    });
  }

  return {
    namespace,
    workEli: work.uri,
    workDate: work.date,
    expressionEli: expression.uri,
    expressionDate: expression.date,
    expressionVersion: expression.version,
    expressionLanguage: expression.language,
    manifestationEli: manifestation.uri,
    manifestationDate: manifestation.date,
    title,
    abbreviations,
    articles,
  };
}
