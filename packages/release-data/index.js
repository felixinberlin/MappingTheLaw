// SPDX-License-Identifier: Apache-2.0
// Load a release on demand. The applications' bundler resolves the JSON files.
import { releaseToPackage } from "@mappingthelaw/core";

function releaseOption(version, loadFiles) {
  return {
    version,
    async load() {
      const [manifest, concepts, norms, relations, modelAssessments] =
        (await loadFiles()).map((file) => file.default);
      const graph = releaseToPackage({ manifest, concepts, norms, relations, modelAssessments });
      return { graph, base: graph, kind: "release", fileName: `Release ${version}` };
    },
  };
}

export const release = releaseOption("0.2.0", () => Promise.all([
  import("../../data/releases/0.2.0/manifest.json"),
  import("../../data/releases/0.2.0/concepts.json"),
  import("../../data/releases/0.2.0/norms.json"),
  import("../../data/releases/0.2.0/relations.json"),
  import("../../data/releases/0.2.0/model-assessments.json"),
]));

export const archivedRelease = releaseOption("0.1.0", () => Promise.all([
  import("../../data/releases/0.1.0/manifest.json"),
  import("../../data/releases/0.1.0/concepts.json"),
  import("../../data/releases/0.1.0/norms.json"),
  import("../../data/releases/0.1.0/relations.json"),
  import("../../data/releases/0.1.0/model-assessments.json"),
]));
