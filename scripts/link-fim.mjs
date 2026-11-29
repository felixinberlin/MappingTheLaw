#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Links services to the norms of a release, from a file you saved yourself:
// { retrievedAt, items: [Leistungssteckbrief, …] } in the form of the FIM
// Portal API. Offline and deterministic; this script fetches nothing. Only
// keys, names, status, links and matched norms are written, never FIM texts.
// --only <key,key> keeps a few services. The whole result stays outside this
// repository until its rights are clear (decision E25).
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { linkFimServices } from "../packages/fim/dist/index.js";

const { values } = parseArgs({ options: {
  services: { type: "string" },
  release: { type: "string", default: "0.1.0" },
  out: { type: "string" },
  only: { type: "string" },
} });
if (!values.services || !values.out) throw new Error("--services <saved file> and --out <file> are required");
const saved = JSON.parse(readFileSync(values.services, "utf8"));
const norms = JSON.parse(readFileSync(`data/releases/${values.release}/norms.json`, "utf8"));
const only = values.only?.split(",");
const items = only ? saved.items.filter((item) => only.includes(item.leistungsschluessel)) : saved.items;
const { links, services, unreadLines } = linkFimServices(items, norms);
if (only && links.length !== only.length) throw new Error("--only names a service that is missing, repeated or not linked");
const file = {
  format: "mapping-the-law-fim-links-v1",
  release: values.release,
  source: "https://fimportal.de/api/v1/leistung-steckbriefe",
  retrievedAt: saved.retrievedAt,
  note: "FIM-Leistungen, die Gesetz und Paragraph einer Norm als Rechtsgrundlage nennen. Nur eindeutige Angaben; Absätze werden über ihren Paragraphen zugeordnet. Keine FIM-Texte, keine Fachprüfung." + (only ? " Auswahl einzelner Beispiele, nicht der ganze Katalog." : ""),
  counts: { services, linkedServices: links.length, linkedNorms: new Set(links.flatMap((l) => l.norms.map((n) => n.normKey))).size, unreadLines },
  links,
};
writeFileSync(values.out, `${JSON.stringify(file, null, 2)}\n`);
console.log(`${values.out}: ${JSON.stringify(file.counts)}`);
