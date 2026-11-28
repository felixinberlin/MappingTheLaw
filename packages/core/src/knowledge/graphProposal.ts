// SPDX-License-Identifier: Apache-2.0
// A proposed weighting of the graph (WG-02, Félix 18 November 2026: "lets say i find a combination of agent weights
// that i like. I want at least in local to send the proposal"). A proposal names the edition it was tuned on, the
// graph it saw (input digest and counts) and only the differences of its settings, so it can be read again on a later,
// larger graph and compared there. It is never an edition by itself and never a review; the Studio adopts it as an
// edition (content/semantic/graph-profiles.json) only when someone saves it there. Pure: dates are passed in.
import { tuningDiff, tuningFromDiff, type ProfilesFile, type Tuning } from './graphTuning.js';

export const PROPOSAL_FORMAT = 'semantic-graph-edition-proposal-v1';

export interface EditionProposal {
  format: typeof PROPOSAL_FORMAT;
  name: string;
  note: string;
  by: string;
  createdAt: string;
  /** The edition the settings start from and the graph they were tried on. */
  basedOn: { edition: string; inputDigest: string; accepted: number; candidates: number };
  /** What the settings gave on that graph, against the edition. */
  result: { accepted: number; candidates: number; entered: number; dropped: number; rebanded: number };
  /** Only what differs from the edition (graphTuning.ts, tuningDiff). */
  tuning: Record<string, unknown>;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const NAME_MAX = 80, NOTE_MAX = 2000;

/** A file and edition name from a person's words: lower case, a–z, digits and hyphens; empty when nothing is left. */
export function proposalSlug(name: string): string {
  return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
}

/** `editionId`: the edition the settings were tuned on (default the active one; the Explorer may start from another). */
export function editionProposal(file: ProfilesFile, tuning: Tuning, facts: Omit<EditionProposal, 'format' | 'tuning' | 'basedOn'> & { basedOn: Omit<EditionProposal['basedOn'], 'edition'> }, editionId = file.active): EditionProposal {
  return { format: PROPOSAL_FORMAT, name: facts.name.trim(), note: facts.note.trim(), by: facts.by, createdAt: facts.createdAt,
    basedOn: { edition: editionId, ...facts.basedOn }, result: facts.result, tuning: tuningDiff(file, tuning, editionId) };
}

const isCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0;
const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : undefined;

/**
 * Reads a proposal from untrusted JSON (a browser, a downloaded file): every field is checked, the settings are read
 * through `tuningFromDiff` (unknown keys dropped, numbers clamped) and written back as their differences. Throws with
 * the first problem.
 */
export function readEditionProposal(file: ProfilesFile, value: unknown): { proposal: EditionProposal; tuning: Tuning } {
  const p = record(value), basedOn = record(p?.basedOn), result = record(p?.result);
  if (!p || p.format !== PROPOSAL_FORMAT) throw new Error('Not an edition proposal');
  if (typeof p.name !== 'string' || !proposalSlug(p.name) || p.name.length > NAME_MAX) throw new Error('A proposal needs a short name');
  if (typeof p.note !== 'string' || p.note.length > NOTE_MAX) throw new Error('The note is too long');
  if (typeof p.by !== 'string' || !/^[a-z0-9-]{1,40}$/.test(p.by)) throw new Error('Unknown author');
  if (typeof p.createdAt !== 'string' || !DATE.test(p.createdAt) || Number.isNaN(Date.parse(`${p.createdAt}T00:00:00Z`))) throw new Error('Invalid date');
  if (!basedOn || typeof basedOn.edition !== 'string' || !Object.hasOwn(file.profiles, basedOn.edition) || typeof basedOn.inputDigest !== 'string'
    || !isCount(basedOn.accepted) || !isCount(basedOn.candidates)) throw new Error('Unknown base edition');
  if (!result || !['accepted', 'candidates', 'entered', 'dropped', 'rebanded'].every(k => isCount(result[k]))) throw new Error('Invalid result counts');
  const tuning = tuningFromDiff(file, p.tuning, basedOn.edition);
  const proposal: EditionProposal = {
    format: PROPOSAL_FORMAT, name: p.name.trim(), note: p.note.trim(), by: p.by, createdAt: p.createdAt,
    basedOn: { edition: basedOn.edition, inputDigest: basedOn.inputDigest, accepted: Number(basedOn.accepted), candidates: Number(basedOn.candidates) },
    result: { accepted: Number(result.accepted), candidates: Number(result.candidates), entered: Number(result.entered), dropped: Number(result.dropped), rebanded: Number(result.rebanded) },
    tuning: tuningDiff(file, tuning, basedOn.edition),
  };
  return { proposal, tuning };
}
