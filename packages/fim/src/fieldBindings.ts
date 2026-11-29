// SPDX-License-Identifier: Apache-2.0
// Proposes that a concept is asked for in a FIM form field. Unlike service
// links, there is no legal basis to compare: people have to review the match.
// Moved from knowledge (fimSchemaOrgAdapter) and released under Apache-2.0
// (decision E15). A binding creates no relation and submits nothing.
import { checkFimReference, type FimRecord, type FimReference } from "./catalogue.js";

export interface FimFieldBinding {
  format: "mapping-the-law-fim-field-binding-v1";
  conceptId: string;
  /** As confirmed by the catalogue answer named in `field.source`. */
  field: FimRecord;
  reason: string;
  /** This package only makes proposals. Accepting one needs a review process. */
  status: "proposed";
}

/** A proposal, if the field is confirmed by the records under exactly this name. */
export function proposeFieldBinding(
  proposal: { conceptId: string; field: FimReference; reason: string },
  records: readonly FimRecord[],
): FimFieldBinding {
  if (!proposal.conceptId.trim() || !proposal.reason.trim()) throw new Error("A proposal needs a concept and a reason");
  if (proposal.field.kind !== "field") throw new Error("Only a FIM field can be proposed");
  const check = checkFimReference(proposal.field, records);
  if (check.result !== "confirmed") throw new Error(`The FIM field is not confirmed: ${check.result}`);
  return {
    format: "mapping-the-law-fim-field-binding-v1",
    conceptId: proposal.conceptId,
    field: check.record,
    reason: proposal.reason.trim(),
    status: "proposed",
  };
}
