// SPDX-License-Identifier: Apache-2.0
import { isIsoDate } from '../trust/records.js';

interface DatedRelation {
  applicability?: {
    mode: string;
    from?: string | null;
    until?: string | null;
  } | null;
}

export type ApplicabilityAtDate = 'applies' | 'does_not_apply' | 'unknown';

function classify(applicability: DatedRelation['applicability'], date: string): ApplicabilityAtDate {
  if (!applicability) return 'unknown';
  const { mode, from, until } = applicability;

  switch (mode) {
    case 'atemporal':
      return from == null && until == null ? 'applies' : 'unknown';
    case 'open_ended':
      if (!isIsoDate(from) || until != null) return 'unknown';
      return date < from ? 'does_not_apply' : 'applies';
    case 'bounded':
      if (!isIsoDate(from) || !isIsoDate(until) || from > until) return 'unknown';
      return date < from || date > until ? 'does_not_apply' : 'applies';
    default:
      return 'unknown';
  }
}

/** Classify every relation in release order for a calendar date, with inclusive bounds. */
export function relationsAt<R extends DatedRelation>(
  release: { relations: readonly R[] },
  date: string,
): { relation: R; status: ApplicabilityAtDate }[] {
  if (!isIsoDate(date)) throw new RangeError('Expected a calendar date in YYYY-MM-DD format');
  return release.relations.map(relation => ({ relation, status: classify(relation.applicability, date) }));
}

export interface TemporalApplicabilityDiff<R> {
  readonly beforeDate: string;
  readonly afterDate: string;
  readonly activated: readonly R[];
  readonly expired: readonly R[];
  readonly unchangedActive: readonly R[];
  readonly unchangedInactive: readonly R[];
  readonly unspecifiedOrUnknown: readonly R[];
}

/**
 * Partition relations in input order between two calendar dates.
 * Reuses relationsAt so inclusive bounds and unknown-handling stay identical.
 */
export function diffRelationsBetweenDates<R extends DatedRelation>(
  release: { relations: readonly R[] },
  beforeDate: string,
  afterDate: string,
): TemporalApplicabilityDiff<R> {
  const before = relationsAt(release, beforeDate);
  const after = relationsAt(release, afterDate);
  const activated: R[] = [];
  const expired: R[] = [];
  const unchangedActive: R[] = [];
  const unchangedInactive: R[] = [];
  const unspecifiedOrUnknown: R[] = [];

  for (let i = 0; i < release.relations.length; i++) {
    const relation = release.relations[i];
    const b = before[i].status;
    const a = after[i].status;
    if (b === 'unknown' || a === 'unknown') {
      unspecifiedOrUnknown.push(relation);
    } else if (b === 'does_not_apply' && a === 'applies') {
      activated.push(relation);
    } else if (b === 'applies' && a === 'does_not_apply') {
      expired.push(relation);
    } else if (b === 'applies' && a === 'applies') {
      unchangedActive.push(relation);
    } else {
      unchangedInactive.push(relation);
    }
  }

  return {
    beforeDate,
    afterDate,
    activated,
    expired,
    unchangedActive,
    unchangedInactive,
    unspecifiedOrUnknown,
  };
}

export type PeriodSlot = 'edge' | 's' | 'o';
export type ConceptSlot = 's' | 'o';

export interface DatedConcept {
  readonly id: string;
  readonly validity?: {
    readonly from?: string | null;
    readonly until?: string | null;
  } | null;
}

export interface EndpointPeriodConflict {
  readonly earlierSlot: PeriodSlot;
  readonly until: string;
  readonly laterSlot: PeriodSlot;
  readonly from: string;
}

export interface RelationPeriodCheck<R> {
  readonly relation: R;
  readonly missingSlots: readonly PeriodSlot[];
  readonly conflict: EndpointPeriodConflict | null;
  readonly endpointsOutsideDate: readonly ConceptSlot[];
}

interface SlotSpan {
  readonly slot: PeriodSlot;
  readonly from: string | null;
  readonly until: string | null;
}

const SLOT_ORDER: Readonly<Record<PeriodSlot, number>> = { edge: 0, s: 1, o: 2 };

