// SPDX-License-Identifier: Apache-2.0
// Provides "virtual:relation-stats": the numbers are counted while building, so the page
// needs no release files and the numbers always belong to the published release.
import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { exampleReleaseVersion, releasePathFor, releaseVersion } from "../standards/releaseLinks.js";
import { EXAMPLES, STORY } from "./examples.js";
import { relationStats, type ReleaseData, type RelationStats } from "./stats.js";

export function readRelease(version: string): ReleaseData {
  const read = (name: string) => JSON.parse(readFileSync(new URL(`../../../../${releasePathFor(version)}/${name}.json`, import.meta.url), "utf8"));
  return {
    manifest: read("manifest"),
    concepts: read("concepts"),
    norms: read("norms"),
    relations: read("relations"),
    modelAssessments: read("model-assessments"),
    expertStatus: read("expert-status"),
  };
}

export const currentStats = (): RelationStats =>
  relationStats(readRelease(releaseVersion), readRelease(exampleReleaseVersion), [...STORY, ...EXAMPLES]);

export function relationStatsPlugin(): Plugin {
  const name = "virtual:relation-stats";
  return {
    name: "mappingthelaw-relation-stats",
    resolveId(id) {
      if (id === name) return "\0" + name;
    },
    load(id) {
      if (id === "\0" + name) return `export default ${JSON.stringify(currentStats())};`;
    },
  };
}
