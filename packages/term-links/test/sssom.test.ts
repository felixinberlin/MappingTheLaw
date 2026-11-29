// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { exportSssomTsv, parseSssomTsv, type SssomMappingSet } from "../src/sssom.js";
import { createTermLink } from "../src/termLinks.js";

function walkthroughSet(): SssomMappingSet {
  const closeLink = createTermLink({
    subjectId: "testa:unterlagen-einreichen",
    subjectLabel: "Unterlagen einreichen",
    predicate: "close",
    objectVocabulary: "testvokabular-b",
    objectId: "testb:nachweise-abgeben",
    objectLabel: "Nachweise abgeben",
    objectSourceVersion: "2",
    reason: 'Beide Begriffe beschreiben die Abgabe von Dokumenten; "Unterlagen" umfasst auch Dokumente ohne Nachweisfunktion.',
    authorId: "mtl:author-1",
    mappingDate: "2026-11-29",
  });
  const exactLink = createTermLink({
    subjectId: "testa:bescheid-pruefen",
    subjectLabel: "Bescheid prüfen",
    predicate: "exact",
    objectVocabulary: "testvokabular-b",
    objectId: "testb:bescheid-pruefung",
    objectLabel: "Bescheidprüfung",
    objectSourceVersion: "2",
    reason: "Fachlich bestätigte Entsprechung mit Quellenbeleg.",
    authorId: "mtl:author-1",
    mappingDate: "2026-11-29",
    reviewStatus: "reviewed",
    reviewedBy: "mtl:rev-1",
    reviewedAt: "2026-11-29",
    reviewedSourceUri: "https://example.invalid/records/bescheid",
  });
  return {
    mappingSetId: "https://example.invalid/mappings/synthetic-walkthrough",
    mappingSetVersion: "0.1.0",
    mappingSetTitle: "Synthetisches Zuordnungsbeispiel (Testvokabular A nach B)",
    license: "https://creativecommons.org/licenses/by/4.0/",
    subjectSource: "testvokabular-a",
    subjectSourceVersion: "1",
    mappingDate: "2026-11-29",
    curieMap: {
      testa: "https://example.invalid/vocab/a/",
      testb: "https://example.invalid/vocab/b/",
    },
    links: [closeLink, exactLink],
  };
}

describe("SSSOM 1.0 TSV interchange", () => {
  it("round-trips the synthetic walkthrough example and reviewed exactMatch cleanly", () => {
    const original = walkthroughSet();
    const tsv = exportSssomTsv(original);
    expect(tsv).toContain('#sssom_version: "1.0"');
    expect(tsv).toContain("skos:closeMatch");
    expect(tsv).toContain("skos:exactMatch");

    const parsed = parseSssomTsv(tsv);
    expect(parsed.mappingSetId).toBe(original.mappingSetId);
    expect(parsed.mappingSetVersion).toBe("0.1.0");
    expect(parsed.subjectSource).toBe("testvokabular-a");
    expect(parsed.subjectSourceVersion).toBe("1");
    expect(parsed.curieMap).toMatchObject({
      mtl: "https://mappingthelaw.org/id/",
      semapv: "https://w3id.org/semapv/vocab/",
      skos: "http://www.w3.org/2004/02/skos/core#",
      testa: "https://example.invalid/vocab/a/",
      testb: "https://example.invalid/vocab/b/",
    });
    expect(parsed.links).toHaveLength(2);
    expect(parsed.links.find((l) => l.subjectId === "testa:unterlagen-einreichen")).toEqual(original.links[0]);
    expect(parsed.links.find((l) => l.subjectId === "testa:bescheid-pruefen")).toEqual(original.links[1]);
  });

  it("writes byte-identical output regardless of input link order", () => {
    const first = walkthroughSet();
    const reversed: SssomMappingSet = { ...first, links: [...first.links].reverse() };
    expect(exportSssomTsv(first)).toBe(exportSssomTsv(reversed));
  });

  it("rejects tampered SSSOM TSV (unreviewed exactMatch, missing columns, broken header, CR)", () => {
    const valid = exportSssomTsv(walkthroughSet());
    const unreviewedExact = valid.replace("mtl_review_status=reviewed", "mtl_review_status=proposed");
    expect(() => parseSssomTsv(unreviewedExact)).toThrow(/exact matches require human review/);

    const missingCol = valid.replace("\tmapping_justification\t", "\t");
    expect(() => parseSssomTsv(missingCol)).toThrow(/Missing required SSSOM column/);

    const noHeader = valid.split("\n").filter((l) => !l.startsWith("#")).join("\n");
    expect(() => parseSssomTsv(noHeader)).toThrow(/SSSOM header block is missing/);

    const withCr = valid.replace("\n", "\r\n");
    expect(() => parseSssomTsv(withCr)).toThrow(/LF line endings/);

    const unknownPred = valid.replace("skos:closeMatch", "owl:sameAs");
    expect(() => parseSssomTsv(unknownPred)).toThrow(/Unsupported predicate_id/);
  });
});
