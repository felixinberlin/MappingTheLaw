// SPDX-License-Identifier: Apache-2.0
export const releaseVersion = "0.1.0";
export const releasePath = `data/releases/${releaseVersion}`;
export const releaseFiles = {
  landing: `${releasePath}/index.html`,
  graph: `${releasePath}/graph.json`,
  dataset: `${releasePath}/dataset.json`,
  contract: "openapi.json",
} as const;
