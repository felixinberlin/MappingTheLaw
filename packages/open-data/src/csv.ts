// SPDX-License-Identifier: Apache-2.0
// Spreadsheet files (RFC 4180, UTF-8 with byte order mark, so umlauts open correctly).
import { statements, type ExportRelease } from "./release.js";

type Cell = string | number | null | undefined;

/** A leading =, +, -, @ would run as a formula in spreadsheet programs, so it gets an apostrophe. Numbers stay numbers. */
function cell(value: Cell): string {
  if (value === null || value === undefined) return "";
  const text = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const table = (header: string[], rows: Cell[][]) => `﻿${[header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;

export function releaseToCsv(release: ExportRelease): Record<"begriffe.csv" | "normen.csv" | "verbindungen.csv", string> {
  const labels = new Map<string, string>([
    ...release.concepts.map((c) => [`concept:${c.id}`, c.label] as const),
    ...release.norms.map((n) => [`norm:${n.key}`, n.fundstelle] as const),
  ]);
  return {
    "begriffe.csv": table(["id", "bezeichnung", "beschreibung"], release.concepts.map((c) => [c.id, c.label, c.definition])),
    "normen.csv": table(["schluessel", "fundstelle", "amtlicher_text", "quellenstand"], release.norms.map((n) => [n.key, n.fundstelle, n.url, n.quellenstand])),
    "verbindungen.csv": table(
      ["id", "von", "von_bezeichnung", "beziehung", "zu", "zu_bezeichnung", "geltung", "gilt_ab", "gilt_bis", "fachstatus", "belegstatus", "vom_projekt_gesichtet",
        "modelle_gefragt", "modelle_geantwortet", "modelle_dafuer", "modelle_dafuer_ueber_nachbarfrage", "modelle_dagegen", "modelle_gegenvorschlag", "modellwert_keine_fachpruefung"],
      statements(release).map(({ relation: r, expertStatus, models: m }) => [
        r.id, r.s, labels.get(r.s), r.p, r.o, labels.get(r.o), r.applicability.mode, r.applicability.from, r.applicability.until,
        expertStatus, r.evidenceStatus, r.curation ? "ja" : "nein",
        m?.asked, m?.answered, m?.agree, m?.carried, m?.reject, m?.counterProposal, m?.score,
      ]),
    ),
  };
}
