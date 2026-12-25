// SPDX-License-Identifier: Apache-2.0
import { archivedRelease, release } from "@mappingthelaw/release-data";

export const exampleReleaseVersion = archivedRelease.version;
export const releaseVersion = release.version;
/** Earlier releases whose download pages stay online. */
export const earlierReleaseVersions = ["0.2.0", "0.3.0", "0.4.0", "0.5.0", "0.6.0", "0.7.0"];
export const releaseVersions = [exampleReleaseVersion, ...earlierReleaseVersions, releaseVersion];
export const releasePathFor = (version: string) => `data/releases/${version}`;
export const releasePath = releasePathFor(releaseVersion);
export const exampleReleasePath = releasePathFor(exampleReleaseVersion);

export const releaseDownloads = (releasePath: string) => ({
  landing: `${releasePath}/index.html`,
  graph: `${releasePath}/graph.json`,
  dataset: `${releasePath}/dataset.json`,
  turtle: `${releasePath}/graph.ttl`,
  ntriples: `${releasePath}/graph.nt`,
  viewer: `${releasePath}/graph-package.json`,
});

export const releaseFiles = {
  ...releaseDownloads(releasePath),
  vocabulary: "vocabulary.ttl",
  pancakes: "examples/pfannkuchen.ttl",
  releaseShapes: "shapes/release.shapes.ttl",
  voteShapes: "shapes/votes.shapes.ttl",
  contract: "openapi.json",
} as const;

/** Name for a downloaded file. A bare `download` in Preact saves the file as "true". */
export const downloadName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
