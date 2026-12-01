// SPDX-License-Identifier: Apache-2.0
import type { ReleaseFiles } from "@mappingthelaw/core";
import { expect, it } from "vitest";
import { releaseToSchemaOrg } from "../src/index.js";

const release: Pick<ReleaseFiles, "manifest" | "concepts" | "norms"> = {
  manifest: { release: "0.1.0", knownAt: "2026-11-23", domain: "test" },
  concepts: [{ id: "example", label: "Beispiel", definition: "Erfundener Begriff" }],
  norms: [
    { key: "test_1", fundstelle: "§ 1 Testgesetz", url: "https://example.invalid/norm", quellenstand: "2026-11-23" },
    { key: "test_2", fundstelle: "§ 2 Testgesetz", url: "https://example.invalid/unreviewed", quellenstand: null },
  ],
};
const options = { releaseUrl: "https://example.invalid/release", downloadUrl: "https://example.invalid/graph.jsonld" };

it("describes the download, terminology and checked sources", () => {
  const doc = releaseToSchemaOrg(release, options);
  expect(doc).toMatchObject({ "@graph": [
    { "@type": "Dataset", distribution: { "@type": "DataDownload", contentUrl: options.downloadUrl } },
    { "@type": "DefinedTermSet", hasDefinedTerm: [{ "@type": "DefinedTerm", termCode: "example" }] },
    { "@type": "Legislation", name: "§ 1 Testgesetz" },
  ] });
  expect(JSON.stringify(doc)).not.toContain("unreviewed");
  expect(JSON.stringify(doc)).not.toContain("GovernmentService");
});

it("refuses a local build without cleared rights", () => {
  expect(() => releaseToSchemaOrg({ ...release, manifest: { ...release.manifest, rights: "not-cleared" } }, options)).toThrow("not cleared");
});

it("rejects credentials, insecure URLs and legacy case-data formats", () => {
  for (const downloadUrl of ["http://example.invalid", "https://test:secret@example.invalid"]) {
    expect(() => releaseToSchemaOrg(release, { ...options, downloadUrl })).toThrow(/HTTPS/);
  }
  for (const label of ["12345BG1234567", "123456/1234567", ["DE00", "0000", "0000", "0000", "0000", "00"].join("")]) {
    const concepts = [{ ...release.concepts[0]!, label }];
    expect(() => releaseToSchemaOrg({ ...release, concepts }, options)).toThrow(/case data/);
  }
});
