// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { releaseToPackage } from "@mappingthelaw/core";
import type { ExportRelease } from "@mappingthelaw/open-data";

export function readExportRelease(directory: string): ExportRelease {
  const read = (name: string) => {
    const path = join(directory, name);
    if (!lstatSync(path).isFile()) throw new Error(`Expected a regular file for ${name}.`);
    return readFileSync(path);
  };
  const manifest = JSON.parse(read("manifest.json").toString("utf8"));
  if (manifest?.rights === "not-cleared") throw new Error("The rights to this local build are not cleared, so it cannot be exported.");
  if (manifest?.format !== "mapping-the-law-release-v1" || !manifest.files || manifest.license !== "CC-BY-4.0") {
    throw new Error("Expected a CC BY 4.0 Mapping the Law release.");
  }
  const list = (name: string) => {
    const bytes = read(name);
    const digest = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
    if (manifest.files[name] !== digest) throw new Error(`Digest mismatch for ${name}.`);
    const values = JSON.parse(bytes.toString("utf8"));
    if (!Array.isArray(values)) throw new Error(`Expected a list in ${name}.`);
    return values;
  };
  const release = {
    manifest,
    concepts: list("concepts.json"),
    norms: list("norms.json"),
    relations: list("relations.json"),
    modelAssessments: list("model-assessments.json"),
    expertStatus: list("expert-status.json"),
  };
  releaseToPackage(release);
  return release;
}
