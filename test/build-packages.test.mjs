// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { buildOrder, readPackages } from "../scripts/build-packages.mjs";

describe("package build order", () => {
  it("builds dependencies first and ignores packages from npm", () => {
    expect(buildOrder(new Map([["a", ["c", "preact"]], ["b", []], ["c", ["b"]]]))).toEqual(["b", "c", "a"]);
  });
  it("refuses a cycle", () => {
    expect(() => buildOrder(new Map([["a", ["b"]], ["b", ["a"]]]))).toThrow("a → b → a");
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
