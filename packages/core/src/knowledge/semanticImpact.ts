// SPDX-License-Identifier: Apache-2.0
/**
 * Dependency-aware triage of changed SEM-03 source records across the canonical
 * semantic graph. No fuzzy matching, auto-approved legal claims, or user data.
 *
 * Input concepts must come from the 32 listed canonical semantic JSON modules.
 * Generated aggregates may be used for read-only tests/compatibility only.
 */
import { assessSemanticEvidence, isReferenceAdjudicated } from './evidenceGate.js';
import { relationIndex } from './semanticRelations.js';
import type { ClaimMapping, EvidenceAssessment, EvidenceSource, EvidenceDispute, SemanticConceptEvidenceInput } from './evidenceGate.js';

export interface SemanticImpactConcept extends SemanticConceptEvidenceInput {
  rawConceptId: string;
  labelDe: string;
  relatedConcepts: readonly string[];
}

export interface SemanticProvenance {
  sources: readonly EvidenceSource[];
  claimMappings: readonly ClaimMapping[];
}

export interface SourceChange {
  sourceId: string;
  /** A refresh of retrievalDate alone does not constitute legal drift. */
  changedFields: ('ADDED' | 'REMOVED' | 'CONTENT_DIGEST' | 'AUTHORITY' | 'VERIFICATION' | 'STABLE_URL' | 'EFFECTIVE_WINDOW' | 'MANUAL_REVIEW_REQUEST')[];
}

export interface ReferenceHygieneRecord {
  referencedFrom: readonly string[];
  reviewStatus: string;
  humanDecision: string | null;
  rawId?: string;
  target?: string;
}

export interface ReferenceHygiene {
  /** An ambiguous record always names the alias it could not resolve. */
  ambiguousRawIdMappings: readonly (ReferenceHygieneRecord & { rawId: string })[];
  unresolvedReferenceMappings: readonly ReferenceHygieneRecord[];
}

export interface SemanticReferenceWarning {
  code: 'AMBIGUOUS_RELATION' | 'UNRESOLVED_RELATION';
  target: string;
  reviewStatus: string;
}

export interface ImpactedConcept {
  conceptId: string;
  labelDe: string;
  /** 0 = source maps directly to this concept, 1+ = reverse graph dependency. */
  depth: number;
  rootConceptIds: string[];
  changedSourceIds: string[];
  referenceWarnings: SemanticReferenceWarning[];
  evidence: EvidenceAssessment;
}

export interface SemanticImpactReport {
  asOf: string;
  changes: SourceChange[];
  impactedConcepts: ImpactedConcept[];
  /** Changes without a mapping in either registry are not silently ignored. */
  unmappedSourceIds: string[];
  /** Ambiguous or unresolved links cannot be used to claim complete impact. */
  graphComplete: boolean;
  totalConcepts: number;
}

/**
 * Diff source identities/content semantics, not refresh timestamps. This
 * compares *recorded* source excerpts/metadata; it never checks remote law.
 */
export function diffSemanticSourceRegistry(
  before: readonly EvidenceSource[],
  after: readonly EvidenceSource[],
): SourceChange[] {
  const index = (list: readonly EvidenceSource[]) => {
    const m = new Map<string, EvidenceSource>();
    for (const source of list) {
      if (m.has(source.sourceId)) throw new Error('Duplicate source ID: ' + source.sourceId);
      m.set(source.sourceId, source);
    }
    return m;
  };
  const old = index(before);
  const next = index(after);
  const changes: SourceChange[] = [];
  for (const sourceId of [...new Set([...old.keys(), ...next.keys()])].sort()) {
    const a = old.get(sourceId), b = next.get(sourceId);
    const changedFields: SourceChange['changedFields'] = [];
    if (!a) changedFields.push('ADDED');
    else if (!b) changedFields.push('REMOVED');
    else {
      if (a.contentDigest !== b.contentDigest) changedFields.push('CONTENT_DIGEST');
      if (a.authority !== b.authority) changedFields.push('AUTHORITY');
      if (a.verificationStatus !== b.verificationStatus) changedFields.push('VERIFICATION');
      if ((a.stableUrl ?? null) !== (b.stableUrl ?? null)) changedFields.push('STABLE_URL');
      if (a.effectiveWindow.effectiveFrom !== b.effectiveWindow.effectiveFrom ||
        a.effectiveWindow.effectiveUntil !== b.effectiveWindow.effectiveUntil ||
        a.effectiveWindow.isCurrentFassung !== b.effectiveWindow.isCurrentFassung) changedFields.push('EFFECTIVE_WINDOW');
    }
    if (changedFields.length) changes.push({ sourceId, changedFields });
  }
  return changes;
}

