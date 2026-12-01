// SPDX-License-Identifier: Apache-2.0
export const releaseVersion = "0.1.0";
export const releasePath = `data/releases/${releaseVersion}`;
export const releaseFiles = {
  landing: `${releasePath}/index.html`,
  graph: `${releasePath}/graph.json`,
  dataset: `${releasePath}/dataset.json`,
  turtle: `${releasePath}/graph.ttl`,
  ntriples: `${releasePath}/graph.nt`,
  vocabulary: "vocabulary.ttl",
  pancakes: "examples/pfannkuchen.ttl",
  releaseShapes: "shapes/release.shapes.ttl",
  voteShapes: "shapes/votes.shapes.ttl",
  contract: "openapi.json",
} as const;

/** Name for a downloaded file. A bare `download` in Preact saves the file as "true". */
export const downloadName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
