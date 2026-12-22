// SPDX-License-Identifier: Apache-2.0
// Addresses of the article: "#beziehungsarten", or one type with "&art=…".
import { pageOfHash } from "@mappingthelaw/graph-links";
import { PREDICATES, type KnownPredicate } from "@mappingthelaw/package-text";

const PAGE = "beziehungsarten";

export const relationTypeHash = (type: KnownPredicate): string => `#${PAGE}&art=${type}`;

export function relationTypeFromHash(hash: string): KnownPredicate | undefined {
  if (pageOfHash(hash) !== PAGE) return undefined;
  const type = new URLSearchParams(hash.slice(`#${PAGE}&`.length)).get("art");
  return type && Object.hasOwn(PREDICATES, type) ? type as KnownPredicate : undefined;
}
