// SPDX-License-Identifier: Apache-2.0
// The words of the form. It ships German (decision E21); an application in
// another language passes its own table to setVoteFormText once, before it renders.
// The vote file records the statement by its id; the German STATEMENT_TEXT stays the one agreed to.
import { PROBLEM_LABELS, type DraftProblem } from "./draft.js";

const GERMAN = {
  agree: "Stimmt so",
  agreeHint: "Die Aussage trifft zu.",
  limit: "Stimmt nur eingeschränkt",
  limitHint: "Sie gilt nur unter Bedingungen. Mit Beleg.",
  reject: "Stimmt nicht",
  rejectHint: "Die Aussage trifft nicht zu. Mit Beleg.",
  alternative: "Andere Beziehung",
  alternativeHint: "Die Begriffe hängen anders zusammen. Mit Beleg.",
  open: "Diese Verbindung einschätzen",
  title: "Ihre Einschätzung",
  trial: "Zum Ausprobieren",
  intro: "Echte Stimmen nimmt das Projekt noch nicht an. Es wird nichts gesendet; am Ende entsteht eine Datei auf Ihrem Gerät.",
  guide: "Leitfaden: eine Verbindung prüfen (GitHub, neuer Tab)",
  problemOne: "Eine Angabe fehlt noch oder passt nicht:",
  problemMany: "{n} Angaben fehlen noch oder passen nicht:",
  question: "Was meinen Sie zu dieser Aussage?",
  scope: "Wofür gilt die Aussage nur?",
  predicate: "Welche Beziehung stimmt stattdessen?",
  choose: "bitte wählen",
  citation: "Fundstelle",
  citationExample: "§ 66 Abs. 3 SGB I",
  sourceDate: "Quellenstand",
  comment: "Anmerkung",
  commentHint: "optional, keine Angaben aus Einzelfällen",
  pseudonym: "Pseudonym",
  confidence: "Sicherheit",
  noAnswer: "keine Angabe",
  high: "hoch",
  medium: "mittel",
  low: "niedrig",
  /** The statement as shown; empty means STATEMENT_TEXT itself. */
  statement: "",
  /** Shown with a translated statement, above the German original. */
  statementOriginal: "",
  create: "Stimme erzeugen",
  notMyField: "Nicht mein Fachgebiet",
  required: "Pflicht",
  optional: "optional",
  ready: "Ihre Datei ist fertig",
  recapChoice: "Einschätzung",
  recapScope: "Gilt nur",
  recapInstead: "Stattdessen",
  recapEvidence: "Beleg",
  recapDate: "{citation}, Stand {date}",
  download: "Datei herunterladen",
  nothingSent: "Nichts wurde gesendet oder gespeichert. Die Datei zeigt, wie eine Stimme aussieht. Der vertrauliche Weg zur Übergabe und der geprüfte Einwilligungstext fehlen noch; bitte reichen Sie sie nicht öffentlich ein.",
  fileContent: "Inhalt von",
} as const;

/** Every text of the form, with the same keys in each language. */
export type VoteFormText = { readonly [K in keyof typeof GERMAN]: string } & { readonly problems: Readonly<Record<DraftProblem, string>> };
export const germanVoteFormText: VoteFormText = { ...GERMAN, problems: PROBLEM_LABELS };

let text: VoteFormText = germanVoteFormText;

/** Words for another language; call once before rendering. */
export function setVoteFormText(own: VoteFormText): void {
  text = own;
}

type FlatKey = Exclude<keyof VoteFormText, "problems">;
export function t(key: FlatKey, params: Readonly<Record<string, string | number>> = {}): string {
  return text[key].replace(/\{(\w+)\}/g, (all, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : all));
}
export const problemText = (problem: DraftProblem): string => text.problems[problem];
