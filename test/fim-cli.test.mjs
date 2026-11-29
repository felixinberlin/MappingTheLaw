// SPDX-License-Identifier: Apache-2.0
// Downloads are tested against a local server with made-up entries. No test
// reaches XRepository or the FIM Portal.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PassThrough } from "node:stream";
import { codeListUrl, confirmed, downloadServices, get, robotsAllow, USER_AGENT } from "../scripts/fim-sources.mjs";

const root = new URL("../", import.meta.url).pathname;
let server, base, requests, waits, answer, dir;
const sleep = async (ms) => void waits.push(ms);

beforeEach(async () => {
  [requests, waits] = [[], []];
  dir = mkdtempSync(join(tmpdir(), "mtl-fim-"));
  server = createServer((request, response) => {
    requests.push(request);
    answer(request, response, new URL(request.url, "http://127.0.0.1"));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  rmSync(dir, { recursive: true, force: true });
});

const service = (n, more = {}) => ({ leistungsschluessel: `99${String(n).padStart(12, "0")}`, leistungsbezeichnung: `Beispiel ${n}`, rechtsgrundlagen: "§ 60 SGB I", freigabe_status: 6, text: "wird nicht gespeichert", ...more });
/** Answers like the portal: pages of a fixed catalogue. */
const portal = (catalogue, robots = null) => (request, response, url) => {
  if (url.pathname === "/robots.txt") return response.writeHead(robots === null ? 404 : 200).end(robots ?? "");
  const [offset, limit] = [Number(url.searchParams.get("offset")), Number(url.searchParams.get("limit"))];
  response.end(JSON.stringify({ items: catalogue.slice(offset, offset + limit), total_count: catalogue.length }));
};
const download = (options = {}) => downloadServices({ base, sleep, queries: ["SGB"], ...options });

describe("downloading services", () => {
  it("reads every page once, waits before each, and keeps only four fields", async () => {
    answer = portal(Array.from({ length: 401 }, (_, i) => service(i + 1)));
    const items = await download({ queries: ["SGB", "Sozialgesetzbuch"] });
    expect(items).toHaveLength(401);
    expect(items[0]).toEqual({ leistungsschluessel: "99000000000001", leistungsbezeichnung: "Beispiel 1", rechtsgrundlagen: "§ 60 SGB I", freigabe_status: 6 });
    const pages = requests.filter((r) => !r.url.startsWith("/robots"));
    expect(pages.map((r) => new URL(r.url, base).searchParams.get("offset"))).toEqual(["0", "200", "400", "0", "200", "400"]);
    expect(waits).toEqual(Array(6).fill(1000));
    expect(requests.every((r) => r.headers["user-agent"] === USER_AGENT)).toBe(true);
  });
  it("accepts an empty result and an unknown legal basis", async () => {
    answer = portal([]);
    expect(await download()).toEqual([]);
    answer = portal([service(1, { rechtsgrundlagen: null, freigabe_status: undefined })]);
    expect(await download()).toMatchObject([{ rechtsgrundlagen: null, freigabe_status: null }]);
  });
  it("reads robots.txt first and stops if it excludes the program or cannot be read", async () => {
    answer = portal([service(1)], `User-agent: ${USER_AGENT}\nDisallow: /`);
    await expect(download()).rejects.toThrow("robots.txt");
    expect(requests.map((r) => r.url)).toEqual(["/robots.txt"]);
    answer = (_, response) => response.writeHead(503).end();
    await expect(download()).rejects.toThrow("503");
    expect(requests).toHaveLength(2);
  });
  it("stops when the catalogue changes, ends early or returns too much", async () => {
    const all = Array.from({ length: 300 }, (_, i) => service(i + 1));
    const pages = (second) => (request, response, url) => {
      if (url.pathname === "/robots.txt") return response.writeHead(404).end();
      const first = url.searchParams.get("offset") === "0";
      response.end(JSON.stringify(first ? { items: all.slice(0, 200), total_count: 300 } : second));
    };
    for (const second of [{ items: all.slice(200), total_count: 301 }, { items: [], total_count: 300 }, { items: all, total_count: 300 }]) {
      answer = pages(second);
      await expect(download()).rejects.toThrow("geändert oder ist unvollständig");
    }
  });
  it("stops for answers in another form, without repeating them", async () => {
    for (const body of ["<html>private", "null", '{"items":[]}', '{"items":{},"total_count":1}', '{"items":[],"total_count":999999}', '{"items":[null],"total_count":1}',
      JSON.stringify({ items: [service(1, { rechtsgrundlagen: 3 })], total_count: 1 })]) {
      answer = (_, response, url) => (url.pathname === "/robots.txt" ? response.writeHead(404).end() : response.end(body));
      await expect(download(), body).rejects.toThrow(/^Das FIM-Portal antwortet nicht im erwarteten Format\.$/);
    }
  });
});

describe("requests", () => {
  it("wait as asked after 429, then give up", async () => {
    let count = 0;
    answer = (_, response) => (++count < 3 ? response.writeHead(429, { "Retry-After": count === 1 ? "7" : "9999" }).end() : response.end("ok"));
    expect(await get(base, { sleep })).toBe("ok");
    expect(waits).toEqual([7000, 60_000]);
    waits = [];
    answer = (_, response) => response.writeHead(429).end();
    await expect(get(base, { sleep })).rejects.toThrow("429");
    expect(waits).toEqual([5000, 10_000, 15_000]);
  });
  it("never follow a redirect and never read more than 10 MB", async () => {
    answer = (request, response) => (request.url === "/" ? response.writeHead(302, { Location: "/other" }).end() : response.end("other"));
    await expect(get(`${base}/`, { sleep })).rejects.toThrow();
    expect(requests.map((r) => r.url)).toEqual(["/"]);
    answer = (_, response) => response.end(Buffer.alloc(10_000_001));
    await expect(get(base, { sleep })).rejects.toThrow("zu groß");
  });
  it("keep a byte order mark, so that the digest is that of the file, and stop for broken text", async () => {
    answer = (_, response) => response.end("﻿ä");
    expect(await get(base, { sleep })).toBe("﻿ä");
    answer = (_, response) => response.end(Buffer.from([0xff]));
    await expect(get(base, { sleep })).rejects.toThrow();
  });
});

describe("confirmation", () => {
  it.each([["ja\n", true], [" JA \n", true], ["\n", false], ["j\n", false], ["yes\n", false], ["nein\nja\n", false], ["", false]])("%j", async (typed, expected) => {
    const input = new PassThrough();
    input.end(typed);
    expect(await confirmed("? ", { input, output: new PassThrough() })).toBe(expected);
  });
});

describe("robots.txt", () => {
  it.each([
    ["", true],
    ["<!doctype html>\n<html>", true],
    ["User-agent: ClaudeBot\nUser-agent: GPTBot\nDisallow: /", true],
    ["User-agent: *\nDisallow: /", false],
    ["User-agent: *\nDisallow:", true],
    ["User-agent: *\nDisallow: /api/ # private", false],
    ["User-agent: *\nDisallow: /api/\nAllow: /api/v1/", true],
    ["User-agent: *\nDisallow: /api/v1/\nAllow: /api/", false],
    ["User-agent: *\nDisallow: /*.json$", false],
    ["User-agent: GPTBot\nUser-agent: *\nDisallow: /", false],
    [`User-agent: *\nDisallow: /\n\nUser-agent: ${USER_AGENT}\nDisallow: /other`, true],
    [`USER-AGENT: ${USER_AGENT.toUpperCase()}\r\nDISALLOW: /`, false],
  ])("%j", (robots, allowed) => expect(robotsAllow(robots, "/api/v1/x")).toBe(allowed));
});

describe("npm run fim", () => {
  const run = (...args) => spawnSync(process.execPath, ["scripts/fim.mjs", ...args, "--dir", dir], { cwd: root, encoding: "utf8", input: "ja\n" });
  const saveList = (entries) => {
    const text = JSON.stringify({ metadaten: { kennungInhalt: "urn:de:fim:leika:leistung", version: "20260101" }, spalten: [{ spaltennameTechnisch: "Schluessel" }, { spaltennameTechnisch: "Bezeichnung" }], daten: entries });
    writeFileSync(join(dir, "codelist.json"), text);
    writeFileSync(join(dir, "codelist-source.json"), JSON.stringify({ url: "https://example.invalid/", retrievedAt: "2026-01-01", sha256: createHash("sha256").update(text).digest("hex") }));
  };

  it("lists all norms of the release without any download, and finds one", () => {
    expect(run("norms").stdout).toContain("186 Normen in Release 0.1.0");
    expect(run("norms", "§ 16b").stdout).toMatch(/sgb2_16b +§ 16b SGB II[\s\S]*gesetze-im-internet\.de[\s\S]*1 Norm gefunden/);
  });
  it("shows the project's examples, and does not turn a missing link into a no", () => {
    expect(run("show", "sgb1_60").stdout).toMatch(/drei Beispiele[\s\S]*Grundsicherungsgeld Änderung[\s\S]*Status: gold[\s\S]*keinen Anspruch/);
    expect(run("show", "sgb1_66").stdout).toContain("Das heißt nicht, dass es keine Leistung gibt");
    expect(run("show", "unbekannt")).toMatchObject({ status: 1, stdout: "" });
  });
  it("links services from a local file and then shows them", () => {
    expect(run("link").stderr).toContain("npm run fim -- services");
    writeFileSync(join(dir, "services.json"), JSON.stringify({ retrievedAt: "2026-01-01", items: [service(1, { rechtsgrundlagen: "§§ 59 bis 61 SGB I", freigabe_status: null }), service(2, { rechtsgrundlagen: "§ 1 Wohngeldgesetz" })] }));
    expect(run("link").stdout).toContain("1 von 2 Leistungen");
    expect(run("show", "sgb1_60").stdout).toMatch(/eigene Links, abgerufen am 2026-01-01[\s\S]*Beispiel 1[\s\S]*Status: unbekannt, im genannten Bereich/);
    expect(readdirSync(dir).sort()).toEqual(["links.json", "services.json"]);
  });
  it("compares keys and names with the official list", () => {
    expect(run("check").stderr).toContain("npm run fim -- codelist");
    const { links } = JSON.parse(readFileSync(join(root, "data/links/fim-beispiele.json"), "utf8"));
    saveList(links.map((l) => [l.key, l.name]));
    expect(run("check")).toMatchObject({ status: 0, stdout: expect.stringContaining("3 von 3 bestätigt") });
    saveList([[links[0].key, "Anderer Name"], [links[1].key, links[1].name]]);
    expect(run("check")).toMatchObject({ status: 2, stdout: expect.stringMatching(/Anderer Name: [\s\S]*Nicht in der Liste[\s\S]*1 von 3 bestätigt, 1 mit anderem Namen, 1 nicht in der Liste[\s\S]*Umbenennung/) });
    writeFileSync(join(dir, "codelist.json"), "{}");
    expect(run("check").stderr).toContain("nach dem Laden verändert");
  });
  it("does not load services outside a person's terminal, even with a typed yes", () => {
    expect(run("services")).toMatchObject({ status: 1, stdout: "", stderr: expect.stringContaining("nur für Menschen") });
    expect(readdirSync(dir)).toEqual([]);
  });
  it("explains itself and stops for wrong input", () => {
    expect(run().stdout).toContain("npm run fim -- <Befehl>");
    expect(run("unbekannt").status).toBe(1);
    expect(run("norms", "§", "60").stderr).toContain("Anführungszeichen");
    expect(run("norms", "--release", "../x").status).toBe(1);
    expect(run("codelist", "--version", "../x").stderr).toContain("acht Ziffern");
  });
  it("keeps local data out of Git and fixes the address of the official list", () => {
    expect(spawnSync("git", ["check-ignore", "-q", "local/fim/services.json"], { cwd: root }).status).toBe(0);
    expect(codeListUrl("20260703")).toBe("https://www.xrepository.de/api/xrepository/urn:de:fim:leika:leistung_20260703/download/FIMLeiKaLeistungen_20260703.json");
  });
});
