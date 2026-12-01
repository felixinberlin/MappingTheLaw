// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  renderProvenance,
  type ProvenanceLedgerRecord,
  type ProvenanceOrigin,
  type ProvenanceVote,
} from "../src/index.js";

const hex = (char: string) => char.repeat(64);
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

describe("@mappingthelaw/prov", () => {
  it("emits prefixes only when votes and ledger are empty, matching Release 0.1.0", () => {
    const releaseVotes = JSON.parse(
      readFileSync(new URL("../../../data/releases/0.1.0/expert-votes.json", import.meta.url), "utf8"),
    ) as ProvenanceVote[];
    expect(releaseVotes).toEqual([]);
    const turtle = renderProvenance(releaseVotes, [], new Map());
    expect(turtle).toBe(
      [
        "@prefix prov: <http://www.w3.org/ns/prov#> .",
        "@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .",
        "@prefix mtl: <https://mappingthelaw.org/ns#> .",
        "",
        "",
      ].join("\n"),
    );
  });

  it("models synthetic disputes across multiple experts and keeps ordering deterministic", () => {
    const relId = `rel:sha256:${hex("1")}`;
    const digest = `sha256:${hex("2")}`;
    const votes: ProvenanceVote[] = [
      {
        id: "vote-dispute-1",
        relationId: relId,
        relationDigest: digest,
        expertId: "exp-sozial",
        choice: "zustimmen",
        sequence: 1,
        citation: { fundstelle: "§ 66 Abs. 1 SGB I", quellenstand: "2026-11-23", normKey: "sgb1_66" },
      },
      {
        id: "vote-dispute-2",
        relationId: relId,
        relationDigest: digest,
        expertId: "exp-anwalt",
        choice: "ablehnen",
        sequence: 2,
        citation: { fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23", normKey: "sgb1_66" },
      },
      {
        id: "vote-dispute-3",
        relationId: relId,
        relationDigest: digest,
        expertId: "exp-wiss",
        choice: "eingrenzen",
        sequence: 3,
        citation: { fundstelle: "§ 67 SGB I", quellenstand: "2026-11-23", normKey: "sgb1_67" },
      },
    ];
    const origins = new Map<string, ProvenanceOrigin>([
      ["vote-dispute-1", { synthetic: true, time: "2026-11-29T10:00:01.000Z" }],
      ["vote-dispute-2", { synthetic: true, time: "2026-11-29T10:00:02.000Z" }],
      ["vote-dispute-3", { synthetic: true, time: "2026-11-29T10:00:03.000Z" }],
    ]);

    const first = renderProvenance(votes, [], origins);
    const reversed = renderProvenance([...votes].reverse(), [], origins);
    expect(reversed).toBe(first);
    expect(first).toContain('mtl:choice "zustimmen"');
    expect(first).toContain('mtl:choice "ablehnen"');
    expect(first).toContain('mtl:choice "eingrenzen"');
    expect(first).toContain("mtl:sequence 3");
    expect(first).toContain('mtl:timeSource "synthetic-fixture"');
  });

  it("records outdated source digests, drift observations, and revocations", () => {
    const oldDigest = `sha256:${hex("a")}`;
    const vote: ProvenanceVote = {
      id: "vote-old-1",
      relationId: `rel:sha256:${hex("9")}`,
      relationDigest: oldDigest,
      expertId: "exp-review",
      choice: "zustimmen",
      sequence: 1,
      citation: { fundstelle: "§ 60 Abs. 1 SGB I", quellenstand: "2026-10-01", normKey: "sgb1_60" },
    };
    const drift: ProvenanceLedgerRecord = {
      format: "trust-record-v1",
      id: hex("d"),
      kind: "drift_observation",
      recordedAt: "2026-11-24",
      actor: { role: "automation", ref: "drift-bot" },
      sourceId: "sgb1_60",
      recordedDigest: hex("e"),
      observedTextDigest: hex("f"),
    };
    const revocation: ProvenanceLedgerRecord = {
      format: "trust-record-v1",
      id: hex("7"),
      kind: "revocation",
      recordedAt: "2026-11-25",
      actor: { role: "maintainer", ref: "curator-1" },
      target: hex("d"),
    };
    const origins = new Map<string, ProvenanceOrigin>([
      ["vote-old-1", { commit: hex("b").slice(0, 40), time: "2026-10-05T08:00:00.000Z" }],
    ]);

    const turtle = renderProvenance([vote], [drift, revocation], origins);
    expect(turtle).toContain(`sha256%3A${hex("a")}`);
    expect(turtle).toContain('mtl:sourceCheckedOn "2026-10-01"^^xsd:date');
    expect(turtle).toContain(`mtl:revokes <https://mappingthelaw.org/id/ledger-record/${hex("d")}>`);
    expect(turtle).toContain(`<https://mappingthelaw.org/id/source/sgb1_60/${hex("f")}>`);
  });

  it("handles umlauts, quotes, and line breaks in citations via UTF-8 SHA-256 without echoing input", () => {
    const citationText = "§ 66 Abs. 3 SGB I — „Mitwirkungspflichten“\nAbsatzende";
    const vote: ProvenanceVote = {
      id: "vote-umlaut",
      relationId: `rel:sha256:${hex("a")}`,
      relationDigest: `sha256:${hex("b")}`,
      expertId: "exp-a1",
      choice: "eingrenzen",
      sequence: 1,
      citation: { fundstelle: citationText, quellenstand: "2026-11-23", normKey: "sgb1_66" },
    };
    const origins = new Map<string, ProvenanceOrigin>([
      ["vote-umlaut", { synthetic: true, time: "2026-11-29T10:00:01.000Z" }],
    ]);

    const turtle = renderProvenance([vote], [], origins);
    expect(turtle).toContain(`/citation/2026-11-23/${sha256(citationText)}>`);
    expect(turtle).not.toContain("Mitwirkungspflichten");
    expect(turtle).not.toContain("Absatzende");
  });

  it("rejects hostile or malformed inputs without echoing raw values", () => {
    const validVote: ProvenanceVote = {
      id: "vote-ok",
      relationId: `rel:sha256:${hex("a")}`,
      relationDigest: `sha256:${hex("b")}`,
      expertId: "exp-ok",
      choice: "zustimmen",
      sequence: 1,
    };
    const origins = new Map<string, ProvenanceOrigin>([
      ["vote-ok", { synthetic: true, time: "2026-11-29T10:00:01.000Z" }],
    ]);

    expect(() => renderProvenance([null as unknown as ProvenanceVote], [], origins)).toThrow("Expected an expert vote object.");
    expect(() => renderProvenance([validVote, { ...validVote, sequence: 2 }], [], origins)).toThrow("Duplicate vote ID.");
    expect(() =>
      renderProvenance([{ ...validVote, id: "bad\n\"<secret>" }], [], origins),
    ).toThrow(/^Invalid vote ID\.$/);
    expect(() =>
      renderProvenance([{ ...validVote, citation: { fundstelle: "x", quellenstand: "2026-02-30" } }], [], origins),
    ).toThrow("Invalid citation date.");
    expect(() => renderProvenance([validVote], [], new Map())).toThrow("No recorded Git provenance for a release vote.");
  });
});
