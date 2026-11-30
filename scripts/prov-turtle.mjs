// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";

const prefixes = [
  "@prefix prov: <http://www.w3.org/ns/prov#> .",
  "@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .",
  "@prefix mtl: <https://mappingthelaw.org/vocab/> .",
];
const entity = (...segments) => "<https://mappingthelaw.org/id/" + segments.map(encodeURIComponent).join("/") + ">";
const choiceNames = new Set(["zustimmen", "ablehnen", "alternative", "eingrenzen", "enthalten"]);
const actorRoles = new Set(["maintainer", "reviewer", "automation"]);

function checked(value, pattern, label) {
  if (typeof value !== "string" || !pattern.test(value)) throw new Error("Invalid " + label + ".");
  return value;
}

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const hex64 = /^[0-9a-f]{64}$/;
const token = /^[A-Za-z0-9][A-Za-z0-9_.:-]*$/;
const voteId = /^vote-[A-Za-z0-9][A-Za-z0-9-]*$/;
const expertId = /^exp-[a-z0-9][a-z0-9-]*$/;

function calendarDay(value, label) {
  const day = checked(value, /^\d{4}-\d{2}-\d{2}$/, label);
  const time = new Date(day + "T00:00:00.000Z");
  if (!Number.isFinite(time.getTime()) || time.toISOString().slice(0, 10) !== day) {
    throw new Error("Invalid " + label + ".");
  }
  return JSON.stringify(day) + "^^xsd:date";
}

/** Serialize a minimal PROV-O projection of checked release files. */
export function renderProvenance(votes, ledger, origins) {
  const triples = new Set();
  const triple = (s, p, o) => triples.add(s + " " + p + " " + o + " .");
  const type = (id, className) => triple(id, "a", "prov:" + className);
  const derived = (id, source) => {
    type(source, "Entity");
    triple(id, "prov:wasDerivedFrom", source);
  };
  const sourcePin = (id, contentDigest) => entity(
    "source", checked(id, token, "source ID"), checked(contentDigest, hex64, "source digest"),
  );
  const recordNode = (id) => entity("ledger-record", checked(id, hex64, "linked ledger record ID"));
  const attributed = (id, actor) => {
    type(id, "Entity");
    type(actor, "Agent");
    triple(id, "prov:wasAttributedTo", actor);
  };

  const ids = new Set();
  const sequences = new Set();
  for (const vote of votes) {
    if (!object(vote)) throw new Error("Expected an expert vote object.");
    const id = checked(vote.id, voteId, "vote ID");
    if (ids.has(id)) throw new Error("Duplicate vote ID.");
    ids.add(id);
    const sequence = vote.sequence;
    if (!Number.isSafeInteger(sequence) || sequence < 1 || sequences.has(sequence)) {
      throw new Error("Expected distinct positive release sequences.");
    }
    sequences.add(sequence);
    if (!choiceNames.has(vote.choice)) throw new Error("Invalid vote choice.");
    const origin = origins.get(id);
    if (!origin) throw new Error("No recorded Git provenance for a release vote.");
    const time = checked(origin.time, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, "UTC commit time");
    const voteNode = entity("vote", id);
    attributed(voteNode, entity("expert", checked(vote.expertId, expertId, "expert ID")));
    derived(voteNode, entity(
      "relation",
      checked(vote.relationId, /^rel:sha256:[0-9a-f]{64}$/, "relation ID"),
      checked(vote.relationDigest, /^sha256:[0-9a-f]{64}$/, "relation digest"),
    ));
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
      if (!object(vote.citation)) throw new Error("Invalid vote citation.");
      const { fundstelle, quellenstand, normKey } = vote.citation;
      if (typeof fundstelle !== "string" || !fundstelle.trim()) throw new Error("Invalid citation location.");
      const sourceDate = calendarDay(quellenstand, "citation date");
      const source = entity("citation", quellenstand, hash(fundstelle));
      derived(voteNode, source);
      triple(source, "mtl:sourceCheckedOn", sourceDate);
      if (normKey !== undefined) {
        triple(source, "mtl:normKey", JSON.stringify(checked(normKey, /^[a-z0-9_]+$/, "norm key")));
      }
    }
  }

  const records = new Set();
  for (const record of ledger) {
    if (!object(record) || record.format !== "trust-record-v1") throw new Error("Invalid ledger record.");
    const id = checked(record.id, hex64, "ledger record ID");
    if (records.has(id)) throw new Error("Duplicate ledger record ID.");
    records.add(id);
    if (!object(record.actor) || !actorRoles.has(record.actor.role)) throw new Error("Invalid ledger actor.");
    const actor = entity("ledger-actor", record.actor.role, checked(record.actor.ref, /^[a-z0-9][a-z0-9-]+$/, "actor ID"));
    const node = recordNode(id);
    attributed(node, actor);
    triple(node, "mtl:recordKind", JSON.stringify(checked(record.kind, /^[a-z][a-z_]*$/, "ledger record kind")));
    triple(node, "mtl:recordedOn", calendarDay(record.recordedAt, "ledger record date"));
    if (record.verdict !== undefined) {
      triple(node, "mtl:verdict", JSON.stringify(checked(record.verdict, /^[a-z][a-z_]*$/, "ledger verdict")));
    }
    if (record.claimFingerprint !== undefined) {
      derived(node, entity("claim", checked(record.conceptId, token, "concept ID"), checked(record.claimFingerprint, hex64, "claim fingerprint")));
    }
    if (record.sources !== undefined && !Array.isArray(record.sources)) throw new Error("Expected a list of source pins.");
    for (const pin of record.sources ?? []) {
      if (!object(pin)) throw new Error("Invalid ledger source pin.");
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
    for (const value of [record.assertion, record.conflict, ...(record.supersedes ?? [])]) {
      if (value !== undefined) derived(node, recordNode(value));
    }
  }
  return [...prefixes, "", ...[...triples].sort(), ""].join("\n");
}
