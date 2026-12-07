import { formatDate } from "@mappingthelaw/package-text";
import { pick } from "@mappingthelaw/explorer/language";
import type { Sample } from "../sample/types.js";

/** Title of the diagram, used on screen, in downloads and in frame files. */
export function diagramTitle(sample: Sample): string {
  return pick(`Mapping the Law · Prüfpaket „${sample.package}“ (${sample.scope})`, `Mapping the Law · review package “${sample.package}” (${sample.scope})`);
}

/** Caption inside every image, so each screenshot or frame explains itself. */
export function diagramCaption(sample: Sample, step: number, total: number): string {
  return pick(
    `${diagramTitle(sample)} · Datenstand ${formatDate(sample.knownAt)} · Schritt ${step} von ${total} · Modellbewertung und Sichtung, keine Fachprüfung · Fachstatus aller Verbindungen: offen`,
    `${diagramTitle(sample)} · data as of ${formatDate(sample.knownAt)} · step ${step} of ${total} · model assessment and screening, no expert review · expert status of all relations: open`,
  );
}