function validConceptSpan(validity: DatedConcept['validity']): { from: string | null; until: string | null } | null {
  if (!validity) return null;
  const from = validity.from ?? null;
  const until = validity.until ?? null;
  if (from !== null && !isIsoDate(from)) return null;
  if (until !== null && !isIsoDate(until)) return null;
  if (from === null && until === null) return null;
  if (from !== null && until !== null && from > until) return null;
  return { from, until };
}

function validEdgeSpan(applicability: DatedRelation['applicability']): { from: string | null; until: string | null } | 'atemporal' | null {
  if (!applicability) return null;
  const { mode, from, until } = applicability;
  if (mode === 'atemporal') {
    return from == null && until == null ? 'atemporal' : null;
  }
  if (mode === 'open_ended') {
    return isIsoDate(from) && until == null ? { from, until: null } : null;
  }
  if (mode === 'bounded') {
    return isIsoDate(from) && isIsoDate(until) && from <= until ? { from, until } : null;
  }
  return null;
}

/**
 * Advisory consistency check comparing each relation's applicability period with the validity
 * periods of its concept endpoints (review leads only — never modifies or drops relations).
 */
export function inspectRelationPeriods<R extends DatedRelation & { readonly s: string; readonly o: string }>(
  release: { readonly concepts: readonly DatedConcept[]; readonly relations: readonly R[] },
  date?: string,
): RelationPeriodCheck<R>[] {
  if (date !== undefined && !isIsoDate(date)) {
    throw new RangeError('Expected a calendar date in YYYY-MM-DD format');
  }
  const conceptMap = new Map<string, DatedConcept>();
  for (const concept of release.concepts) {
    conceptMap.set(`concept:${concept.id}`, concept);
  }

  return release.relations.map(relation => {
    const spans: SlotSpan[] = [];
    const missingSlots: PeriodSlot[] = [];
    const conceptSpans: { slot: ConceptSlot; from: string | null; until: string | null }[] = [];

    const edgeSpan = validEdgeSpan(relation.applicability);
    if (edgeSpan === null) {
      missingSlots.push('edge');
    } else if (edgeSpan !== 'atemporal') {
      spans.push({ slot: 'edge', from: edgeSpan.from, until: edgeSpan.until });
    }

    const slots: readonly ConceptSlot[] = ['s', 'o'];
    for (const slot of slots) {
      const endpoint = relation[slot];
      if (!endpoint.startsWith('concept:')) continue;
      const concept = conceptMap.get(endpoint);
      const span = validConceptSpan(concept?.validity);
      if (!span) {
        missingSlots.push(slot);
      } else {
        spans.push({ slot, from: span.from, until: span.until });
        conceptSpans.push({ slot, from: span.from, until: span.until });
      }
    }

    let latestStart: { slot: PeriodSlot; from: string } | null = null;
    let earliestEnd: { slot: PeriodSlot; until: string } | null = null;
    for (const span of spans) {
      if (span.from !== null) {
        if (
          !latestStart ||
          span.from > latestStart.from ||
          (span.from === latestStart.from && SLOT_ORDER[span.slot] < SLOT_ORDER[latestStart.slot])
        ) {
          latestStart = { slot: span.slot, from: span.from };
        }
      }
      if (span.until !== null) {
        if (
          !earliestEnd ||
          span.until < earliestEnd.until ||
          (span.until === earliestEnd.until && SLOT_ORDER[span.slot] < SLOT_ORDER[earliestEnd.slot])
        ) {
          earliestEnd = { slot: span.slot, until: span.until };
        }
      }
    }

    const conflict: EndpointPeriodConflict | null =
      latestStart && earliestEnd && latestStart.from > earliestEnd.until
        ? {
            earlierSlot: earliestEnd.slot,
            until: earliestEnd.until,
            laterSlot: latestStart.slot,
            from: latestStart.from,
          }
        : null;

    const endpointsOutsideDate: ConceptSlot[] = [];
    if (date !== undefined && classify(relation.applicability, date) === 'applies') {
      for (const span of conceptSpans) {
        if ((span.from !== null && date < span.from) || (span.until !== null && date > span.until)) {
          endpointsOutsideDate.push(span.slot);
        }
      }
    }

    return { relation, missingSlots, conflict, endpointsOutsideDate };
  });
}
