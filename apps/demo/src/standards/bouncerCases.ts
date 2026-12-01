// SPDX-License-Identifier: Apache-2.0
// Invented examples from the "Pfannkuchenverordnung". schemas/shacl/verify.py
// checks each one with pySHACL. A test compares the messages with the rules.
export interface BouncerCase {
  label: string;
  file: string;
  /** Rule that refuses the file. Without one, the file passes. */
  rule?: string;
  message?: string;
  note: string;
}

export const bouncerCases: readonly BouncerCase[] = [
  {
    label: "Alles vollständig",
    file: "„Pfannkuchen“ setzt „Teig“ voraus. Fachstatus: strittig.",
    note: "Auch ein strittiger Fachstatus ist erlaubt. Wichtig ist, dass er in der Datei steht.",
  },
  {
    label: "Fachstatus fehlt",
    file: "„Teig“ hängt mit „Backware“ zusammen. Fachstatus: keiner.",
    rule: "relation-expert-status",
    message: "Jede Verbindung braucht genau einen bekannten Fachstatus.",
    note: "Ohne Fachstatus könnte die Verbindung wie eine gesicherte Aussage wirken.",
  },
  {
    label: "Falsches Ziel",
    file: "„Pfannkuchen“ ist geregelt in „Teig“.",
    rule: "relation-direction",
    message: "„ist geregelt in“ führt zu einer Norm aus dieser Datei. Alle anderen Beziehungsarten führen zu einem Begriff.",
    note: "„Teig“ ist ein Begriff und keine Norm.",
  },
  {
    label: "Vom Modell genannt",
    file: "Ein Modell hat § 2 PfannkuchenV genannt. Prüfstand: geprüft.",
    rule: "relation-checked-evidence",
    message: "Nur eine am Gesetzestext geprüfte Fundstelle erlaubt den Prüfstand „geprueft“. Von Modellen genannte Fundstellen reichen nicht.",
    note: "Eine Nennung durch ein Modell ist keine Prüfung.",
  },
  {
    label: "Leere Datei",
    file: "Die Datei enthält nichts.",
    rule: "has-relations",
    message: "Die Datei enthält keine Verbindungen.",
    note: "Ohne diese Regel käme eine leere Datei durch, weil es nichts zu prüfen gibt. Auch der Release und die Begriffe fehlen.",
  },
  {
    label: "Falsch, aber ordentlich",
    file: "„Pfannkuchen“ ist Oberbegriff zu „Backware“. Fachstatus: offen.",
    note: "Das ist verkehrt herum, aber die Form stimmt. Ob eine Aussage richtig ist, können nur Menschen prüfen.",
  },
];
