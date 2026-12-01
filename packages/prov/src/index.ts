// SPDX-License-Identifier: Apache-2.0
// Pure PROV-O Turtle writer for release expert votes and trust-ledger records.
// No files, no network, no clock, no Node-only APIs; never echoes input values in errors.
import { sha256Hex } from "@mappingthelaw/core";

export interface ProvenanceVoteCitation {
  readonly fundstelle: string;
  readonly quellenstand: string;
  readonly normKey?: string;
}

export interface ProvenanceVote {
  readonly id: string;
  readonly relationId: string;
  readonly relationDigest: string;
  readonly expertId: string;
  readonly choice: string;
  readonly sequence: number;
  readonly citation?: ProvenanceVoteCitation;
}

export type ProvenanceOrigin =
  | { readonly synthetic: true; readonly time: string }
  | { readonly synthetic?: false; readonly commit: string; readonly time: string };

export interface ProvenanceSourcePin {
  readonly sourceId: string;
  readonly contentDigest: string;
}

export interface ProvenanceLedgerRecord {
  readonly format: string;
  readonly id: string;
  readonly kind: string;
  readonly recordedAt: string;
  readonly actor: { readonly role: string; readonly ref: string };
  readonly verdict?: string;
  readonly claimFingerprint?: string;
  readonly conceptId?: string;
  readonly sources?: readonly ProvenanceSourcePin[];
  readonly sourceId?: string;
  readonly recordedDigest?: string;
  readonly observedTextDigest?: string;
  readonly target?: string;
  readonly supersedes?: readonly string[];
  readonly assertion?: string;
  readonly conflict?: string;
}

const prefixes = [
  "@prefix prov: <http://www.w3.org/ns/prov#> .",
  "@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .",
  "@prefix mtl: <https://mappingthelaw.org/ns#> .",
];
const entity = (...segments: string[]) =>
  "<https://mappingthelaw.org/id/" + segments.map(encodeURIComponent).join("/") + ">";
const choiceNames = new Set(["zustimmen", "ablehnen", "alternative", "eingrenzen", "enthalten"]);
const actorRoles = new Set(["maintainer", "reviewer", "automation"]);

