// SPDX-License-Identifier: Apache-2.0
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { buildOrder, readPackages, removeLeftovers } from "../scripts/build-packages.mjs";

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

describe("leftover build files", () => {
  it("removes only compiled files whose source is gone", () => {
    const root = mkdtempSync(join(tmpdir(), "mtl-leftovers-"));
    const write = (path, text = "") => {
      mkdirSync(join(root, path, ".."), { recursive: true });
      writeFileSync(join(root, path), text);
    };
    try {
      const pkg = (build) => JSON.stringify({ name: "x", scripts: { build } });
      write("packages/a/package.json", pkg("tsc -p tsconfig.build.json"));
      for (const source of ["index.ts", "View.tsx", "deep/kept.ts"]) write(`packages/a/src/${source}`);
      const kept = ["index.js", "index.d.ts", "index.d.ts.map", "index.js.map", "View.js", "deep/kept.js", "data.json", "style.css"];
      const gone = ["old.js", "old.d.ts", "old.d.ts.map", "old.js.map", "deep/old.js", "removed/old.js"];
      for (const file of [...kept, ...gone]) write(`packages/a/dist/${file}`);
      // Another build, a folder without a package, and linked folders stay untouched.
      write("packages/b/package.json", pkg("vite build"));
      write("packages/c/dist/old.js");
      write("packages/b/dist/old.js");
      write("outside/old.js");
      symlinkSync(join(root, "outside"), join(root, "packages/a/dist/linked"));
      write("packages/d/package.json", pkg("tsc -p tsconfig.build.json"));
      symlinkSync(join(root, "outside"), join(root, "packages/d/dist"));

      const url = pathToFileURL(`${root}/`);
      expect(removeLeftovers(url).sort()).toEqual(gone.map((file) => join(root, "packages/a/dist", file)).sort());
      for (const file of kept) expect(existsSync(join(root, "packages/a/dist", file)), file).toBe(true);
      for (const file of ["packages/b/dist/old.js", "packages/c/dist/old.js", "outside/old.js"]) expect(existsSync(join(root, file)), file).toBe(true);
      expect(removeLeftovers(url)).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
