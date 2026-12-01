#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Builds every package under packages/ so that each one finds its
// dependencies already built. The order comes from the package.json files; a
// cycle between packages stops the build.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Package names, dependencies first. `packages`: name → names it depends on. */
export function buildOrder(packages) {
  const order = [];
  const visit = (name, path) => {
    if (order.includes(name)) return;
    if (path.includes(name)) throw new Error(`Packages depend on each other: ${[...path, name].join(" → ")}`);
    for (const dependency of [...packages.get(name)].sort()) if (packages.has(dependency)) visit(dependency, [...path, name]);
    order.push(name);
  };
  for (const name of [...packages.keys()].sort()) visit(name, []);
  return order;
}

/**
 * The packages under packages/. A folder without package.json is skipped: after a switch to a branch without a
 * package, its ignored files (dist, node_modules) keep the folder in place.
 */
export function readPackages(root) {
  const folders = readdirSync(new URL("packages/", root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(new URL(`packages/${entry.name}/package.json`, root)));
  return new Map(folders.map((entry) => {
    const pkg = JSON.parse(readFileSync(new URL(`packages/${entry.name}/package.json`, root), "utf8"));
    return [pkg.name, Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies })];
  }));
}

/**
 * Removes compiled files in dist/ whose source is gone. Without this, a deleted module still works locally and then
 * fails in a fresh clone. Everything else stays in place, because other projects may be reading it. Links are never
 * followed. Returns the removed paths.
 */
export function removeLeftovers(root) {
  const removed = [];
  const visit = (dist, source) => {
    for (const entry of readdirSync(dist, { withFileTypes: true })) {
      if (entry.isDirectory()) visit(new URL(`${entry.name}/`, dist), new URL(`${entry.name}/`, source));
      const name = /^(.+?)(?:\.d\.ts|\.js)(?:\.map)?$/.exec(entry.name)?.[1];
      if (!entry.isFile() || !name || [".ts", ".tsx"].some((end) => existsSync(new URL(name + end, source)))) continue;
      const file = new URL(entry.name, dist);
      rmSync(file);
      removed.push(fileURLToPath(file));
    }
  };
  for (const { name } of readdirSync(new URL("packages/", root), { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    const folder = new URL(`packages/${name}/`, root);
    if (!existsSync(new URL("package.json", folder))) continue;
    // Only where TypeScript writes dist/ from src/.
    if (JSON.parse(readFileSync(new URL("package.json", folder), "utf8")).scripts?.build !== "tsc -p tsconfig.build.json") continue;
    if (lstatSync(new URL("dist", folder), { throwIfNoEntry: false })?.isDirectory()) visit(new URL("dist/", folder), new URL("src/", folder));
  }
  return removed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("../", import.meta.url);
  for (const file of removeLeftovers(root)) console.error(`Removed leftover ${file}`);
  for (const name of buildOrder(readPackages(root)))
    execFileSync("npm", ["run", "build", "-w", name, "--if-present", "--silent"], { cwd: fileURLToPath(root), stdio: "inherit" });
}
