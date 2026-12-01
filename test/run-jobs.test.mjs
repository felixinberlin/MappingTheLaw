// SPDX-License-Identifier: Apache-2.0
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { buildPackages } from "../scripts/build-packages.mjs";
import { STEPS } from "../scripts/check.mjs";
import { jobLimit, runCommand, runJobs } from "../scripts/run-jobs.mjs";

const pause = () => new Promise((resolve) => setTimeout(resolve, 5));
const root = new URL("../", import.meta.url);

describe("runJobs", () => {
  it("waits for what a job needs and never runs more jobs than allowed", async () => {
    const finished = [];
    let running = 0, most = 0;
    const job = (name, ...needs) => [name, { needs, run: async () => {
      expect(needs.every((need) => finished.includes(need)), name).toBe(true);
      most = Math.max(most, ++running);
      await pause();
      running -= 1;
      finished.push(name);
    } }];
    // The order in the list does not matter.
    await runJobs(new Map([job("last", "a", "b"), job("a"), job("b", "a"), job("c"), job("d"), job("e")]), 2);
    expect(finished).toHaveLength(6);
    expect(most).toBe(2);
  });

  it("starts nothing new after a failure, lets running jobs finish and reports every failure", async () => {
    const seen = [];
    const jobs = new Map([
      ["bad", { needs: [], run: () => { throw new Error("broken at once"); } }],
      ["slow", { needs: [], run: async () => { await pause(); seen.push("slow"); throw new Error("broken later"); } }],
      ["after", { needs: ["bad"], run: async () => seen.push("after") }],
      ["queued", { needs: [], run: async () => seen.push("queued") }],
    ]);
    await expect(runJobs(jobs, 2)).rejects.toThrow("bad:\nbroken at once\n\nslow:\nbroken later");
    expect(seen).toEqual(["slow"]);
  });

  it("refuses jobs that wait for each other or for an unknown job", async () => {
    const job = (...needs) => ({ needs, run: async () => {} });
    await expect(runJobs(new Map([["a", job("b")], ["b", job("a")]]), 2)).rejects.toThrow("wait for each other: a, b");
    await expect(runJobs(new Map([["a", job("missing")]]), 2)).rejects.toThrow("unknown job missing");
    await expect(runJobs(new Map(), 2)).resolves.toBeUndefined();
  });

  it("limits the number of jobs", () => {
    expect([jobLimit(undefined, 16), jobLimit("", 4), jobLimit(undefined, 1), jobLimit("9", 16)]).toEqual([4, 3, 1, 9]);
    for (const value of ["0", "-1", "two", "1.5"]) expect(() => jobLimit(value, 16)).toThrow("MTL_JOBS");
  });
});

describe("runCommand", () => {
  const node = (code) => runCommand(process.execPath, ["-e", code], fileURLToPath(root));
  it("shows the output of a failed command, also when it wrote nothing", async () => {
    await expect(node("console.log('out'); console.error('err'); process.exit(3)")).rejects.toThrow(/out[\s\S]*err|err[\s\S]*out/);
    await expect(node("process.exit(3)")).rejects.toThrow("exit code 3");
    await expect(node("process.kill(process.pid, 'SIGKILL')")).rejects.toThrow("SIGKILL");
    await expect(runCommand("mtl-no-such-command", [], fileURLToPath(root))).rejects.toThrow();
    await expect(node("")).resolves.toBeUndefined();
  });
});

describe("building packages", () => {
  function project(sources) {
    const folder = mkdtempSync(join(tmpdir(), "mtl-build-"));
    for (const [name, { needs = [], text }] of Object.entries(sources)) {
      const at = join(folder, "packages", name);
      mkdirSync(join(at, "src"), { recursive: true });
      writeFileSync(join(at, "package.json"), JSON.stringify({ name, scripts: { build: "tsc -p tsconfig.build.json" }, dependencies: Object.fromEntries(needs.map((need) => [need, "0.0.0"])) }));
      writeFileSync(join(at, "tsconfig.build.json"), JSON.stringify({ compilerOptions: { target: "ES2022", lib: ["ES2022"], skipLibCheck: true, module: "ESNext", moduleResolution: "Bundler", strict: true, declaration: true, types: [], rootDir: "src", outDir: "dist" }, include: ["src"] }));
      writeFileSync(join(at, "src/index.ts"), text);
    }
    return folder;
  }

  it("builds a package after the one it reads", async () => {
    const baseEntry = "../../base/dist/index.js";
    const folder = project({
      // Sorted first on purpose, so the order can only come from the dependency.
      app: { needs: ["base"], text: `import { one } from ${JSON.stringify(baseEntry)};\nexport const two: 2 = one === 1 ? 2 : 2;\n` },
      base: { text: "export const one = 1 as const;\n" },
    });
    try {
      await buildPackages(pathToFileURL(`${folder}/`));
      expect(readFileSync(join(folder, "packages/app/dist/index.js"), "utf8")).toContain("two");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 30_000);

  it("names the package and shows the TypeScript error", async () => {
    const folder = project({ broken: { text: "export const one: string = 1;\n" } });
    try {
      await expect(buildPackages(pathToFileURL(`${folder}/`))).rejects.toThrow(/^broken:\n[\s\S]*TS2322/);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 30_000);
});

describe("npm run check", () => {
  const { scripts } = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

  it("builds first and leaves nothing out", () => {
    expect(STEPS).toEqual(["build:packages", "typecheck", "test", "validate", "build"]);
    expect(scripts.check).toBe("node scripts/check.mjs");
    for (const step of STEPS) expect(scripts[step], step).toBeTruthy();
  });

  it("still builds first when a step runs on its own", () => {
    expect(scripts.pretypecheck).toContain("build:packages");
    for (const name of ["build", "dev", "dev:explorer"]) expect(scripts[name], name).toMatch(/^npm run build:packages/);
    expect(readFileSync(new URL("vitest.config.ts", root), "utf8")).toContain("build-packages.setup.mjs");
    expect(Object.values(scripts).join()).not.toContain("MTL_PACKAGES_BUILT");
  });

  it("skips a build only when told that it is done", () => {
    const build = fileURLToPath(new URL("scripts/build-packages.mjs", root));
    // An invalid limit stops a real build before it starts, so this test never rebuilds dist.
    const run = (built) => spawnSync(process.execPath, [build], { encoding: "utf8", env: { ...process.env, MTL_JOBS: "none", MTL_PACKAGES_BUILT: built } });
    expect(run("1").status).toBe(0);
    for (const value of ["", "0", "true"]) {
      const { status, stderr } = run(value);
      expect(status, value).toBe(1);
      expect(stderr).toContain("MTL_JOBS");
    }
  });
});
