// SPDX-License-Identifier: Apache-2.0
// Three examples: what the release says about a norm, next to what FIM says
// about the same paragraph. The full FIM catalogue is never loaded (decision
// E25). A test compares the graph's part with release 0.1.0.
import { pick } from "@mappingthelaw/explorer/language";
import { fimExamples, fimExamplesForNorm } from "@mappingthelaw/fim-examples";

export interface FimExample {
  id: string;
  /** Name of the button. */
  title: string;
  normKey: string;
  /** How the release cites the norm. */
  citation: string;
  /** How FIM cites the legal basis. */
  fimCitation: string;
  /** Some of the concepts the release connects to this norm. */
  concepts: readonly { id: string; label: string }[];
  /** All concepts of the release for this norm. */
  conceptCount: number;
  benefit: string;
}

export const FIM_EXAMPLES: readonly FimExample[] = [
  {
    id: "99107108011000",
    title: pick("Änderung mitteilen", "Report a change"),
    normKey: "sgb1_60",
    citation: "§ 60 Abs. 1 SGB I",
    fimCitation: "§ 60 SGB I",
    concepts: [
      { id: "CONCEPT_MITWIRKUNGSPFLICHT", label: "Mitwirkungspflichten" },
      { id: "CONCEPT_ANGABE_TATSACHEN", label: "Angabe von Tatsachen" },
      { id: "CONCEPT_SGB2_KONTOAUSZUGSPFLICHT", label: "Pflicht zur Vorlage von Kontoauszügen" },
    ],
    conceptCount: 8,
    benefit: pick("Der Graph führt von den Mitwirkungspflichten zu § 60 SGB I. FIM nennt denselben Paragraphen für die Leistung, mit der Änderungen mitgeteilt werden. Der Paragraph kommt auch im kleinen Beispielgraphen vor.",
      "The graph leads from the duties to cooperate to § 60 SGB I. FIM names the same section for the service used to report changes. The section also appears in the small example graph."),
  },
  {
    id: "99007030000000",
    title: pick("Einstiegsgeld", "Einstiegsgeld (start-up allowance)"),
    normKey: "sgb2_16b",
    citation: "§ 16b SGB II",
    fimCitation: "§ 16b SGB II",
    concepts: [{ id: "ESG_001", label: "Einstiegsgeld" }],
    conceptCount: 1,
    benefit: pick("Begriff und Leistung heißen ähnlich. Verbunden sind sie aber durch den gemeinsamen Paragraphen, nicht durch ihren Namen.",
      "Term and service have similar names. But they are linked by the shared section, not by their names."),
  },
  {
    id: "99107066017000",
    title: pick("Einmalige Leistungen", "One-off benefits"),
    normKey: "sgb2_24_3",
    citation: "§ 24 Abs. 3 SGB II",
    fimCitation: "§ 24 Absatz 3 Satz 1 SGB II",
    concepts: [{ id: "CONCEPT_ERSTAUSSTATTUNG", label: "Erstausstattung" }],
    conceptCount: 1,
    benefit: pick("Der Graph kennt den Begriff „Erstausstattung“, FIM die „Einmaligen Leistungen“. Über die Namen wäre die Verbindung kaum zu finden, über den Paragraphen schon.",
      "The graph knows the term “Erstausstattung” (initial furnishing), FIM the “Einmalige Leistungen” (one-off benefits). By name the link would hardly be found, by the section it is."),
  },
];

export const fimRetrievedAt = fimExamples.retrievedAt;

/** What FIM says about the service of an example. */
export function fimService(example: FimExample) {
  const service = fimExamplesForNorm(example.normKey).find((link) => link.key === example.id);
  if (!service) throw new Error("No FIM link for this example");
  return service;
}
