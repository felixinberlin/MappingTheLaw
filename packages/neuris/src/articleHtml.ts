// SPDX-License-Identifier: Apache-2.0
// Pure, XSS-safe parser for single-article HTML responses from NeuRIS (`.../art-z*.html`).
// Strips <script>, <style>, comments, and markup; never emits raw HTML.

export const MAX_NEURIS_HTML_BYTES = 1024 * 1024;

export interface NeurisParsedParagraph {
  readonly id: string | null;
  readonly num: string | null;
  readonly text: string;
}

export interface NeurisParsedArticle {
  readonly articleId: string | null;
  readonly numText: string | null;
  readonly heading: string | null;
  readonly paragraphs: readonly NeurisParsedParagraph[];
  readonly text: string;
}

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  nbsp: " ",
  sect: "§",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  amp: "&",
  auml: "ä",
  ouml: "ö",
  uuml: "ü",
  szlig: "ß",
  Auml: "Ä",
  Ouml: "Ö",
  Uuml: "Ü",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  bdquo: "„",
  ldquo: "“",
  sbquo: "‚",
  lsquo: "‘",
  rsquo: "’",
  laquo: "«",
  raquo: "»",
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (whole, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (whole, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/&([A-Za-z]+);/g, (whole, name: string) => NAMED_ENTITIES[name] ?? whole);
}

function stripDangerousContainers(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<script\b[\s\S]*$/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<style\b[\s\S]*$/gi, " ");
}

function stripNonTextAndTags(fragment: string): string {
  const withoutDangerous = stripDangerousContainers(fragment);
  return decodeHtmlEntities(withoutDangerous.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function extractBalancedElement(html: string, startTagIndex: number): { outer: string; inner: string } | null {
  const openMatch = html.slice(startTagIndex).match(/^<([A-Za-z0-9-]+)\b[^>]*>/);
  if (!openMatch) return null;
  const tagName = openMatch[1]!.toLowerCase();
  const openEnd = startTagIndex + openMatch[0].length;
  const tokenRe = new RegExp(`<(\\/?)${tagName}\\b[^>]*>`, "gi");
  tokenRe.lastIndex = openEnd;
  let depth = 1;
  for (let match = tokenRe.exec(html); match !== null; match = tokenRe.exec(html)) {
    const isClose = match[1] === "/";
    const selfClosing = !isClose && match[0].endsWith("/>");
    if (isClose) {
      depth -= 1;
      if (depth === 0) {
        return {
          outer: html.slice(startTagIndex, tokenRe.lastIndex),
          inner: html.slice(openEnd, match.index),
        };
      }
    } else if (!selfClosing) {
      depth += 1;
    }
  }
  return null;
}

function extractFirstClassText(html: string, className: string): string | null {
  const re = new RegExp(`<([A-Za-z0-9-]+)\\b[^>]*class\\s*=\\s*["'][^"']*\\b${className}\\b[^"']*["'][^>]*>`, "i");
  const match = re.exec(html);
  if (!match) return null;
  const block = extractBalancedElement(html, match.index);
  const text = stripNonTextAndTags(block?.inner ?? "");
  return text || null;
}

function extractParagraphNumberFromText(text: string): string | null {
  const match = text.match(/^\((\d+[a-z]?)\)/i);
  return match ? match[1]!.toLowerCase() : null;
}

/**
 * Parses a NeuRIS single-article HTML snippet into structured plain-text blocks.
 * Strips `<script>`, `<style>`, and all markup so downstream callers never inject raw HTML.
 */
export function parseNeurisArticleHtml(html: string): NeurisParsedArticle {
  if (typeof html !== "string" || html.trim() === "") {
    throw new Error("NeuRIS article HTML must not be empty");
  }
  if (html.length > MAX_NEURIS_HTML_BYTES || new TextEncoder().encode(html).byteLength > MAX_NEURIS_HTML_BYTES) {
    throw new Error("NeuRIS article HTML exceeds maximum size limit");
  }

  const sanitizedHtml = stripDangerousContainers(html);
  const articleIdMatch = sanitizedHtml.match(/\bid\s*=\s*["'](art-[^"'_\s]+)["']/i);
  const articleId = articleIdMatch ? articleIdMatch[1]! : null;

  const numText =
    extractFirstClassText(sanitizedHtml, "akn-num") ??
    (() => {
      const h1 = sanitizedHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
      const raw = h1 ? stripNonTextAndTags(h1[1]!) : "";
      return raw || null;
    })();
  const heading =
    extractFirstClassText(sanitizedHtml, "akn-heading") ??
    (() => {
      const h2 = sanitizedHtml.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
      const raw = h2 ? stripNonTextAndTags(h2[1]!) : "";
      return raw || null;
    })();

  const paragraphs: NeurisParsedParagraph[] = [];
  const absTagRe = /<[A-Za-z0-9-]+\b[^>]*\bid\s*=\s*["'](art-[^"']*_abs-[^"']*)["'][^>]*>/gi;
  for (let match = absTagRe.exec(sanitizedHtml); match !== null; match = absTagRe.exec(sanitizedHtml)) {
    const block = extractBalancedElement(sanitizedHtml, match.index);
    const text = stripNonTextAndTags(block?.inner ?? "");
    if (!text) continue;
    const explicitNum = extractFirstClassText(block?.inner ?? "", "akn-num");
    const num =
      explicitNum?.match(/(\d+[a-z]?)/i)?.[1]?.toLowerCase() ??
      extractParagraphNumberFromText(text);
    paragraphs.push({
      id: match[1]!,
      num,
      text,
    });
  }

  if (paragraphs.length === 0) {
    const pRe = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
    for (let match = pRe.exec(sanitizedHtml); match !== null; match = pRe.exec(sanitizedHtml)) {
      const text = stripNonTextAndTags(match[1]!);
      if (!text) continue;
      paragraphs.push({
        id: null,
        num: extractParagraphNumberFromText(text),
        text,
      });
    }
  }

  return {
    articleId,
    numText,
    heading,
    paragraphs,
    text: stripNonTextAndTags(sanitizedHtml),
  };
}
