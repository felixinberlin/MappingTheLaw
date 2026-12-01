// SPDX-License-Identifier: Apache-2.0
// Packages also run in browsers, so their source must not need Node.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const packages = new URL("../packages/", import.meta.url);
const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
// Only imports: Cytoscape also writes selectors such as 'node:childless'.
const NODE_ONLY = /\bBuffer\b|\b(?:from|import)\s*\(?\s*["']node:|\bprocess\.|\brequire\(|\b__dirname\b|\b__filename\b/;

describe("packages", () => {
  it("need no Node-only code", () => {
    const files = readdirSync(packages).flatMap((name) => {
      const source = new URL(`${name}/src/`, packages);
      try {
        return readdirSync(source, { recursive: true }).filter((file) => /\.tsx?$/.test(file)).map((file) => new URL(file, source));
      } catch (error) {
        if (error.code === "ENOENT" || error.code === "ENOTDIR") return []; // styles or data only
        throw error;
      }
    });
    expect(files.length).toBeGreaterThan(60);
    expect(files.filter((file) => NODE_ONLY.test(withoutComments(readFileSync(file, "utf8")))).map(String)).toEqual([]);
  });

  it("would notice it", () => {
    for (const code of ['import "node:fs"', "import x from 'node:fs'", 'await import("node:fs")', "Buffer.from(x)", "process.env.X"]) expect(code).toMatch(NODE_ONLY);
    expect("cy.on('tap', 'node:childless', select)").not.toMatch(NODE_ONLY);
    expect(withoutComments("// Buffer\n/* process.env */ this process.")).not.toMatch(/Buffer|env/);
  });
});
