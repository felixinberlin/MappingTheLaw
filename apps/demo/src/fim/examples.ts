// SPDX-License-Identifier: Apache-2.0
// Three examples: what the release says about a norm, next to what FIM says
// about the same paragraph. The full FIM catalogue is never loaded (decision
// E25). A test compares the graph's part with release 0.1.0.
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
    title: "Änderung mitteilen",
    normKey: "sgb1_60",
    citation: "§ 60 Abs. 1 SGB I",
    fimCitation: "§ 60 SGB I",
    concepts: [
      { id: "CONCEPT_MITWIRKUNGSPFLICHT", label: "Mitwirkungspflichten" },
      { id: "CONCEPT_ANGABE_TATSACHEN", label: "Angabe von Tatsachen" },
      { id: "CONCEPT_SGB2_KONTOAUSZUGSPFLICHT", label: "Pflicht zur Vorlage von Kontoauszügen" },
    ],
    conceptCount: 8,
    benefit: "Der Graph führt von den Mitwirkungspflichten zu § 60 SGB I. FIM nennt denselben Paragraphen für die Leistung, mit der Änderungen mitgeteilt werden. Der Paragraph kommt auch im kleinen Beispielgraphen vor.",
  },
  {
    id: "99007030000000",
    title: "Einstiegsgeld",
    normKey: "sgb2_16b",
    citation: "§ 16b SGB II",
    fimCitation: "§ 16b SGB II",
    concepts: [{ id: "ESG_001", label: "Einstiegsgeld" }],
    conceptCount: 1,
    benefit: "Begriff und Leistung heißen ähnlich. Verbunden sind sie aber durch den gemeinsamen Paragraphen, nicht durch ihren Namen.",
  },
  {
    id: "99107066017000",
    title: "Einmalige Leistungen",
    normKey: "sgb2_24_3",
    citation: "§ 24 Abs. 3 SGB II",
    fimCitation: "§ 24 Absatz 3 Satz 1 SGB II",
    concepts: [{ id: "CONCEPT_ERSTAUSSTATTUNG", label: "Erstausstattung" }],
    conceptCount: 1,
    benefit: "Der Graph kennt den Begriff „Erstausstattung“, FIM die „Einmaligen Leistungen“. Über die Namen wäre die Verbindung kaum zu finden, über den Paragraphen schon.",
  },
];

export const fimRetrievedAt = fimExamples.retrievedAt;

/** What FIM says about the service of an example. */
export function fimService(example: FimExample) {
  const service = fimExamplesForNorm(example.normKey).find((link) => link.key === example.id);
  if (!service) throw new Error("No FIM link for this example");
  return service;
}
