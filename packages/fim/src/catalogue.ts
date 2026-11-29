// SPDX-License-Identifier: Apache-2.0
// Checks identifiers against a saved FIM catalogue answer. An identifier that
// exists can still mean something else, so its name must match too. The size
// limit and the digest follow the importer written for Jobcenter-Hilfe (E15).
import { isIsoDate, sha256Hex } from "@mappingthelaw/core";

/** Processes (XProzess) follow once a saved answer shows their form. */
export type FimKind = "service" | "schema" | "field";

export interface FimRecord {
  kind: FimKind;
  /** Fields only: the same number can exist in several namespaces. */
  namespace: string | null;
  id: string;
  /** Services have no version. */
  version: string | null;
  name: string;
  /** Status code of the catalogue, which also holds drafts. null: not stated, so unknown. */
  releaseStatus: number | null;
  source: { url: string; retrievedAt: string; sha256: string };
}

/** Code 6 is "fachlich freigegeben (gold)" in the FIM Portal. The other codes are kept, not interpreted. */
export const FIM_GOLD = 6;

const MAX_LENGTH = 10_000_000;
const KEYS = {
  service: { id: "leistungsschluessel", name: "leistungsbezeichnung" },
  schema: { id: "fim_id", name: "name" },
  field: { id: "fim_id", name: "name" },
} as const;

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.replace(/\s+/g, " ").trim() : null);

/** A status code given as a number or as digits; anything else is unknown. */
export function fimReleaseStatus(value: unknown): number | null {
  const code = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  return typeof code === "number" && Number.isInteger(code) && code >= 1 && code <= 8 ? code : null;
}

/**
 * Reads the text of a saved answer: one entry, a list, or { items: [...] }.
 * Stops at the first entry without what identifies it. Messages never repeat values.
 */
export function readFimCatalogue(kind: FimKind, answer: string, origin: { url: string; retrievedAt: string }): FimRecord[] {
  if (answer.length > MAX_LENGTH) throw new Error("The FIM file is too large");
  if (!origin.url.startsWith("https://") || !isIsoDate(origin.retrievedAt)) throw new Error("The FIM file needs its https address and the date it was retrieved");
  let data: unknown;
  try {
    data = JSON.parse(answer);
  } catch {
    throw new Error("The FIM file is not valid JSON");
  }
  const items = (data as { items?: unknown } | null)?.items ?? data;
  const source = { ...origin, sha256: sha256Hex(answer) };
  return (Array.isArray(items) ? items : [items]).map((item: unknown) => {
    const entry = (item !== null && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const id = text(entry[KEYS[kind].id]);
    const name = text(entry[KEYS[kind].name]);
    const namespace = kind === "field" ? text(entry.namespace) : null;
    const version = kind === "service" ? null : text(entry.fim_version);
    if (!id || !name || (kind === "field" && !namespace) || (kind !== "service" && !version))
      throw new Error(`A FIM ${kind} lacks its ID, name, version or namespace`);
    return { kind, namespace, id, version, name, releaseStatus: fimReleaseStatus(entry.freigabe_status), source };
  });
}

export type FimReference = Pick<FimRecord, "kind" | "namespace" | "id" | "version" | "name">;

export type FimCheck =
  | { result: "confirmed"; record: FimRecord }
  /** The identifier exists, but the catalogue calls it something else. */
  | { result: "other_name"; record: FimRecord }
  /** Not in these records. It can still exist elsewhere in FIM. */
  | { result: "not_in_file" }
  /** The records contradict each other. */
  | { result: "ambiguous" };

/** Compares kind, namespace, ID, version and name. The name must match exactly, apart from spaces. */
export function checkFimReference(reference: FimReference, records: readonly FimRecord[]): FimCheck {
  const found = records.filter((r) => r.kind === reference.kind && r.namespace === reference.namespace && r.id === reference.id && r.version === reference.version);
  const [record] = found;
  if (!record) return { result: "not_in_file" };
  if (found.some((r) => r.name !== record.name || r.releaseStatus !== record.releaseStatus)) return { result: "ambiguous" };
  return { result: record.name === text(reference.name) ? "confirmed" : "other_name", record };
}
