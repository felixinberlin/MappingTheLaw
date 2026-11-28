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
