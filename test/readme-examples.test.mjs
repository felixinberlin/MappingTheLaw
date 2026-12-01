// SPDX-License-Identifier: Apache-2.0
// People and agents copy these examples, so they must run as written.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const packages = readdirSync(`${root}packages`).filter((name) => existsSync(`${root}packages/${name}/package.json`));
const readme = (name) => readFileSync(`${root}packages/${name}/README.md`, "utf8");
const examples = packages
  .filter((name) => existsSync(`${root}packages/${name}/README.md`))
  .flatMap((name) => [...readme(name).matchAll(/```ts\n([\s\S]*?)```/g)].map(([, code], index) => ({ name, index, code })))
  .filter(({ code }) => /^import /m.test(code));

/** Runs the code in the repository, where the packages can be found. */
const run = (code) => spawnSync(process.execPath, ["--input-type=module-typescript", "--eval", code], { cwd: root, encoding: "utf8" });

describe("package READMEs", () => {
  it("have examples to run", () => {
    expect(examples.map(({ name }) => name)).toEqual(expect.arrayContaining(["package-view", "rdf", "skos"]));
  });

  it.each(examples)("example $index of $name runs as written", ({ code }) => {
    const { status, stdout, stderr } = run(code);
    expect(status, stderr).toBe(0);
    expect(stdout.trim()).not.toBe("");
  });

  it("shows the whole release in the package-view example", () => {
    const { stdout } = run(examples.find(({ name }) => name === "package-view").code);
    expect(stdout).toContain("668 statements");
    expect(stdout).toMatch(/\d+ apply, 32 unknown/);
  });
});

describe("the package overview", () => {
  const overview = readFileSync(`${root}packages/README.md`, "utf8");
  const rows = new Map([...overview.split("## All packages")[1].split("\n## ")[0].matchAll(/^\| \[?`([a-z-]+)`(?:\]\([^)]+\))? \| (.+) \| (.+) \|$/gm)]
    .map(([, name, job, needs]) => [name, { job, needs: [...needs.matchAll(/`([a-z-]+)`/g)].map((match) => match[1]).sort() }]));

  it("lists every package with what it needs", () => {
    expect([...rows.keys()].sort()).toEqual([...packages].sort());
    for (const name of packages) {
      const { dependencies = {}, peerDependencies = {} } = JSON.parse(readFileSync(`${root}packages/${name}/package.json`, "utf8"));
      const all = Object.keys({ ...dependencies, ...peerDependencies });
      const own = all.filter((key) => key.startsWith("@mappingthelaw/")).map((key) => key.slice("@mappingthelaw/".length));
      expect(rows.get(name).needs, name).toEqual(own.sort());
      expect(rows.get(name).job.startsWith("*Preact:*"), name).toBe(all.includes("preact"));
    }
  });

  it("links every README that exists, and only those", () => {
    const linked = [...overview.matchAll(/\]\(([a-z-]+)\/README\.md\)/g)].map((match) => match[1]);
    expect([...new Set(linked)].sort()).toEqual(packages.filter((name) => existsSync(`${root}packages/${name}/README.md`)).sort());
  });
});
