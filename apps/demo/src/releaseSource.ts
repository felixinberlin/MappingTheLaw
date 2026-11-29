// The whole graph as published in release 0.1.0, loaded only when asked for
// (its own chunk), read with the core's releaseToPackage.
import { releaseToPackage, type ReleaseFiles } from "@mappingthelaw/core";
import type { GraphSource, ReleaseOption } from "@mappingthelaw/graph-loader";

export const RELEASE_VERSION = "0.1.0";

export async function loadRelease(): Promise<GraphSource> {
  const [manifest, concepts, norms, relations, modelAssessments] = await Promise.all([
    import("../../../data/releases/0.1.0/manifest.json"),
    import("../../../data/releases/0.1.0/concepts.json"),
    import("../../../data/releases/0.1.0/norms.json"),
    import("../../../data/releases/0.1.0/relations.json"),
    import("../../../data/releases/0.1.0/model-assessments.json"),
  ]);
  const graph = releaseToPackage({
    manifest: manifest.default,
    concepts: concepts.default,
    norms: norms.default,
    relations: relations.default,
    modelAssessments: modelAssessments.default,
  } as unknown as ReleaseFiles);
  return { graph, base: graph, kind: "release", fileName: `Release ${RELEASE_VERSION}` };
}

export const release: ReleaseOption = { version: RELEASE_VERSION, load: loadRelease };
