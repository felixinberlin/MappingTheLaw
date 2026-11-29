import { formatDate } from "@mappingthelaw/package-text";
import type { Sample } from "../sample/types.js";

/** Title of the diagram, used on screen, in downloads and in frame files. */
export function diagramTitle(sample: Sample): string {
  return `Mapping the Law · Prüfpaket „${sample.package}“ (${sample.scope})`;
}

/** Caption inside every image, so each screenshot or frame explains itself. */
export function diagramCaption(sample: Sample, step: number, total: number): string {
  return `${diagramTitle(sample)} · Datenstand ${formatDate(sample.knownAt)} · Schritt ${step} von ${total} · Modellbewertung und Sichtung, keine Fachprüfung · Fachstatus aller Verbindungen: offen`;
}
