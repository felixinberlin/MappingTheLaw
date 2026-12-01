// SPDX-License-Identifier: Apache-2.0
// Runs jobs side by side. Used to build packages and check types.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

/**
 * Jobs at the same time. On 16 cores, more than 4 were no faster (measured on 01.12.2026), but they need more memory
 * and slow down other work. MTL_JOBS sets another number.
 */
export function jobLimit(value = process.env.MTL_JOBS, cores = availableParallelism()) {
  if (value === undefined || value === "") return Math.max(1, Math.min(4, cores - 1));
  if (!/^[1-9]\d?$/.test(value)) throw new Error("MTL_JOBS must be a whole number from 1 to 99.");
  return Number(value);
}

/**
 * Starts each job when all jobs it needs are done. After a failure, no new job starts, but the running ones finish.
 * Then all failures are thrown together. `jobs`: name → { needs: names, run: () => Promise }.
 */
export async function runJobs(jobs, limit = jobLimit()) {
  for (const [name, { needs }] of jobs) {
    for (const need of needs) if (!jobs.has(need)) throw new Error(`${name} needs the unknown job ${need}`);
  }
  const waiting = new Map(jobs), done = new Set(), running = new Set(), failures = [];
  while (waiting.size > 0 || running.size > 0) {
    if (failures.length === 0) {
      for (const [name, { needs, run }] of waiting) {
        if (running.size >= limit) break;
        if (!needs.every((need) => done.has(need))) continue;
        waiting.delete(name);
        const job = (async () => run())()
          .then(() => done.add(name), (error) => failures.push(`${name}:\n${error.message}`))
          .finally(() => running.delete(job));
        running.add(job);
      }
    }
    if (running.size === 0) break;
    await Promise.race(running);
  }
  if (failures.length > 0) throw new Error(failures.join("\n\n"));
  if (waiting.size > 0) throw new Error(`These jobs wait for each other: ${[...waiting.keys()].join(", ")}`);
}

/** Runs a command. Its output only appears if it fails, so the output of several jobs never mixes. */
export function runCommand(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    const output = [];
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => output.push(data));
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(Buffer.concat(output).toString("utf8").trim() || `stopped with ${signal ?? `exit code ${code}`}`));
    });
  });
}

const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");

/** Runs a workspace script. The usual `tsc -p <file>` runs directly, because starting npm for each package is slow. */
export function runScript(scripts, name, folder) {
  const cwd = fileURLToPath(folder);
  const hooks = scripts[`pre${name}`] || scripts[`post${name}`];
  const project = /^tsc -p (tsconfig[\w.]*\.json)$/.exec(scripts[name])?.[1];
  return project && !hooks ? runCommand(process.execPath, [tsc, "-p", project], cwd) : runCommand("npm", ["run", name, "--silent"], cwd);
}

/** Prints an error and stops with exit code 1. */
export function fail(error) {
  console.error(error.message);
  process.exitCode = 1;
}
