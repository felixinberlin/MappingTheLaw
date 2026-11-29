// SPDX-License-Identifier: Apache-2.0
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { buildOrder, readPackages } from "../scripts/build-packages.mjs";

describe("package build order", () => {
  it("builds dependencies first and ignores packages from npm", () => {
    expect(buildOrder(new Map([["a", ["c", "preact"]], ["b", []], ["c", ["b"]]]))).toEqual(["b", "c", "a"]);
  });
  it("refuses a cycle", () => {
    expect(() => buildOrder(new Map([["a", ["b"]], ["b", ["a"]]]))).toThrow("a → b → a");
  });
  it("skips the folder a package leaves behind after switching branches", () => {
    const root = mkdtempSync(join(tmpdir(), "mtl-packages-"));
    try {
      mkdirSync(join(root, "packages/left-behind/dist"), { recursive: true });
      mkdirSync(join(root, "packages/real"));
      writeFileSync(join(root, "packages/real/package.json"), JSON.stringify({ name: "real" }));
      expect([...readPackages(pathToFileURL(`${root}/`)).keys()]).toEqual(["real"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it("builds every real package after the packages it depends on", () => {
    const packages = readPackages(new URL("../", import.meta.url));
    const order = buildOrder(packages);
    expect([...order].sort()).toEqual([...packages.keys()].sort());
    for (const [name, dependencies] of packages)
      for (const dependency of dependencies.filter((d) => packages.has(d)))
        expect(order.indexOf(dependency), `${dependency} before ${name}`).toBeLessThan(order.indexOf(name));
  });
});
