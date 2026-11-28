// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// The promise-word guard: texts may not promise outcomes.

/** Wörter, die eine Ermessensentscheidung als sicher ausgeben würden. */
export const VERSPRECHENSWOERTER = [
  'garantiert',
  'Sie bekommen',
  'wird bewilligt',
  'Anspruch auf Einstiegsgeld',
  'Anspruch auf den Zuschuss',
  'rechtssicher',
  'Anspruch besteht',
  'unzulässig',
  'rechtswidrig',
] as const;

/** Wirft, wenn ein Text eine Förderung verspricht. Einstiegsgeld und Zuschuss sind Kann-Leistungen. */
export function assertKeinVersprechen(text: string): void {
  for (const w of VERSPRECHENSWOERTER) {
    if (text.toLowerCase().includes(w.toLowerCase())) throw new Error(`Versprechenswort im Text: "${w}"`);
  }
}
