// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dcatCatalog, type CatalogFile, type CatalogInput } from "../src/index.js";

const releaseDir = new URL("../../../data/releases/0.1.0/", import.meta.url);
const readBytes = (name: string) => readFileSync(new URL(name, releaseDir));
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

function releaseCatalogFiles(): CatalogFile[] {
  const manifest = JSON.parse(readBytes("manifest.json").toString("utf8")) as {
    files: Record<string, string>;
  };
  const specs: Array<[string, string, string]> = [
    ["concepts.json", "Begriffe (JSON)", "application/json"],
    ["norms.json", "Normen (JSON)", "application/json"],
    ["relations.json", "Verbindungen (JSON)", "application/json"],
  ];
  return specs.map(([name, title, mediaType]) => {
    const bytes = readBytes(name);
    const digest = sha256(bytes);
    expect(manifest.files[name]).toBe(`sha256:${digest}`);
    return { name, title, mediaType, bytes: bytes.length, sha256: digest };
  });
}

const baseInput = (): CatalogInput => ({
  release: "0.1.0",
  knownAt: "2026-11-23",
  issued: "2026-11-29",
  description: "Offener Wissensgraph „Mitwirkung & SGB II“ (Release 0.1.0, CC BY 4.0).",
  filesUrl: "https://example.invalid/data-v0.1.0/",
  homepage: "https://example.invalid/",
  contactUrl: "https://example.invalid/#kontakt",
  files: releaseCatalogFiles(),
});

describe("dcatCatalog (DCAT-AP.de 3.0)", () => {
  it("writes deterministic DCAT-AP.de 3.0 metadata matching Release 0.1.0 byte sizes and SHA-256 digests", () => {
    const input = baseInput();
    const first = dcatCatalog(input) as { "@graph": Record<string, unknown>[] };
    const reversed = dcatCatalog({ ...input, files: [...input.files].reverse() }) as { "@graph": Record<string, unknown>[] };
    expect(JSON.stringify(reversed)).toBe(JSON.stringify(first));

    const serialized = JSON.stringify(first);
    expect(serialized).not.toContain("dcatde:contributorID");
    expect(serialized).not.toContain("fimportal");
    expect(serialized).toContain("http://dcat-ap.de/def/licenses/cc-by/4.0");
    expect(serialized).toContain("dcatde:licenseAttributionByText");

    const dists = first["@graph"].filter((n) => n["@type"] === "dcat:Distribution");
    expect(dists).toHaveLength(3);
    for (const file of input.files) {
      const dist = dists.find((d) => String(d["@id"]).endsWith(`-${file.name}`));
      expect(dist).toBeDefined();
      expect((dist!["dcat:byteSize"] as { "@value": string })["@value"]).toBe(String(file.bytes));
      const checksum = dist!["spdx:checksum"] as { "spdx:checksumValue": { "@value": string } };
      expect(checksum["spdx:checksumValue"]["@value"]).toBe(file.sha256);
    }
  });

  it("rejects hostile or invalid inputs without echoing raw values", () => {
    const ok = baseInput();
    const cases: Array<[string, CatalogInput, string]> = [
      ["non-https filesUrl", { ...ok, filesUrl: "http://secret.invalid/files/" }, "secret.invalid"],
      ["missing trailing slash", { ...ok, filesUrl: "https://example.invalid/no-slash" }, "no-slash"],
      ["impossible issued date", { ...ok, issued: "2026-02-30" }, "2026-02-30"],
      ["empty files list", { ...ok, files: [] }, "empty"],
      [
        "path traversal in file name",
        { ...ok, files: [{ ...ok.files[0]!, name: "../etc/passwd" }] },
        "passwd",
      ],
      [
        "invalid sha256",
        { ...ok, files: [{ ...ok.files[0]!, sha256: "not-a-hash-secret" }] },
        "secret",
      ],
      [
        "negative byte size",
        { ...ok, files: [{ ...ok.files[0]!, bytes: -1 }] },
        "-1",
      ],
    ];
    for (const [label, bad, forbidden] of cases) {
      let caught: Error | undefined;
      try {
        dcatCatalog(bad);
      } catch (err) {
        caught = err as Error;
      }
      expect(caught, label).toBeInstanceOf(Error);
      expect(caught!.message).not.toContain(forbidden);
    }
  });
});
