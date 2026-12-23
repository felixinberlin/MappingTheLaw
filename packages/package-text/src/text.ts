// SPDX-License-Identifier: Apache-2.0
// The words of this package. It ships German (decision E21); an application in
// another language passes its own table to setPackageText once, before it renders.

const GERMAN = {
  /** Date from its parts {d}, {m} (two digits) and {y}. */
  date: "{d}.{m}.{y}",
  /** A label quoted inside a statement. */
  quoted: "„{label}“",
  atemporal: "ohne Zeitgrenzen im Datensatz",
  fromUntil: "vom {from} bis {until}",
  since: "seit {from}",
  until: "bis {until}",
  periodMissing: "Zeitraum nicht erfasst",
  noAnswer: "Keine Antwort von {asked} gefragten Modellen",
  support: "{support} von {answered} antwortenden Modellen stimmen zu",
  agreeOne: "{n} stimmt direkt zu",
  agreeMany: "{n} stimmen direkt zu",
  carried: "{n} über eine Nachbarfrage",
  rejectOne: "{n} lehnt ab",
  rejectMany: "{n} lehnen ab",
  counterOne: "{n} Gegenvorschlag",
  counterMany: "{n} Gegenvorschläge",
  silent: "{n} ohne Antwort",
  laterRound: "Runde {n}: {agree} von {asked} Prüfern für diese Verbindung",
  later: "Spätere Prüfung: {agree} von {asked} Prüfern für diese Verbindung",
  /** Sentence for a relation type without its own wording. */
  unknownSentence: "{s} – {p} – {o}.",
} as const;

/** Every text of the package, with the same keys in each language. */
export type PackageText = { readonly [K in keyof typeof GERMAN]: string };

/** Short label, sentence with {s} and {o}, and meaning of each known relation type. */
export interface PredicateWords {
  short: string;
  sentence: string;
  description: string;
}

export const germanPackageText: PackageText = GERMAN;

let text: PackageText = GERMAN;
let predicateWords: Readonly<Record<string, PredicateWords>> | undefined;

/**
 * Words for another language. Call once before rendering; the predicates must
 * cover every relation type of PREDICATES (a test of the application checks it).
 */
export function setPackageText(own: PackageText, predicates?: Readonly<Record<string, PredicateWords>>): void {
  text = own;
  predicateWords = predicates;
}

/** The text for a key, with {name} filled from params. */
export function packageText(key: keyof PackageText, params: Readonly<Record<string, string | number>> = {}): string {
  return text[key].replace(/\{(\w+)\}/g, (all, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : all));
}

/** The words set for a relation type, if the application brought its own. */
export function ownPredicateWords(p: string): PredicateWords | undefined {
  return predicateWords && Object.hasOwn(predicateWords, p) ? predicateWords[p] : undefined;
}
