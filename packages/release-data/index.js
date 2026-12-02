// SPDX-License-Identifier: Apache-2.0
// The published graph, loaded only when asked for
// and read with the core's releaseToPackage. Plain JavaScript without a build:
// the applications' bundler resolves the JSON files.
import { releaseToPackage } from "@mappingthelaw/core";

const version = "0.2.0";

export const release = {
  version,
  load: async () => {
    const [manifest, concepts, norms, relations, modelAssessments] = (await Promise.all([
      import("../../data/releases/0.2.0/manifest.json"),
      import("../../data/releases/0.2.0/concepts.json"),
      import("../../data/releases/0.2.0/norms.json"),
      import("../../data/releases/0.2.0/relations.json"),
      import("../../data/releases/0.2.0/model-assessments.json"),
    ])).map((file) => file.default);
    const graph = releaseToPackage({ manifest, concepts, norms, relations, modelAssessments });
    return { graph, base: graph, kind: "release", fileName: `Release ${version}` };
  },
};
