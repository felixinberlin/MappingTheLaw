// SPDX-License-Identifier: Apache-2.0
// The viewer's texts. This package ships German only; an application with
// other languages provides its own function through GraphTextContext.
import { createContext } from "preact";
import { useContext } from "preact/hooks";

const GERMAN = {
  canvas: "Interaktiver Wissensgraph. Knoten und Beziehungen sind auch über die Liste unter dem Graph auswählbar.",
  relationType: "Beziehungsart",
  allTypes: "Alle Beziehungen",
  legalDate: "Rechtsdatum (optional)",
  count: "{nodes} Knoten · {edges} Beziehungen",
  removeFocus: "Gesamtes Netz anzeigen",
  viewControls: "Graphansicht steuern",
  zoomIn: "Vergrößern",
  zoomOut: "Verkleinern",
  fit: "Alles einpassen",
  arrangeGroups: "Nach Gruppen ordnen",
  relayout: "Neu anordnen",
  reset: "Zurücksetzen",
  fullscreen: "Vollbild",
  exitFullscreen: "Vollbild beenden",
  concept: "Begriff",
  norm: "Norm",
  agreed: "Geltung vereinbart",
  unsettled: "Geltung offen oder umstritten",
  groups: {
    FACT: "Tatsachen",
    EVIDENCE: "Nachweise",
    DOCUMENT_TYPE: "Unterlagen und Schreiben",
    PROCEDURE: "Verfahren",
    DEADLINE: "Fristen",
    ADMINISTRATIVE_ACTION: "Handeln der Behörde",
    LEGAL_CONSEQUENCE: "Rechtsfolgen",
    BENEFIT: "Leistungen",
    LEGAL_CONCEPT: "Rechtsbegriffe",
    OTHER: "Weitere Begriffe",
  },
  laws: {
    sgb2: "SGB II",
    sgb1: "SGB I",
    sgb10: "SGB X",
    sgg: "SGG",
    other: "Weitere Gesetze",
  },
  selection: "Auswahl und Begründungen",
  choose: "Eine Verbindung entdecken",
  neighborhood: "Nur direkte Nachbarschaft",
  connections: "{count} direkte Verbindungen",
  relation: "Beziehung",
  accessible: "Knoten und Beziehungen als Liste auswählen",
  nodes: "Knoten",
  relations: "Beziehungen",
  showSelection: "Auswahl und Details ansehen",
  predicateNames: {
    broader_than: "Allgemeiner als",
    part_of: "Teil von",
    requires: "Setzt voraus",
    triggers: "Kann auslösen",
    supersedes: "Ersetzt",
    governed_by: "Geregelt durch",
    related_to: "Thematisch verbunden",
    close_match: "Ähnliche Bedeutung",
    exact_match: "Derselbe Begriff",
    identifies: "Bezeichnet",
    evidence_for: "Kann belegen",
    asks_for: "Fragt nach",
    exception_to: "Ausnahme zu",
  },
  unavailable: "Dieser Begriff oder diese Beziehung ist nicht im aktuellen Graph enthalten.",
  stepper: "Durch die Beziehungen blättern",
  previous: "Vorherige",
  next: "Nächste",
  position: "{index} von {total}",
  stepStart: "{total} Beziehungen",
  arrowHint: "Auch mit den Pfeiltasten ← →",
  search: "Begriff oder Norm suchen",
  searchHint: "Zum Beispiel: Einkommen, Mitwirkung oder § 22",
  empty: "Keine passende Beziehung gefunden.",
} as const;

type Keys<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Keys<T[K], `${P}${K}.`>;
}[keyof T & string];
/** Every text of the viewer; group, law and predicate names may also come from the data. */
export type GraphTextKey = Keys<typeof GERMAN> | `groups.${string}` | `laws.${string}` | `predicateNames.${string}`;
export type GraphText = (key: GraphTextKey, params?: Record<string, string | number>) => string;

/** German text. A name that is not in the list (a group or a relation type of the data) is shown as it is. */
export const germanText: GraphText = (key, params = {}) => {
  const [section = "", ...rest] = key.split(".");
  const name = rest.join(".");
  const entry: unknown = Object.hasOwn(GERMAN, section) ? GERMAN[section as keyof typeof GERMAN] : undefined;
  let text: unknown = entry;
  if (name) text = typeof entry === "object" && entry !== null && Object.hasOwn(entry, name) ? Reflect.get(entry, name) : name;
  if (typeof text !== "string") return key;
  return text.replace(/\{(\w+)\}/g, (all, param: string) => (Object.hasOwn(params, param) ? String(params[param]) : all));
};

/** All keys of the German text, for tests that check another language is complete. */
export const GRAPH_TEXT_KEYS: readonly string[] = Object.entries(GERMAN).flatMap(([key, value]) =>
  typeof value === "string" ? [key] : Object.keys(value).map((name) => `${key}.${name}`));

export const GraphTextContext = createContext<GraphText>(germanText);
export const useGraphText = (): GraphText => useContext(GraphTextContext);
