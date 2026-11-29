// SPDX-License-Identifier: Apache-2.0
// Demo, explorer and reference are one site. Builds it and checks the
// files: working addresses below any path, map code only where it is needed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const demo = new URL("../apps/demo", import.meta.url).pathname;
let out;
beforeAll(() => {
  out = mkdtempSync(join(tmpdir(), "mtl-site-"));
  execFileSync("npx", ["vite", "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"], { cwd: demo, stdio: "pipe" });
}, 60_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

const page = (name) => readFileSync(join(out, name), "utf8");
/** A page's own files and everything they import before the page shows. */
function startFiles(name) {
  const files = new Set();
  const add = (file) => {
    if (files.has(file)) return;
    files.add(file);
    if (!file.endsWith(".js")) return;
    for (const m of readFileSync(file, "utf8").matchAll(/(?:import|from)\s*["'](\.{1,2}\/[^"']+)["']/g)) add(join(dirname(file), m[1]));
  };
  for (const m of page(name).matchAll(/(?:src|href)="(\.[^"]+\.(?:js|css))"/g)) add(join(out, dirname(name), m[1]));
  return [...files];
}
const size = (files) => files.filter((f) => f.endsWith(".js")).reduce((sum, f) => sum + gzipSync(readFileSync(f)).length, 0);

describe("built site", () => {
  it.each(["index.html", "explorer/index.html"])("%s uses relative addresses of existing files", (name) => {
    expect(page(name)).not.toMatch(/(?:src|href)="\/(?!\/)/);
    const files = startFiles(name);
    expect(files.length).toBeGreaterThan(1);
    for (const file of files) expect(existsSync(file), file).toBe(true);
  });
  it("starts both pages without the map code, within their size budget", () => {
    const cytoscape = (file) => file.endsWith(".js") && /cytoscape|boxSelectionEnabled/.test(readFileSync(file, "utf8"));
    for (const name of ["index.html", "explorer/index.html"]) {
      expect(startFiles(name).filter(cytoscape), name).toEqual([]);
      expect(size(startFiles(name)), name).toBeLessThan(60_000);
    }
    // The check would find it: the map code is in the build, in another file.
    expect(readdirSync(join(out, "assets")).map((f) => join(out, "assets", f)).some(cytoscape)).toBe(true);
  });
  it("includes the static reference page and links back under any site path", () => {
    const reference = page("reference/index.html");
    const location = "https://example.invalid/MappingTheLaw/reference/";
    const navigation = reference.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? "";
    const links = Array.from(navigation.matchAll(/href="([^"]+)"/g), ([, href]) => {
      const target = new URL(href, location);
      return target.pathname + target.hash;
    });
    expect(links).toEqual([
      "/MappingTheLaw/#paket",
      "/MappingTheLaw/#diagramm",
      "/MappingTheLaw/explorer/",
      "/MappingTheLaw/#fim",
      "/MappingTheLaw/reference/",
    ]);
    expect(reference).toContain("Antwort bleibt offen");
    expect(reference).not.toMatch(/<(script|link|iframe)\b/i);
  });
  it("ships the licences of the bundled libraries", () => {
    const file = readdirSync(join(out, "assets")).find((f) => f.startsWith("third-party-licenses"));
    const text = readFileSync(join(out, "assets", file), "utf8");
    for (const library of ["cytoscape", "cytoscape-fcose", "cose-base", "layout-base", "preact"]) expect(text).toContain(`== ${library}`);
  });
});
