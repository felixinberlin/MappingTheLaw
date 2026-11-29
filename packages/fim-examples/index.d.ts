// SPDX-License-Identifier: Apache-2.0
export interface FimExampleLink {
  key: string;
  name: string;
  url: string;
  releaseStatus: number | null;
  norms: { normKey: string; inRange: boolean }[];
}

export declare const fimExamples: { release: string; retrievedAt: string; links: FimExampleLink[] };
export declare function fimExamplesForNorm(normKey: string): FimExampleLink[];
