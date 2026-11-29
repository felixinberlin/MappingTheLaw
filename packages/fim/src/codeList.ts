// SPDX-License-Identifier: Apache-2.0
// Reads the official code list of service keys and names (XRepository,
// urn:de:fim:leika:leistung) in its JSON form. It names no legal basis and no
// status: it can confirm a key and its name, but not link it to a norm.
import { sha256Hex } from "@mappingthelaw/core";
import { readFimCatalogue, type FimRecord } from "./catalogue.js";

export const LEIKA_URN = "urn:de:fim:leika:leistung";

export interface LeikaCodeList {
  version: string;
  records: FimRecord[];
}

/** Stops for another list, missing columns, incomplete entries or repeated keys. Messages never repeat values. */
export function readLeikaCodeList(answer: string, origin: { url: string; retrievedAt: string }): LeikaCodeList {
  let data: { metadaten?: { kennungInhalt?: unknown; version?: unknown }; spalten?: { spaltennameTechnisch?: unknown }[]; daten?: unknown } | null;
  try {
    data = JSON.parse(answer) as typeof data;
  } catch {
    throw new Error("The code list is not valid JSON");
  }
  const version = data?.metadaten?.version;
  if (data?.metadaten?.kennungInhalt !== LEIKA_URN || typeof version !== "string" || !/^\d{8}$/.test(version)) throw new Error("This is not the LeiKa list of services");
  if (!Array.isArray(data.spalten) || !Array.isArray(data.daten)) throw new Error("The code list lacks its columns or entries");
  const columns = data.spalten.map((column) => column?.spaltennameTechnisch);
  const [key, name] = [columns.indexOf("Schluessel"), columns.indexOf("Bezeichnung")];
  if (key < 0 || name < 0) throw new Error("The code list lacks its columns or entries");
  const entries = data.daten.map((row: unknown) => {
    const cells: unknown[] = Array.isArray(row) ? row : [];
    return { leistungsschluessel: cells[key], leistungsbezeichnung: cells[name] };
  });
  // The general reader checks every entry. The digest is that of the file, not of the entries taken from it.
  const sha256 = sha256Hex(answer);
  const records = readFimCatalogue("service", JSON.stringify(entries), origin).map((record) => ({ ...record, source: { ...record.source, sha256 } }));
  if (new Set(records.map((record) => record.id)).size !== records.length) throw new Error("The code list repeats a key");
  return { version, records };
}
