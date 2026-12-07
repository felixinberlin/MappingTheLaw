// SPDX-License-Identifier: Apache-2.0
// Which graph the demo shows: the small example, a graph file loaded from the
// viewer's own computer, or an edition (snapshot) applied to it. Reading and
// checking are the core's job (readGraphFile), the same code private
// applications use. Pure: no DOM, no network; the file never leaves the
// browser.

import { t } from "./text.js";
import { readGraphFile, type GraphPackage } from "@mappingthelaw/core";
import { formatDate } from "@mappingthelaw/package-text";

export interface GraphSource {
  /** The graph on screen. */
  graph: GraphPackage;
  /** The last full graph; editions always apply to it, never to another edition. */
  base: GraphPackage;
  kind: "example" | "file" | "edition" | "release";
  /** File name of a loaded graph or edition. */
  fileName?: string;
  /** For an edition: statements it holds that the base graph lacks. */
  notInGraph?: number;
}

export function exampleSource(example: GraphPackage): GraphSource {
  return { graph: example, base: example, kind: "example" };
}

export type LoadResult = { ok: true; source: GraphSource } | { ok: false; problems: string[] };

const MAX_PROBLEMS = 8;

/** Turns the text of a chosen file into the next source, or into readable problems. */
export function loadGraphText(text: string, fileName: string, current: GraphSource): LoadResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, problems: [t("invalidJson")] };
  }
  try {
    const result = readGraphFile(value, current.base);
    if (result.kind === "edition") {
      return {
        ok: true,
        source: { graph: result.package, base: current.base, kind: "edition", fileName, notInGraph: result.notInPackage },
      };
    }
    return { ok: true, source: { graph: result.package, base: result.package, kind: "file", fileName } };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const lines = message.split("\n").map((line) => line.replace(/^- /, "").trim()).filter(Boolean);
    const [first, ...rest] = lines;
    const problems = first === "Invalid sample:" ? rest : lines;
    return {
      ok: false,
      problems: problems.length > MAX_PROBLEMS
        ? [...problems.slice(0, MAX_PROBLEMS), t("moreProblems", { n: problems.length - MAX_PROBLEMS })]
        : problems,
    };
  }
}

/** One line that says what is on screen. */
export function describeSource(source: GraphSource): string {
  const { graph } = source;
  const size = t("size", {
    relations: graph.relations.length, normLinks: graph.normLinks.length, concepts: graph.concepts.length, date: formatDate(graph.knownAt),
  });
  if (source.kind === "example") return t("example", { name: graph.package, scope: graph.scope, size });
  if (source.kind === "release") return t("release", { name: graph.package, size });
  if (source.kind === "edition") {
    const missing = source.notInGraph ? t("editionMissing", { n: source.notInGraph }) : "";
    return t("edition", { file: source.fileName ?? "", name: source.base.package, size, missing });
  }
  return t("file", { name: graph.package, file: source.fileName ?? "", size });
}
