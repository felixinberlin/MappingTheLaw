// SPDX-License-Identifier: Apache-2.0
// The relation types (predicates) of the graph, in German, in one place.
//
// Source: the predicate vocabulary of the maintainer's knowledge repository
// (predicates.json 2.0.0 and predicates-reviewer.json 1.2.0, as of
// 28.11.2026), described here in the project's own words. Each type is one
// meaning; none is transitive and nothing is inferred from it.

import { ownPredicateWords } from "./text.js";

export interface PredicateInfo {
  /** Short label for lists, e.g. "setzt voraus". */
  short: string;
  /** Sentence with the placeholders {s} and {o}, each used once. */
  sentence: string;
  /** What the type means and what it does not say. */
  description: string;
  /** Symmetric types read the same in both directions. */
  symmetric: boolean;
  /** Kind of the object: another concept, or a norm. */
  object: "concept" | "norm";
}

export const PREDICATES = {
  requires: {
    short: "setzt voraus",
    sentence: "{s} setzt {o} voraus.",
    description: "Ein Verfahren oder eine Regel hängt ausdrücklich von etwas anderem ab.",
    symmetric: false,
    object: "concept",
  },
  triggers: {
    short: "kann auslösen",
    sentence: "{s} kann {o} auslösen.",
    description: "Ein Ereignis kann unter bestimmten Bedingungen ein Verfahren in Gang setzen.",
    symmetric: false,
    object: "concept",
  },
  exception_to: {
    short: "ist Ausnahme zu",
    sentence: "{s} ist eine Ausnahme zu {o}.",
    description:
      "Steht das eine fest, wird das andere nicht angewendet oder entschuldigt. Ob die Ausnahme im Einzelfall greift, sagt die Verbindung nicht.",
    symmetric: false,
    object: "concept",
  },
  evidence_for: {
    short: "kann belegen",
    sentence: "{s} kann {o} belegen.",
    description:
      "Ein Dokument oder Nachweis zeigt, dass etwas vorliegt. Ob der Nachweis im Einzelfall genügt, sagt die Verbindung nicht.",
    symmetric: false,
    object: "concept",
  },
  asks_for: {
    short: "fragt nach",
    sentence: "{s} fragt nach {o}.",
    description:
      "Ein Vordruck verlangt an der genannten Stelle diesen Nachweis. Ob er rechtlich nötig ist oder im Einzelfall verlangt werden darf, sagt die Verbindung nicht.",
    symmetric: false,
    object: "concept",
  },
  identifies: {
    short: "kennzeichnet",
    sentence: "{s} kennzeichnet {o}.",
    description:
      "Eine Nummer oder ein Aktenzeichen benennt genau eine Person, einen Haushalt oder einen Fall. Über Rechte und Pflichten sagt das nichts.",
    symmetric: false,
    object: "concept",
  },
  part_of: {
    short: "ist Teil von",
    sentence: "{s} ist Teil von {o}.",
    description: "Ein Begriff ist in einem bestimmten Zusammenhang Bestandteil eines anderen.",
    symmetric: false,
    object: "concept",
  },
  broader_than: {
    short: "ist Oberbegriff zu",
    sentence: "{s} ist der Oberbegriff zu {o}.",
    description: "Ein Begriff ist allgemeiner als ein anderer. Nur ausdrücklich festgestellt, keine abgeleitete Hierarchie.",
    symmetric: false,
    object: "concept",
  },
  supersedes: {
    short: "ersetzt",
    sentence: "{s} ersetzt {o}.",
    description: "Eine Fassung löst eine frühere ausdrücklich ab. Das ist nicht automatisch eine Aufhebung des Gesetzes.",
    symmetric: false,
    object: "concept",
  },
  governed_by: {
    short: "ist geregelt in",
    sentence: "{s} ist geregelt in {o}.",
    description: "Ein Begriff wird durch eine bestimmte Norm geregelt. Die Auslegung ist gesondert zu prüfen.",
    symmetric: false,
    object: "norm",
  },
  related_to: {
    short: "hängt zusammen mit",
    sentence: "{s} hängt mit {o} zusammen.",
    description: "Schwache Verbindung ohne Abhängigkeit, ohne Gleichheit und ohne rechtliche Folgerung.",
    symmetric: true,
    object: "concept",
  },
  close_match: {
    short: "entspricht weitgehend",
    sentence: "{s} entspricht weitgehend {o}.",
    description: "Ähnliche Bedeutung, aber keine genaue Gleichheit.",
    symmetric: true,
    object: "concept",
  },
  exact_match: {
    short: "ist gleichbedeutend mit",
    sentence: "{s} ist gleichbedeutend mit {o}.",
    description: "Beide Einträge bezeichnen denselben Begriff (eine Dublette). Nichts wird zusammengeführt.",
    symmetric: true,
    object: "concept",
  },
} as const satisfies Record<string, PredicateInfo>;

export type KnownPredicate = keyof typeof PREDICATES;

/** The type's info, in the words the application set (setPackageText), German otherwise. */
export function predicateInfo(p: string): PredicateInfo | undefined {
  if (!Object.hasOwn(PREDICATES, p)) return undefined;
  const info: PredicateInfo = PREDICATES[p as KnownPredicate];
  const own = ownPredicateWords(p);
  return own ? { ...info, ...own } : info;
}
