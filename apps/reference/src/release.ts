// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import type { ReferenceRelease } from "./mitwirkung.ts";

export function readRelease(version: "0.1.0" | "0.2.0" | "0.3.0" | "0.4.0" | "0.5.0" | "0.6.0" | "0.7.0" | "0.8.0" = "0.8.0"): ReferenceRelease {
  const folder = new URL(`../../../data/releases/${version}/`, import.meta.url);
  const read = (file: string) => JSON.parse(readFileSync(new URL(file, folder), "utf8"));
  return {
    manifest: read("manifest.json"),
    concepts: read("concepts.json"),
    norms: read("norms.json"),
    relations: read("relations.json"),
    expertStatus: read("expert-status.json"),
  };
}