function buildDependents(concepts: readonly SemanticImpactConcept[]) {
  // One resolution rule for every caller (semanticRelations.ts); it also refuses duplicate canonical ids.
  const index = relationIndex(concepts);
  const byId = new Map(concepts.map(c => [c.id, c]));

  // c.relatedConcepts points to prerequisites; reverse it for change impact.
  const dependents = new Map<string, Set<string>>();
  const graphWarnings = new Map<string, SemanticReferenceWarning[]>();
  for (const c of concepts) {
    for (const ref of c.relatedConcepts) {
      const resolved = index.resolve(ref);
      if (resolved.kind !== 'resolved') {
        const warnings = graphWarnings.get(c.id) ?? [];
        const code = resolved.kind === 'ambiguous' ? 'AMBIGUOUS_RELATION' : 'UNRESOLVED_RELATION';
        if (!warnings.some(w => w.code === code && w.target === ref)) {
          warnings.push({ code, target: ref, reviewStatus: 'NEEDS_HUMAN_REVIEW' });
        }
        graphWarnings.set(c.id, warnings);
        continue;
      }
      const targetId = resolved.id;
      const reverse = dependents.get(targetId) ?? new Set<string>();
      reverse.add(c.id);
      dependents.set(targetId, reverse);
    }
  }
  return { byId, dependents, graphWarnings };
}

function hygieneForConcept(id: string, registry?: ReferenceHygiene): SemanticReferenceWarning[] {
  if (!registry) return [];
  const records: SemanticReferenceWarning[] = [];
  const include = (items: readonly ReferenceHygieneRecord[], code: SemanticReferenceWarning['code']) => {
    for (const item of items) {
      if (!item.referencedFrom.includes(id) || isReferenceAdjudicated(item)) continue;
      records.push({ code, target: item.rawId ?? item.target ?? '', reviewStatus: item.reviewStatus });
    }
  };
  include(registry.ambiguousRawIdMappings, 'AMBIGUOUS_RELATION');
  include(registry.unresolvedReferenceMappings, 'UNRESOLVED_RELATION');
  return records;
}

interface ImpactEntry {
  depth: number;
  roots: Set<string>;
  sources: Set<string>;
}

function collectRootsBySource(
  claimMappings: readonly ClaimMapping[],
  changedIds: Set<string>,
  byId: Map<string, SemanticImpactConcept>,
): Map<string, Set<string>> {
  const rootsBySource = new Map<string, Set<string>>();
  for (const mapping of claimMappings) {
    if (!changedIds.has(mapping.sourceId)) continue;
    if (!byId.has(mapping.conceptId)) {
      throw new Error('Provenance references unknown concept: ' + mapping.conceptId);
    }
    const mapped = rootsBySource.get(mapping.sourceId) ?? new Set<string>();
    mapped.add(mapping.conceptId);
    rootsBySource.set(mapping.sourceId, mapped);
  }
  return rootsBySource;
}

function traverseImpact(
  rootsBySource: Map<string, Set<string>>,
  dependents: Map<string, Set<string>>,
  maxDepth: number,
): Map<string, ImpactEntry> {
  const impact = new Map<string, ImpactEntry>();

  for (const [sourceId, roots] of rootsBySource) {
    for (const rootId of roots) {
      const seen = new Set<string>([rootId]);
      const queue = [{ id: rootId, depth: 0 }];
      for (let offset = 0; offset < queue.length; offset++) {
        const { id, depth } = queue[offset];
        const previous = impact.get(id);
        if (!previous) {
          impact.set(id, { depth, roots: new Set([rootId]), sources: new Set([sourceId]) });
        } else {
          previous.depth = Math.min(previous.depth, depth);
          previous.roots.add(rootId);
          previous.sources.add(sourceId);
        }
        if (depth >= maxDepth) continue;
        for (const dependent of dependents.get(id) ?? []) {
          if (seen.has(dependent)) continue;
          seen.add(dependent);
          queue.push({ id: dependent, depth: depth + 1 });
        }
      }
    }
  }

  return impact;
}

