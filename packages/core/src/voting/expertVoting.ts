// SPDX-License-Identifier: Apache-2.0
import { isIsoDate } from '../trust/records.js';
import { relationDigest, type VoteCitation, type VoteRelation } from './relationDigest.js';

export type ExpertRole = 'sozialberatung' | 'anwaltschaft' | 'wissenschaft' | 'verwaltung';

export interface ExpertProfile {
  id: string;
  role: ExpertRole;
  verified: boolean;
}

export type VoteChoice = 'zustimmen' | 'ablehnen' | 'alternative' | 'eingrenzen' | 'enthalten';

export interface ExpertVote {
  id: string;
  relationId: string;
  expertId: string;
  choice: VoteChoice;
  alternativePredicate?: string;
  scopeNote?: string;
  citation?: VoteCitation;
  confidence?: 'hoch' | 'mittel' | 'niedrig';
  comment?: string;
  statement: string;
  relationDigest: string;
}

export interface OrderedExpertVote {
  vote: ExpertVote;
  /** Sequence supplied by the history reader or by the release. */
  order: number;
}

export type ExpertStatus =
  | 'offen'
  | 'fachlich_bestaetigt'
  | 'fachlich_abgelehnt'
  | 'korrektur_vorgeschlagen'
  | 'strittig';

export interface VotingPolicy {
  quorum: number;
  majority: number;
  minRolesForConfirmed: number;
}

/** Roadmap proposal E5. Storage and the UI may pass an explicitly configured policy. */
export const DRAFT_VOTING_POLICY: Readonly<VotingPolicy> = Object.freeze({
  quorum: 3,
  majority: 2 / 3,
  minRolesForConfirmed: 2,
});

export type VoteProblem =
  | 'citation_required'
  | 'citation_incomplete'
  | 'predicate_required'
  | 'predicate_unchanged'
  | 'scope_required'
  | 'case_data_suspected'
  | 'unknown_expert';

const casePatterns = [
  /\b\d{3}[A-Z]\d{6}\b/i,
  /\b(?:Kundennummer|BG[- ]?Nummer|Aktenzeichen)\s*[:=]\s*(?=[0-9A-Z/-]*\d)[0-9A-Z/-]{4,}\b/i,
  /\b(?:geb(?:\.|oren)(?:\s+am)?|Geburtsdatum\s*:?)\s*(?:\d{1,2}\.\s*\d{1,2}\.\s*\d{2,4}|\d{4}-\d{2}-\d{2})/i,
  // BG numbers: 12345BG1234567 or 12345//1234567 (Jobcenter), 123456/1234567 (municipal).
  /\b\d{5} ?(?:BG|\/\/) ?\d{7}\b/i,
  /\b\d{6}\/\d{7}\b/,
  // IBANs: German ones also with spaces, others written as one word.
  /\bDE\d{2}(?: ?\d{4}){4} ?\d{2}\b/i,
  /\b[A-Z]{2}\d{2}[A-Z0-9]{12,30}\b/i,
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
  // Phone numbers: German (0176 1234567, 030/1234567) and international (+49 30 1234567).
  /(?:\+49|\b0049)[\s/-]?[1-9]\d{1,4}[\s/-]?\d{3,}/,
  /(?<![\d.-])\b0[1-9]\d{1,4}[\s/-]?\d{4,}\b/,
];

const street =
  /(?:^|[^\p{L}])([\p{Lu}][\p{L}-]*(?:straße|str\.|gasse|platz|weg|allee)|[\p{Lu}][\p{L}-]*(?:\s+[\p{Lu}][\p{L}-]*)*\s+(?:Straße|Weg|Allee|Platz|Gasse))\s+(\d+[a-z]?)\b/gu;
/** Compounds on -weg or -platz that are legal or everyday terms, not addresses. */
const notAStreet = /^(?:Rechts|Arbeits|Fahrt|Heim|Verwaltungs|Bildungs|Dienst|Pendel|Lösungs|Zahlungs|Ausbildungs|Studien)(?:weg|platz)$/u;
/** A number that measures something or counts an instance is no house number. */
const measureAfter = /^(?:[.,]\d|\.\s*\p{Lu}\p{Ll}*\s*Instanz|\s*(?:km|m\b|Meter|Kilometer|Std\.?|Stunden?|Minuten?|Min\.|h\b|%|Euro|EUR|€|Tage?n?|Wochen?|Monate?n?|Instanz))/u;

function hasStreetAddress(value: string): boolean {
  for (const match of value.matchAll(street)) {
    const name = match[1]!;
    const after = value.slice(match.index! + match[0].length);
    if (notAStreet.test(name) || measureAfter.test(after)) continue;
    return true;
  }
  return false;
}

/**
 * The project's one check for personal and case data in texts: votes, forms, schema.org and term links use it. Add
 * patterns here, not in a package. It finds known formats only. Names, for example, are not found, so `false` does not
 * mean that a text is safe to publish.
 */
export const looksLikeCaseData = (value: string) => casePatterns.some((pattern) => pattern.test(value)) || hasStreetAddress(value);

/** Semantic checks after schema validation. A match in free text requires review. */
export function validateVote(
  vote: Pick<ExpertVote, 'choice' | 'citation' | 'alternativePredicate' | 'scopeNote' | 'comment'>,
  relation: VoteRelation,
): VoteProblem[] {
  const { choice, citation, alternativePredicate, scopeNote, comment } = vote;
  const problems: VoteProblem[] = [];
  const objects = choice === 'ablehnen' || choice === 'alternative' || choice === 'eingrenzen';
  if (objects && !citation) problems.push('citation_required');
  if (citation && (!citation.fundstelle.trim() || !isIsoDate(citation.quellenstand))) {
    problems.push('citation_incomplete');
  }
  if (choice === 'alternative') {
    if (!alternativePredicate?.trim()) problems.push('predicate_required');
    else if (alternativePredicate.trim() === relation.p) problems.push('predicate_unchanged');
  }
  if (choice === 'eingrenzen' && !scopeNote?.trim()) problems.push('scope_required');
  if ([comment, scopeNote, citation?.fundstelle, citation?.note].some(
    value => value !== undefined && looksLikeCaseData(value),
  )) problems.push('case_data_suspected');
  return problems;
}

