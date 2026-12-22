// SPDX-License-Identifier: Apache-2.0
// The relations the article names, by the ids of the release. The build stops when a release no longer has one of them.
import type { KnownPredicate } from "@mappingthelaw/package-text";

/** Subject, relation type and object, without the prefix of the subject; the object says "norm:" when it is one. */
export type RelationKey = readonly [subject: string, type: KnownPredicate, object: string];

/** One missed appointment, step by step. */
export const STORY = [
  ["MELDEVERSAEMNIS", "requires", "MELDEAUFFORDERUNG__ROW_210"],
  ["MELDEVERSAEMNIS", "governed_by", "norm:sgb2_32"],
  ["MELDEVERSAEMNIS", "triggers", "ANHOERUNG_MELDEVERSAEUMNIS"],
  ["WICHTIGER_GRUND__ROW_182", "exception_to", "MELDEVERSAEMNIS"],
  ["ARBEITSUNFAEHIGKEITSBESCHEINIGUNG", "evidence_for", "WICHTIGER_GRUND__ROW_182"],
  ["MELDEVERSAEMNIS", "broader_than", "MELDEVERSAEMNIS_WIEDERHOLT"],
  ["MELDEVERSAEMNIS_WIEDERHOLT", "triggers", "MINDERUNGSBESCHEID_MELDEVERSAEMNIS"],
] as const satisfies readonly RelationKey[];

export const EXAMPLES: readonly RelationKey[] = [
  ["UNTAETIGKEITSKLAGE", "governed_by", "norm:sgg_88"],
  ["ESG_001", "governed_by", "norm:sgb2_16b"],
  ["CONCEPT_KOOPERATIONSPLAN", "governed_by", "norm:sgb2_15"],
  ["CONCEPT_AENDERUNGSBESCHEID", "requires", "BEWG_001"],
  ["DEC_REFUSAL_SGBI_66", "requires", "CONCEPT_RECHTSFOLGENBELEHRUNG"],
  ["CONCEPT_KOOPERATIONSPLAN", "requires", "CONCEPT_POTENZIALANALYSE"],
  ["CONCEPT_WESENTLICHE_AENDERUNG_DER_VERHAELTNISSE", "triggers", "CONCEPT_AENDERUNGSBESCHEID"],
  ["DEC_OBJECTION_RES_SGG_85", "triggers", "KLAGE_SGB2"],
  ["CONCEPT_ERSTAUSSTATTUNG", "exception_to", "CONCEPT_REGELBEDARF"],
  ["CONCEPT_GRENZEN_MITWIRKUNG", "exception_to", "CONCEPT_MITWIRKUNGSPFLICHT"],
  ["CONCEPT_ANLAGE_VM", "evidence_for", "CONCEPT_VERMOEGEN"],
  ["CONCEPT_BILDUNGSGUTSCHEIN_ISSUANCE", "evidence_for", "CONCEPT_WEITERBILDUNGSKOSTEN_COVERAGE"],
  ["CONCEPT_VERWALTUNGSAKT_BESCHEID", "broader_than", "DEC_OBJECTION_RES_SGG_85"],
  ["CONCEPT_BEKANNTGABE_EINES_VERWALTUNGSAKTS", "broader_than", "CONCEPT_ZUSTELLUNG"],
  ["CONCEPT_BEWILLIGUNGSZEITRAUM", "part_of", "BEWG_001"],
  ["CONCEPT_MITGLIED_DER_BEDARFSGEMEINSCHAFT", "part_of", "CONCEPT_BEDARFSGEMEINSCHAFT"],
  ["CONCEPT_KOOPERATIONSPLAN", "supersedes", "EGV_001"],
  ["CONCEPT_BG_NUMMER", "identifies", "CONCEPT_BEDARFSGEMEINSCHAFT"],
  ["CONCEPT_KUNDENNUMMER", "identifies", "CONCEPT_KUNDIN_ODER_KUNDE"],
  ["CONCEPT_VERMOEGEN", "related_to", "CONCEPT_EINKOMMEN"],
  ["MEHRB_001", "related_to", "CONCEPT_REGELBEDARF"],
  ["CONCEPT_SGB2_VORLAUFIGE_LEISTUNG", "close_match", "DECISION_TEMPORARY_SGB2_41A"],
  ["CONCEPT_SGB2_ABSCHLIESSENDE_EINSCHEIDUNG", "exact_match", "DECISION_FINAL_SGB2_41A"],
];

export const keyOf = ([subject, type, object]: RelationKey): string => `${subject}|${type}|${object}`;
