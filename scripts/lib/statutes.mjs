// SPDX-License-Identifier: Apache-2.0
// Statute texts of gesetze-im-internet.de, read offline from a folder of downloaded laws (one folder per law, as on
// the site: sgb_2/, sgg/ …, each with xml.zip and its extracted XML). Shared by the statute scripts and the release build.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseNormTitle } from "../../packages/core/dist/index.js";
import { containsQuote, findAbsatz, findNorm, parseGiiLaw } from "../../packages/gii/dist/index.js";

/**
 * Loads every law in the folder; keys are the names citations use ("SGB II", "SGG", "GrusiGV" …).
 * `sentenceOptions` ({ provisionStarts: false }) reads the sentence count that rounds before 22.12.2026 were built with.
 * Several folders (archives of different days) are read together; the same law in two of them is an error.
 */
export function loadLaws(folders, sentenceOptions) {
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];
  const laws = new Map();
  const seen = new Set();
  const found = [folders].flat().flatMap((folder) => readdirSync(folder, { withFileTypes: true })
    .filter((d) => d.isDirectory()).map((d) => ({ folder, slug: d.name })));
  for (const { folder, slug } of found.sort((a, b) => (a.slug < b.slug ? -1 : 1))) {
    const xmlName = readdirSync(join(folder, slug)).find((f) => f.endsWith(".xml"));
    if (!xmlName) continue;
    if (seen.has(slug)) throw new Error(`The law ${slug} is in more than one folder`);
    seen.add(slug);
    const law = parseGiiLaw(readFileSync(join(folder, slug, xmlName), "utf8"), sentenceOptions);
    const zip = join(folder, slug, "xml.zip");
    const source = {
      slug,
      url: `https://www.gesetze-im-internet.de/${slug}/`,
      archive: `https://www.gesetze-im-internet.de/${slug}/xml.zip`,
      sha256: existsSync(zip) ? createHash("sha256").update(readFileSync(zip)).digest("hex") : null,
      abbreviation: law.abbreviation,
      officialAbbreviation: law.officialAbbreviation,
      title: law.title,
      buildDate: law.buildDate,
      status: law.status,
    };
    const names = new Set([law.abbreviation, law.officialAbbreviation].filter(Boolean));
    const sgb = /^SGB (\d+)/.exec(law.abbreviation);
    if (sgb) names.add(`SGB ${ROMAN[Number(sgb[1])]}`);
    if (slug === "algiiv_2008") names.add("Alg II-V");
    for (const name of names) laws.set(name, { law, source });
  }
  return laws;
}

/** Resolves one citation; returns one result per address it names. */
export function resolveCitation(laws, citation) {
  const addresses = parseNormTitle(citation);
  if (addresses.length === 0) return [{ citation, status: "unparsed" }];
  return addresses.map((address) => {
    const entry = address.law ? laws.get(address.law) : undefined;
    const base = { citation, address };
    if (!entry) return { ...base, status: "law_not_loaded" };
    const norm = findNorm(entry.law, address.paragraph);
    if (!norm) return { ...base, status: "missing_paragraph" };
    if (norm.repealed) return { ...base, status: "repealed", title: norm.title };
    if (!address.absatz && !address.satz) return { ...base, status: "ok", title: norm.title };
    const absatz = findAbsatz(norm, address.absatz ?? null);
    if (!absatz) return { ...base, status: "missing_absatz", title: norm.title };
    if (address.satz && Number(address.satz) > absatz.sentences.length) {
      return { ...base, status: "missing_satz", title: norm.title, sentences: absatz.sentences.length };
    }
    return { ...base, status: "ok", title: norm.title };
  });
}


/** The wording at the address, down to a sentence. Lists are included in their containing text. */
export function unitText(laws, address) {
  const entry = address.law ? laws.get(address.law) : undefined;
  const norm = entry && findNorm(entry.law, address.paragraph);
  if (!norm) return null;
  const metadata = { title: norm.title, slug: entry.source.slug };
  if (!address.absatz && !address.satz) return { ...metadata, text: norm.text, level: "paragraph" };
  const absatz = findAbsatz(norm, address.absatz ?? null);
  if (!absatz) return null;
  const containingLevel = address.absatz ? "absatz" : "paragraph";
  const sentence = address.satz ? absatz.sentences[Number(address.satz) - 1] : undefined;
  if (!sentence) return { ...metadata, text: absatz.text, level: containingLevel };
  return { ...metadata, text: sentence, level: "satz", containingText: absatz.text, containingLevel };
}

/**
 * Checks wording at a citation and returns the addresses actually matched. Sentences are counted by a rule
 * (see the gii package). A quote found only in the containing text is located at the coarser address.
 */
export function checkQuote(laws, fundstelle, quote) {
  const addresses = parseNormTitle(fundstelle);
  if (addresses.length === 0) return { ok: false, reason: "citation not readable" };
  const units = addresses.map((a) => unitText(laws, a));
  if (units.some((u) => u === null)) return { ok: false, reason: "provision not found" };
  const exact = containsQuote(units.map((u) => u.text).join(" "), quote);
  if (!exact && !containsQuote(units.map((u) => u.containingText ?? u.text).join(" "), quote)) {
    return { ok: false, reason: "quote not found at this provision" };
  }
  const matchedAddresses = addresses.map(({ law, paragraph, absatz, satz }, index) => {
    const unit = units[index];
    const level = exact ? unit.level : unit.containingLevel ?? unit.level;
    return {
      law,
      paragraph,
      ...(level !== "paragraph" && absatz ? { absatz } : {}),
      ...(level === "satz" ? { satz } : {}),
    };
  });
  return { ok: true, unit: units[0], addresses, matchedAddresses };
}