interface AssessedVote {
  vote: ExpertVote;
  expert: ExpertProfile;
}

export interface Position {
  choice: VoteChoice;
  alternativePredicate?: string;
  votes: AssessedVote[];
}

export interface ExpertAssessment {
  relationId: string;
  relationDigest: string;
  status: ExpertStatus;
}

export interface Tally extends ExpertAssessment {
  /** All current valid verified votes, including abstentions. */
  counted: number;
  decisive: number;
  agree: number;
  reject: number;
  change: number;
  abstain: number;
  hints: AssessedVote[];
  stale: AssessedVote[];
  positions: Position[];
  roles: ExpertRole[];
  invalid: { voteId: string; problems: VoteProblem[] }[];
}

/** Latest vote per expert for one relation, ordered by trusted sequence. */
export function latestVotes(votes: readonly OrderedExpertVote[], relationId: string): ExpertVote[] {
  const byExpert = new Map<string, OrderedExpertVote>();
  const used = new Set<number>();
  for (const entry of votes) {
    const { vote, order } = entry;
    if (vote.relationId !== relationId) continue;
    if (!Number.isSafeInteger(order) || order < 1 || used.has(order)) {
      throw new RangeError('Votes for a relation need distinct positive sequence numbers.');
    }
    used.add(order);
    const previous = byExpert.get(vote.expertId);
    if (!previous || order > previous.order) byExpert.set(vote.expertId, entry);
  }
  return [...byExpert.values()].sort((a, b) => a.order - b.order).map(({ vote }) => vote);
}

function positionsOf(votes: readonly AssessedVote[]): Position[] {
  const byChoice = new Map<string, Position>();
  for (const entry of votes) {
    const { choice, alternativePredicate } = entry.vote;
    const key = choice === 'alternative' ? choice + ':' + alternativePredicate : choice;
    const position = byChoice.get(key) ?? {
      choice,
      ...(choice === 'alternative' ? { alternativePredicate } : {}),
      votes: [],
    };
    position.votes.push(entry);
    byChoice.set(key, position);
  }
  return [...byChoice.values()].sort((a, b) => b.votes.length - a.votes.length);
}

function checkPolicy(policy: VotingPolicy) {
  const { quorum, majority, minRolesForConfirmed } = policy;
  if (!Number.isSafeInteger(quorum) || quorum < 1
      || !(majority > 0.5 && majority <= 1)
      || !Number.isSafeInteger(minRolesForConfirmed) || minRolesForConfirmed < 1) {
    throw new RangeError('Invalid expert voting policy.');
  }
}

function statusFor(
  agree: number, reject: number, change: number, roles: readonly ExpertRole[], policy: VotingPolicy,
): ExpertStatus {
  const decisive = agree + reject + change;
  if (decisive < policy.quorum) return 'offen';
  if (agree / decisive >= policy.majority) {
    if (reject + change > 0) return 'strittig';
    return roles.length >= policy.minRolesForConfirmed ? 'fachlich_bestaetigt' : 'offen';
  }
  if (reject / decisive >= policy.majority) return 'fachlich_abgelehnt';
  if (change / decisive >= policy.majority) return 'korrektur_vorgeschlagen';
  return 'strittig';
}

export function tallyRelation(
  relation: VoteRelation,
  votes: readonly OrderedExpertVote[],
  experts: Readonly<Record<string, ExpertProfile>>,
  policy: Readonly<VotingPolicy> = DRAFT_VOTING_POLICY,
): Tally {
  checkPolicy(policy);
  const digest = relationDigest(relation);
  const hints: AssessedVote[] = [];
  const stale: AssessedVote[] = [];
  const counted: AssessedVote[] = [];
  const invalid: Tally['invalid'] = [];

  for (const vote of latestVotes(votes, relation.id)) {
    const problems = validateVote(vote, relation);
    if (problems.length) {
      invalid.push({ voteId: vote.id, problems });
      continue;
    }
    const expert = Object.hasOwn(experts, vote.expertId) ? experts[vote.expertId] : undefined;
    if (!expert) {
      // Never drop a vote silently: an unknown pseudonym is reported.
      invalid.push({ voteId: vote.id, problems: ['unknown_expert'] });
      continue;
    }
    const entry = { vote, expert };
    if (vote.relationDigest !== digest) stale.push(entry);
    else if (!expert.verified) hints.push(entry);
    else counted.push(entry);
  }

  const count = (choice: VoteChoice) => counted.filter(entry => entry.vote.choice === choice).length;
  const agree = count('zustimmen');
  const reject = count('ablehnen');
  const change = count('alternative') + count('eingrenzen');
  const abstain = count('enthalten');
  const roles = [...new Set(counted
    .filter(entry => entry.vote.choice !== 'enthalten')
    .map(entry => entry.expert.role))].sort();
  return {
    relationId: relation.id, relationDigest: digest,
    status: statusFor(agree, reject, change, roles, policy),
    counted: counted.length, decisive: agree + reject + change, agree, reject, change, abstain,
    hints, stale, invalid, positions: positionsOf(counted), roles,
  };
}
