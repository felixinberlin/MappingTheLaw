// SPDX-License-Identifier: Apache-2.0
// Downloads for scripts/fim.mjs. Callers pass fetch and the waiting function,
// so tests use a local server. Messages never repeat what a server sent.
import { createInterface } from "node:readline/promises";
import { LEIKA_URN } from "../packages/fim/dist/index.js";

export const USER_AGENT = "mapping-the-law-fim";
export const PORTAL = "https://fimportal.de";
export const XREPOSITORY = "https://www.xrepository.de";
export const XREPOSITORY_TERMS = `${XREPOSITORY}/cms/impressum.html`;
/** Legal bases that can name a law of the release. The API searches for part of the text. */
export const QUERIES = ["Sozialgesetzbuch", "SGB", "Sozialgerichtsgesetz"];

const PAGE = 200;
const MAX_BYTES = 10_000_000;
const MAX_ITEMS = 20_000;
const FIELDS = ["leistungsschluessel", "leistungsbezeichnung", "rechtsgrundlagen", "freigabe_status"];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Only a typed "ja" counts; the end of the input is a no. */
export async function confirmed(question, { input = process.stdin, output = process.stdout } = {}) {
  const prompt = createInterface({ input, output });
  try {
    const ended = new Promise((resolve) => prompt.once("close", () => resolve("")));
    return (await Promise.race([prompt.question(question), ended])).trim().toLowerCase() === "ja";
  } finally {
    prompt.close();
  }
}

/** Text of an answer, at most MAX_BYTES. Never follows redirects; tries again only after 429 (too many requests). */
export async function get(url, { fetch = globalThis.fetch, sleep = wait, allow404 = false } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "error", signal: AbortSignal.timeout(60_000) });
    if (response.status === 429 && attempt < 4) {
      await response.body?.cancel();
      const seconds = Number(response.headers.get("retry-after"));
      await sleep(Math.min(Number.isFinite(seconds) && seconds > 0 ? seconds : 5 * attempt, 60) * 1000);
      continue;
    }
    if (response.status === 404 && allow404) {
      await response.body?.cancel();
      return null;
    }
    if (!response.ok) throw new Error(`Der Server antwortet mit dem Fehler ${response.status}.`);
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body ?? []) {
      size += chunk.length;
      if (size > MAX_BYTES) throw new Error("Die Antwort ist zu groß.");
      chunks.push(chunk);
    }
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(Buffer.concat(chunks));
  }
}

/**
 * Whether robots.txt lets this program read a path. The group that names it counts, otherwise "*"; the longest
 * matching rule wins, and Allow wins a tie (RFC 9309). Patterns with * or $ count as matching when they forbid.
 */
export function robotsAllow(robots, path, agent = USER_AGENT) {
  const groups = [];
  let group = null;
  for (const line of robots.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z-]+)\s*:\s*([^#]*)/.exec(line);
    if (!match) continue;
    const [field, value] = [match[1].toLowerCase(), match[2].trim()];
    if (field === "user-agent") {
      if (!group || group.rules.length > 0) groups.push((group = { agents: [], rules: [] }));
      group.agents.push(value.toLowerCase());
    } else if (group && (field === "allow" || field === "disallow")) group.rules.push({ allow: field === "allow", value });
  }
  const named = groups.filter((g) => g.agents.includes(agent));
  const rules = (named.length > 0 ? named : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  let best = { allow: true, length: -1 };
  for (const { allow, value } of rules) {
    if (!value) continue;
    const pattern = /[*$]/.test(value);
    if (pattern ? allow : !path.startsWith(value)) continue;
    if (value.length > best.length || (value.length === best.length && allow)) best = { allow, length: value.length };
  }
  return best.allow;
}

/** The official list of keys and names, as it is. */
export function codeListUrl(version, base = XREPOSITORY) {
  if (!/^\d{8}$/.test(version)) throw new Error("Eine Version hat acht Ziffern, zum Beispiel 20260703.");
  return `${base}/api/xrepository/${LEIKA_URN}_${version}/download/FIMLeiKaLeistungen_${version}.json`;
}

/**
 * Services with their legal bases from the public API of the FIM Portal. Reads robots.txt first, waits between
 * pages, and stops if the catalogue changes meanwhile. Keeps only the fields needed for links.
 */
export async function downloadServices({ base = PORTAL, fetch = globalThis.fetch, sleep = wait, queries = QUERIES, onPage = () => {} } = {}) {
  const path = "/api/v1/leistung-steckbriefe";
  const robots = await get(`${base}/robots.txt`, { fetch, sleep, allow404: true });
  if (robots !== null && !robotsAllow(robots, path)) throw new Error("Das FIM-Portal erlaubt diesem Programm den Abruf nicht (robots.txt).");
  const found = new Map();
  for (const query of queries) {
    let total = null;
    let offset = 0;
    do {
      await sleep(1000);
      const parameters = new URLSearchParams({ rechtsgrundlagen: query, limit: String(PAGE), offset: String(offset), order_by: "leistungsschluessel_asc" });
      let page;
      try {
        page = JSON.parse(await get(`${base}${path}?${parameters}`, { fetch, sleep }));
      } catch (error) {
        throw error instanceof SyntaxError ? new Error("Das FIM-Portal antwortet nicht im erwarteten Format.") : error;
      }
      const { items, total_count: count } = page ?? {};
      if (!Array.isArray(items) || !Number.isInteger(count) || count < 0 || count > MAX_ITEMS) throw new Error("Das FIM-Portal antwortet nicht im erwarteten Format.");
      if ((total !== null && count !== total) || offset + items.length > count || (items.length === 0 && offset < count))
        throw new Error("Der Katalog hat sich während des Abrufs geändert oder ist unvollständig. Bitte später noch einmal starten.");
      for (const item of items) {
        const key = item?.leistungsschluessel;
        if (typeof key !== "string" || typeof item.leistungsbezeichnung !== "string" || !(item.rechtsgrundlagen === null || typeof item.rechtsgrundlagen === "string"))
          throw new Error("Das FIM-Portal antwortet nicht im erwarteten Format.");
        found.set(key, Object.fromEntries(FIELDS.map((field) => [field, item[field] ?? null])));
      }
      total = count;
      offset += items.length;
      onPage({ query, read: offset, total });
    } while (offset < total);
  }
  return [...found.values()].sort((a, b) => (a.leistungsschluessel < b.leistungsschluessel ? -1 : 1));
}
