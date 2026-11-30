// SPDX-License-Identifier: Apache-2.0
import type { Plugin } from "vite";
import { standardsExports } from "./exports.ts";

export function syntheticStandards(): Plugin {
  const name = "virtual:synthetic-standards";
  return {
    name: "mappingthelaw-synthetic-standards",
    resolveId(id) {
      if (id === name) return "\0" + name;
    },
    load(id) {
      if (id === "\0" + name) return `export default ${JSON.stringify(standardsExports())};`;
    },
  };
}
