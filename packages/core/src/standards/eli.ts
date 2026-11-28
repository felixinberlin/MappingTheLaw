// SPDX-License-Identifier: Apache-2.0

export interface FederalNormReference {
  readonly workEli: string;
  readonly expressionEli: string;
  /** Absolute form of the paragraph's identifier in the pilot API's JSON-LD. */
  readonly paragraphId: string;
  /** LegalDocML.de element identifier in the published expression. */
  readonly elementId: string;
  readonly paragraphHtml: string;
}

/** Map the requested norm keys from checked metadata supplied by the release author. */
export function mapFederalNormReferences(
  keys: readonly string[],
  verified: Readonly<Record<string, FederalNormReference | undefined>>,
): Record<string, FederalNormReference | 'unresolved'> {
  return Object.fromEntries(keys.map(key => [
    key, (Object.hasOwn(verified, key) ? verified[key] : undefined) ?? 'unresolved',
  ]));
}
