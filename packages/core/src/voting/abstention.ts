// SPDX-License-Identifier: Apache-2.0
import type { ExpertAssessment, ExpertStatus } from './expertVoting.js';
import { relationDigest, type VoteRelation } from './relationDigest.js';

type NonConfirmedStatus = Exclude<ExpertStatus, 'fachlich_bestaetigt'>;
type AbstentionReason = NonConfirmedStatus | 'fachstatus_fehlt' | 'fassung_geaendert';

export type AbstentionDecision =
  | { abstain: false }
  | { abstain: true; reason: AbstentionReason; message: string };

const messages: Record<AbstentionReason, string> = {
  offen: 'Die fachliche Prüfung dieser Verbindung ist noch offen.',
  strittig: 'Fachleute beurteilen diese Verbindung unterschiedlich.',
  fachlich_abgelehnt: 'Fachleute haben diese Verbindung abgelehnt.',
  korrektur_vorgeschlagen: 'Zu dieser Verbindung liegt ein fachlicher Korrekturvorschlag vor.',
  fachstatus_fehlt: 'Für diese Verbindung liegt kein Fachstatus vor.',
  fassung_geaendert: 'Für die aktuelle Fassung dieser Verbindung liegt kein Fachstatus vor.',
};

function abstain(reason: AbstentionReason): AbstentionDecision {
  return { abstain: true, reason, message: messages[reason] };
}

/** Allow answers only for a current expert confirmation of this exact relation. */
export function shouldAbstain(
  relation: VoteRelation,
  assessment?: Readonly<ExpertAssessment> | null,
): AbstentionDecision {
  if (!assessment || assessment.relationId !== relation.id) return abstain('fachstatus_fehlt');
  if (assessment.relationDigest !== relationDigest(relation)) return abstain('fassung_geaendert');
  if (assessment.status === 'fachlich_bestaetigt') return { abstain: false };
  if (!Object.hasOwn(messages, assessment.status)) return abstain('fachstatus_fehlt');
  return abstain(assessment.status);
}
