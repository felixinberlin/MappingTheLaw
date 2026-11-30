// SPDX-License-Identifier: Apache-2.0
// Invented example: the great pancake dispute. In Berlin, a "Pfannkuchen" is a
// filled doughnut. In much of Germany, it is a flat pancake. Same word, two
// concepts: the export warns and links nothing.
import type { SkosVocabulary } from "@mappingthelaw/skos";

const base = "https://example.invalid/pfannkuchen/";

export const pfannkuchen: SkosVocabulary = {
  scheme: {
    iri: base,
    titles: [{ text: "Der große Pfannkuchen-Streit (erfundenes Beispiel)", language: "de" }],
    license: "http://creativecommons.org/licenses/by/4.0/",
  },
  concepts: [
    {
      iri: `${base}flach`,
      notation: "P1",
      preferred: [{ text: "Pfannkuchen", language: "de" }, { text: "Palatschinke", language: "de-AT" }],
      alternative: [{ text: "Eierkuchen", language: "de" }],
      hidden: [{ text: "Pfankuchen", language: "de" }],
      definitions: [{ text: "Flach und in der Pfanne gebacken.", language: "de" }],
    },
    {
      iri: `${base}rund`,
      notation: "P2",
      preferred: [{ text: "Pfannkuchen", language: "de" }, { text: "Krapfen", language: "de-AT" }],
      alternative: [{ text: "Berliner", language: "de" }],
      hidden: [{ text: "Pfankuchen", language: "de" }, { text: "Balliner", language: "de" }],
      definitions: [{ text: "Rund, gefüllt und in Fett gebacken.", language: "de" }],
    },
  ],
};
