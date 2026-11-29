// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import type { ReferenceRelease } from "./mitwirkung.ts";

export function readRelease(): ReferenceRelease {
  const folder = new URL("../../../data/releases/0.1.0/", import.meta.url);
  const read = (file: string) => JSON.parse(readFileSync(new URL(file, folder), "utf8"));
  return {
    manifest: read("manifest.json"),
    concepts: read("concepts.json"),
    norms: read("norms.json"),
    relations: read("relations.json"),
    expertStatus: read("expert-status.json"),
  };
}