function checked(value: unknown, pattern: RegExp, label: string): string {
  if (typeof value !== "string" || !pattern.test(value)) throw new Error("Invalid " + label + ".");
  return value;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const hex64 = /^[0-9a-f]{64}$/;
const token = /^[A-Za-z0-9][A-Za-z0-9_.:-]*$/;
const voteId = /^vote-[A-Za-z0-9][A-Za-z0-9-]*$/;
const expertId = /^exp-[a-z0-9][a-z0-9-]*$/;

function calendarDay(value: unknown, label: string): string {
  const day = checked(value, /^\d{4}-\d{2}-\d{2}$/, label);
  const time = new Date(day + "T00:00:00.000Z");
  if (!Number.isFinite(time.getTime()) || time.toISOString().slice(0, 10) !== day) {
    throw new Error("Invalid " + label + ".");
  }
  return JSON.stringify(day) + "^^xsd:date";
}

/** Serialize a minimal PROV-O projection of checked release votes and trust-ledger records as deterministic Turtle. */
export function renderProvenance(
  votes: readonly ProvenanceVote[],
  ledger: readonly ProvenanceLedgerRecord[],
  origins: ReadonlyMap<string, ProvenanceOrigin>,
): string {
  const triples = new Set<string>();
  const triple = (s: string, p: string, o: string) => triples.add(s + " " + p + " " + o + " .");
  const type = (id: string, className: string) => triple(id, "a", "prov:" + className);
  const derived = (id: string, source: string) => {
    type(source, "Entity");
    triple(id, "prov:wasDerivedFrom", source);
  };
  const sourcePin = (id: unknown, contentDigest: unknown) =>
    entity("source", checked(id, token, "source ID"), checked(contentDigest, hex64, "source digest"));
  const recordNode = (id: unknown) => entity("ledger-record", checked(id, hex64, "linked ledger record ID"));
  const attributed = (id: string, actor: string) => {
    type(id, "Entity");
    type(actor, "Agent");
    triple(id, "prov:wasAttributedTo", actor);
  };

  const ids = new Set<string>();
  const sequences = new Set<number>();
  for (const vote of votes) {
    if (!isObject(vote)) throw new Error("Expected an expert vote object.");
    const id = checked(vote.id, voteId, "vote ID");
    if (ids.has(id)) throw new Error("Duplicate vote ID.");
    ids.add(id);
    const sequence = vote.sequence;
    if (typeof sequence !== "number" || !Number.isSafeInteger(sequence) || sequence < 1 || sequences.has(sequence)) {
      throw new Error("Expected distinct positive release sequences.");
    }
    sequences.add(sequence);
    if (typeof vote.choice !== "string" || !choiceNames.has(vote.choice)) throw new Error("Invalid vote choice.");
    const origin = origins.get(id);
    if (!origin) throw new Error("No recorded Git provenance for a release vote.");
    const time = checked(origin.time, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, "UTC commit time");
    const voteNode = entity("vote", id);
    attributed(voteNode, entity("expert", checked(vote.expertId, expertId, "expert ID")));
    derived(
      voteNode,
      entity(
        "relation",
        checked(vote.relationId, /^rel:sha256:[0-9a-f]{64}$/, "relation ID"),
        checked(vote.relationDigest, /^sha256:[0-9a-f]{64}$/, "relation digest"),
      ),
    );
    triple(voteNode, "mtl:choice", JSON.stringify(vote.choice));
    triple(voteNode, "mtl:sequence", String(sequence));
    if (origin.synthetic === true) {
      triple(voteNode, "mtl:synthetic", '"true"^^xsd:boolean');
      triple(voteNode, "mtl:timeSource", '"synthetic-fixture"');
    } else {
      triple(voteNode, "mtl:gitCommit", JSON.stringify(checked(origin.commit, /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/, "Git commit")));
      triple(voteNode, "mtl:timeSource", '"git-committer"');
    }
    triple(voteNode, "prov:generatedAtTime", JSON.stringify(time) + "^^xsd:dateTime");
    if (vote.citation !== undefined) {
      if (!isObject(vote.citation)) throw new Error("Invalid vote citation.");
      const { fundstelle, quellenstand, normKey } = vote.citation;
      if (typeof fundstelle !== "string" || !fundstelle.trim()) throw new Error("Invalid citation location.");
      const sourceDate = calendarDay(quellenstand, "citation date");
      const source = entity("citation", quellenstand as string, sha256Hex(fundstelle));
      derived(voteNode, source);
      triple(source, "mtl:sourceCheckedOn", sourceDate);
      if (normKey !== undefined) {
        triple(source, "mtl:normKey", JSON.stringify(checked(normKey, /^[a-z0-9_]+$/, "norm key")));
      }
    }
  }

  const records = new Set<string>();
  for (const record of ledger) {
    if (!isObject(record) || record.format !== "trust-record-v1") throw new Error("Invalid ledger record.");
    const id = checked(record.id, hex64, "ledger record ID");
    if (records.has(id)) throw new Error("Duplicate ledger record ID.");
    records.add(id);
    if (!isObject(record.actor) || typeof record.actor.role !== "string" || !actorRoles.has(record.actor.role)) {
      throw new Error("Invalid ledger actor.");
    }
    const actor = entity(
      "ledger-actor",
      record.actor.role,
      checked(record.actor.ref, /^[a-z0-9][a-z0-9-]+$/, "actor ID"),
    );
    const node = recordNode(id);
    attributed(node, actor);
    triple(node, "mtl:recordKind", JSON.stringify(checked(record.kind, /^[a-z][a-z_]*$/, "ledger record kind")));
    triple(node, "mtl:recordedOn", calendarDay(record.recordedAt, "ledger record date"));
    if (record.verdict !== undefined) {
      triple(node, "mtl:verdict", JSON.stringify(checked(record.verdict, /^[a-z][a-z_]*$/, "ledger verdict")));
    }
    if (record.claimFingerprint !== undefined) {
      derived(
        node,
        entity(
          "claim",
          checked(record.conceptId, token, "concept ID"),
          checked(record.claimFingerprint, hex64, "claim fingerprint"),
        ),
      );
    }
    if (record.sources !== undefined && !Array.isArray(record.sources)) {
      throw new Error("Expected a list of source pins.");
    }
    for (const pin of (record.sources as unknown[] | undefined) ?? []) {
      if (!isObject(pin)) throw new Error("Invalid ledger source pin.");
      derived(node, sourcePin(pin.sourceId, pin.contentDigest));
    }
    if (record.kind === "drift_observation") {
      derived(node, sourcePin(record.sourceId, record.recordedDigest));
      derived(node, sourcePin(record.sourceId, record.observedTextDigest));
    }
    if (record.target !== undefined && record.kind === "revocation") {
      triple(node, "mtl:revokes", recordNode(record.target));
    }
    if (record.supersedes !== undefined && !Array.isArray(record.supersedes)) {
      throw new Error("Expected a list of superseded record IDs.");
    }
    for (const value of [record.assertion, record.conflict, ...((record.supersedes as unknown[] | undefined) ?? [])]) {
      if (value !== undefined) derived(node, recordNode(value));
    }
  }
  return [...prefixes, "", ...[...triples].sort(), ""].join("\n");
}
