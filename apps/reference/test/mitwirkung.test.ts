// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { relationDigest, type ExpertAssessment } from "@mappingthelaw/core";
import { assessConnection, mitwirkungQuestion } from "../src/mitwirkung.ts";
import { readRelease } from "../src/release.ts";

const release = readRelease();
const [connection] = mitwirkungQuestion(release);
const relation = release.relations.find(({ id }) => id === connection!.id)!;
const assessment = release.expertStatus.find(({ relationId }) => relationId === relation.id)!;

describe("Fachprüfung der Mitwirkungsfrage", () => {
  it.each([["0.1.0", "2026-11-22"], ["0.2.0", "2026-12-02"], ["0.3.0", "2026-12-02"], ["0.4.0", "2026-12-02"], ["0.5.0", "2026-12-02"], ["0.6.0", "2026-12-02"], ["0.7.0", "2026-12-02"], ["0.8.0", "2026-12-02"]] as const)(
    "reads both open connections and reports the newer source date from release %s", (version, newerSourceDate) => {
    const entries = mitwirkungQuestion(readRelease(version));
    expect(entries).toHaveLength(2);
    for (const entry of entries) {
      expect(entry).toMatchObject({ canAnswer: false, expertDecision: { abstain: true, reason: "offen" } });
    }
    expect(entries[0]?.citations).toContainEqual(expect.objectContaining({
      quellenstand: "2026-10-11", newerSourceDate,
    }));
  });

  it.each(["offen", "strittig", "fachlich_abgelehnt", "korrektur_vorgeschlagen"] as const)(
    "abstains for %s",
    (status) => {
      const result = assessConnection(relation, { ...assessment, status }, new Map());
      expect(result).toMatchObject({ canAnswer: false, expertDecision: { abstain: true, reason: status } });
    },
  );

  it("abstains when the assessment is missing or for another relation", () => {
    for (const input of [undefined, { ...assessment, relationId: "andere-verbindung" }]) {
      expect(assessConnection(relation, input, new Map())).toMatchObject({
        canAnswer: false, expertDecision: { abstain: true, reason: "fachstatus_fehlt" },
      });
    }
  });

  it("abstains for an old digest after a relation or its cited source date changes", () => {
    const confirmed: ExpertAssessment = { ...assessment, status: "fachlich_bestaetigt" };
    const newerCitation = relation.evidence.map((cite) => ({ ...cite, quellenstand: "2026-11-29" }));
    for (const changed of [{ ...relation, p: "related_to" }, { ...relation, evidence: newerCitation }]) {
      expect(assessConnection(changed, confirmed, new Map())).toMatchObject({
        canAnswer: false, expertDecision: { abstain: true, reason: "fassung_geaendert" },
      });
    }
  });

  it("withholds a confirmed statement if the release has a newer source date", () => {
    const fixture = {
      id: "test-jobcenter",
      s: "concept:test-nachweisabgabe",
      p: "requires",
      o: "concept:test-deckblatt",
      applicability: { mode: "atemporal" } as const,
      evidenceStatus: "geprueft" as const,
      evidence: [{ fundstelle: "Fiktiver Übungsablauf, Schritt 1", url: "https://example.invalid/", quellenstand: "2026-11-20" }],
    };
    const confirmed: ExpertAssessment = {
      relationId: fixture.id, relationDigest: relationDigest(fixture), status: "fachlich_bestaetigt",
    };
    const currentDates = new Map([["https://example.invalid/", "2026-11-20"], ["https://other.invalid/", "2026-11-29"]]);
    expect(assessConnection(fixture, confirmed, currentDates).canAnswer).toBe(true);

    const newerDates = new Map([["https://example.invalid/", "2026-11-29"]]);
    expect(assessConnection(fixture, confirmed, newerDates)).toMatchObject({
      canAnswer: false, expertDecision: { abstain: false }, citations: [{ newerSourceDate: "2026-11-29" }],
    });
  });
});
