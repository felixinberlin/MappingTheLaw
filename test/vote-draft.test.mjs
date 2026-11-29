// SPDX-License-Identifier: Apache-2.0
// The demo's vote draft must produce files that the vote schema accepts and
// whose relation id and digest equal those of release 0.1.0.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { createValidators } from "../scripts/schema-validator.mjs";

let draftVote, EMPTY_FORM, releaseForm, releaseToPackage, relationDigest;
const read = (name) => JSON.parse(readFileSync(new URL(`../data/releases/0.1.0/${name}`, import.meta.url), "utf8"));
const isVote = createValidators(new URL("../schemas", import.meta.url).pathname)("expert-vote");

beforeAll(async () => {
  execFileSync("npm", ["run", "build", "-w", "@mappingthelaw/core", "--silent"], { cwd: new URL("../", import.meta.url).pathname, stdio: "ignore" });
  ({ draftVote, EMPTY_FORM, releaseForm } = await import("../packages/vote-form/src/draft.ts"));
  ({ releaseToPackage, relationDigest } = await import("../packages/core/src/index.ts"));
});

describe("vote drafts against release 0.1.0", () => {
  it("compute exactly the release's relation id and digest for every relation", () => {
    const pkg = releaseToPackage({ manifest: read("manifest.json"), concepts: read("concepts.json"), norms: read("norms.json"), relations: read("relations.json"), modelAssessments: read("model-assessments.json") });
    const status = new Map(read("expert-status.json").map((s) => [s.relationId, s.relationDigest]));
    for (const rel of pkg.relations) {
      const form = releaseForm(rel);
      expect(form.id).toBe(rel.id);
      expect(relationDigest(form)).toBe(status.get(rel.id));
    }
  });

  it("produce files the expert-vote schema accepts", () => {
    const sample = JSON.parse(readFileSync(new URL("../apps/demo/src/sample/mitwirkung.json", import.meta.url), "utf8"));
    const rel = sample.relations[0];
    const agree = draftVote({ ...EMPTY_FORM, expertId: "exp-0b9d", choice: "zustimmen", statementAccepted: true, confidence: "hoch" }, rel, "vote-test-1");
    expect(agree.ok).toBe(true);
    expect(isVote(agree.vote), JSON.stringify(isVote.errors)).toBe(true);
    const narrow = draftVote({ ...EMPTY_FORM, expertId: "exp-0b9d", choice: "eingrenzen", scopeNote: "Nur nach schriftlichem Hinweis.", fundstelle: "§ 66 Abs. 3 SGB I", quellenstand: "2026-11-23", statementAccepted: true }, rel, "vote-test-2");
    expect(narrow.ok).toBe(true);
    expect(isVote(narrow.vote), JSON.stringify(isVote.errors)).toBe(true);
  });
});