/**
 * For each changed source, find direct concept mappings from BOTH versions
 * (removed mappings must still trigger review). Expand through the canonical
 * semantic relatedConcepts graph only when the target resolves uniquely.
 */
export function buildSemanticSourceImpactReport(input: {
  concepts: readonly SemanticImpactConcept[];
  before: SemanticProvenance;
  after: SemanticProvenance;
  asOf: string;
  referenceHygiene?: ReferenceHygiene;
  /** Explicit human request to assess current source dependents, not evidence of a change. */
  reviewSourceIds?: readonly string[];
  openDisputes?: readonly EvidenceDispute[];
  maxDepth?: number;
  recheckAfterDays?: number;
}): SemanticImpactReport {
  const maxDepth = input.maxDepth ?? 2;
  if (!Number.isInteger(maxDepth) || maxDepth < 0 || maxDepth > 4) {
    throw new Error('maxDepth must be an integer between 0 and 4');
  }
  const changes = diffSemanticSourceRegistry(input.before.sources, input.after.sources);
  const existingIds = new Set([...input.before.sources, ...input.after.sources].map(source => source.sourceId));
  for (const sourceId of input.reviewSourceIds ?? []) {
    if (!existingIds.has(sourceId)) throw new Error('Unknown source selected for review: ' + sourceId);
    const previous = changes.find(change => change.sourceId === sourceId);
    if (!previous) changes.push({ sourceId, changedFields: ['MANUAL_REVIEW_REQUEST'] });
  }
  changes.sort((a, b) => a.sourceId.localeCompare(b.sourceId));
  const changedIds = new Set(changes.map(change => change.sourceId));
  const { byId, dependents, graphWarnings } = buildDependents(input.concepts);

  const rootsBySource = collectRootsBySource(
    [...input.before.claimMappings, ...input.after.claimMappings],
    changedIds,
    byId,
  );
  const unmappedSourceIds = changes.filter(change => !rootsBySource.has(change.sourceId)).map(change => change.sourceId);
  const impact = traverseImpact(rootsBySource, dependents, maxDepth);

  const impactedConcepts: ImpactedConcept[] = [...impact.entries()].map(([id, entry]) => {
    const concept = byId.get(id)!;
    const graph = graphWarnings.get(id) ?? [];
    const hygiene = hygieneForConcept(id, input.referenceHygiene);
    const referenceWarnings = [...graph, ...hygiene]
      .filter((warning, n, all) => all.findIndex(other => other.code === warning.code && other.target === warning.target) === n)
      .sort((a,b) => (a.code + ':' + a.target).localeCompare(b.code + ':' + b.target));
    return {
      conceptId: id,
      labelDe: concept.labelDe,
      depth: entry.depth,
      rootConceptIds: [...entry.roots].sort(),
      changedSourceIds: [...entry.sources].sort(),
      referenceWarnings,
      evidence: assessSemanticEvidence(concept, input.after, input.asOf, {
        openDisputes: input.openDisputes, referenceHygiene: input.referenceHygiene, recheckAfterDays: input.recheckAfterDays,
      }),
    };
  }).sort((a, b) => a.depth - b.depth || a.conceptId.localeCompare(b.conceptId));

  // Without a full review of unresolved/ambiguous links we cannot promise
  // comprehensive downstream coverage, even if the returned list is useful.
  const graphComplete = unmappedSourceIds.length === 0 &&
    [...graphWarnings.values()].every(warnings => warnings.length === 0) &&
    !impactedConcepts.some(item => item.referenceWarnings.length > 0);

  return {
    asOf: input.asOf, changes, impactedConcepts, unmappedSourceIds,
    graphComplete, totalConcepts: input.concepts.length,
  };
}
