#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Builds every package under packages/ so that each one finds its
// dependencies already built. The order comes from the package.json files; a
// cycle between packages stops the build.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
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

export function readPackages(root) {
  return new Map(readdirSync(new URL("packages/", root), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => {
    const pkg = JSON.parse(readFileSync(new URL(`packages/${entry.name}/package.json`, root), "utf8"));
    return [pkg.name, Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies })];
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("../", import.meta.url);
  for (const name of buildOrder(readPackages(root)))
    execFileSync("npm", ["run", "build", "-w", name, "--if-present", "--silent"], { cwd: fileURLToPath(root), stdio: "inherit" });
}
