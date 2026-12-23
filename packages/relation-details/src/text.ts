// SPDX-License-Identifier: Apache-2.0
// The words of this package. It ships German (decision E21); an application in
// another language passes its own table to setRelationDetailsText once, before it renders.

const GERMAN = {
  evidence: "Belege",
  norms: "Normen",
  governedIn: "Geregelt in",
  fromDataNoReview: "(Zuordnung aus den Daten, keine Fachprüfung)",
  moreParagraphs: "Weitere Paragraphen zu diesen Begriffen ({n})",
  paragraphs: "Paragraphen zu diesen Begriffen",
  period: "Erfasster Zeitraum",
  models: "Modelle",
  noExpertReview: "(keine Fachprüfung)",
  curation: "Sichtung",
  curated: "vom Projekt gesichtet",
  notCurated: "noch nicht gesichtet",
  expertStatus: "Fachstatus",
  openStatus: "offen · noch keine Stimmen von Fachleuten",
  noDefinition: "Keine Beschreibung in den Daten.",
  opensGii: " (öffnet gesetze-im-internet.de in neuem Fenster)",
  sourceDate: "Quellenstand {date}",
  sourceDateMissing: "Quellenstand nicht erfasst",
  wording: "Wortlaut",
  wordingOf: " von {citation}",
  checkedEvidence: "Geprüfter Beleg vorhanden.",
  uncheckedEvidence: "Kein geprüfter Beleg; die Prüfung steht aus.",
  authored: "Vom Projekt zusammengestellte Belege",
  statusSeparate: "(Fachstatus separat)",
  cited: "Von Modellen für diese Verbindung genannt",
  limiting: "Ausnahmen und Sonderregeln",
  limitingNoSupport: "(belegen die Verbindung nicht)",
  noCitation: "Für diese Verbindung ist keine Fundstelle genannt; siehe die Normen zu den Begriffen.",
  seeInGraph: "Im Graph ansehen",
} as const;

/** Every text of the package, with the same keys in each language. */
export type RelationDetailsText = { readonly [K in keyof typeof GERMAN]: string };
export const germanRelationDetailsText: RelationDetailsText = GERMAN;

let text: RelationDetailsText = GERMAN;

/** Words for another language; call once before rendering. */
export function setRelationDetailsText(own: RelationDetailsText): void {
  text = own;
}

export function t(key: keyof RelationDetailsText, params: Readonly<Record<string, string | number>> = {}): string {
  return text[key].replace(/\{(\w+)\}/g, (all, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : all));
}
