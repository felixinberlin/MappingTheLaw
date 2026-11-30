// SPDX-License-Identifier: Apache-2.0
import type { ExpertVote } from "@mappingthelaw/core";

export function renderProvenance(
  votes: readonly (ExpertVote & { sequence: number })[],
  ledger: readonly unknown[],
  origins: ReadonlyMap<string, { time: string; commit: string } | { time: string; synthetic: true }>,
): string;
