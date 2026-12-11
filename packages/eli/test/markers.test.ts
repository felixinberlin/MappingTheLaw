// SPDX-License-Identifier: Apache-2.0
// Synthetic inputs only: the wording below is invented and belongs to no law.
import { describe, expect, it } from "vitest";
import { LEGALDOCML_RIS_NAMESPACE, parseLegalDocMl } from "@mappingthelaw/legaldocml";
import { buildEliMarkers, checkQuote, ELI_MARKERS_FORMAT } from "../src/markers.js";

const WORK = "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955";

function xml(expressionDate: string, work = WORK, abbreviation = "SGB II"): string {
  const expression = `${work}/${expressionDate}/1/deu`;
  return `<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}"><akn:act name="x"><akn:meta eId="m"><akn:identification eId="i" source="x">
  <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="${work}"/></akn:FRBRWork>
  <akn:FRBRExpression eId="e"><akn:FRBRuri eId="eu" value="${expression}"/><akn:FRBRdate date="${expressionDate}" eId="ed" name="d"/></akn:FRBRExpression>
  <akn:FRBRManifestation eId="mf"><akn:FRBRuri eId="mfu" value="${expression}/2026-07-14/regelungstext-1.xml"/></akn:FRBRManifestation>
</akn:identification><akn:proprietary eId="p"><ris:m xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1"><ris:abkuerzung>${abbreviation}</ris:abkuerzung></ris:m></akn:proprietary></akn:meta>
<akn:body eId="b">
  <akn:article eId="art-z11"><akn:num eId="n11">§ 11</akn:num><akn:heading eId="h11">Erfundene Überschrift</akn:heading>
    <akn:paragraph eId="art-z11_abs-z1"><akn:num eId="n111">(1)</akn:num><akn:content eId="c111"><akn:p eId="t111">Erfundener Satz über <akn:inline eId="i" name="x">Beispielleistungen</akn:inline> im ersten Absatz.</akn:p></akn:content></akn:paragraph>
    <akn:paragraph eId="art-z11_abs-z2"><akn:num eId="n112">(2)</akn:num><akn:content eId="c112"><akn:p eId="t112">Erfundener Satz im zweiten Absatz.</akn:p></akn:content></akn:paragraph>
  </akn:article>
  <akn:article eId="art-z12"><akn:num eId="n12">§ 12</akn:num><akn:heading eId="h12">(weggefallen)</akn:heading></akn:article>
</akn:body></akn:act></akn:akomaNtoso>`;
}

const doc = (expressionDate = "2026-04-16", work = WORK, abbreviation = "SGB II") => parseLegalDocMl(xml(expressionDate, work, abbreviation));
const A = "a".repeat(64);
const B = "b".repeat(64);

const norms = [
  { key: "sgb2_11", fundstelle: "§ 11 Abs. 1 SGB II", quote: "Erfundener Satz über Beispielleistungen im ersten Absatz." },
  { key: "sgb2_11_2", fundstelle: "§ 11 Abs. 2 SGB II", quote: "Ein ganz anderer Wortlaut, der nicht im Gesetz steht." },
  { key: "sgb2_11_x", fundstelle: "§ 11 SGB II" },
  { key: "sgb2_11_r", fundstelle: "§ 11 Abs. 1 Satz 1 SGB II", quote: "[…] über Beispielleistungen […]" },
  { key: "sgb2_12", fundstelle: "§ 12 SGB II", quote: "Erfundener Satz im zweiten Absatz." },
  { key: "sgb2_11_12", fundstelle: "§§ 11, 12 SGB II" },
  { key: "sgb3_45", fundstelle: "§ 45 SGB III", quote: "Erfundener Satz über Beispielleistungen im ersten Absatz." },
];

describe("buildEliMarkers", () => {
  const file = buildEliMarkers("0.3.0", norms, [{ document: doc(), sha256: A }]);
  const marker = (key: string) => file.markers.find((m) => m.key === key)!;

  it("names the format, the release and every source with its checksum", () => {
    expect(file.format).toBe(ELI_MARKERS_FORMAT);
    expect(file.release).toBe("0.3.0");
    expect(file.sources).toEqual([
      {
        sha256: A,
        workEli: WORK,
        expressionEli: `${WORK}/2026-04-16/1/deu`,
        expressionDate: "2026-04-16",
        manifestationEli: `${WORK}/2026-04-16/1/deu/2026-07-14/regelungstext-1.xml`,
        abbreviations: ["SGB II"],
        articles: 2,
      },
    ]);
  });

  it("checks the quote against exactly the matched element", () => {
    expect(marker("sgb2_11")).toMatchObject({ status: "exact_absatz", elementId: "art-z11_abs-z1", quote: "found", sourceSha256: A });
    expect(marker("sgb2_11_2")).toMatchObject({ status: "exact_absatz", elementId: "art-z11_abs-z2", quote: "not_found" });
    expect(marker("sgb2_11_x")).toMatchObject({ status: "exact_paragraph", elementId: "art-z11", quote: "not_checked" });
    expect(marker("sgb2_11_r")).toMatchObject({ status: "coarser_match", elementId: "art-z11_abs-z1", quote: "found" });
  });

  it("does not find a quote of another paragraph in a repealed one", () => {
    expect(marker("sgb2_12")).toMatchObject({ status: "exact_paragraph", repealed: true, quote: "not_found" });
  });

  it("gives no address and no quote check to ambiguous or unresolved norms", () => {
    expect(marker("sgb2_11_12")).toEqual({ key: "sgb2_11_12", fundstelle: "§§ 11, 12 SGB II", status: "ambiguous", reason: "Citation spans multiple paragraphs", quote: "not_checked" });
    expect(marker("sgb3_45")).toEqual({
      key: "sgb3_45",
      fundstelle: "§ 45 SGB III",
      status: "unresolved",
      reason: "Citation targets another statute",
      quote: "not_checked",
    });
  });

  it("counts what it found", () => {
    expect(file.summary).toEqual({
      norms: 7, exactParagraph: 2, exactAbsatz: 2, coarserMatch: 1, ambiguous: 1, unresolved: 1,
      quoteFound: 2, quoteNotFound: 2, quoteNotChecked: 3,
    });
  });

  it("gives the same result whatever the order of files and norms", () => {
    const other = { document: doc("2026-04-16", "https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239", "SGG"), sha256: B };
    const one = buildEliMarkers("0.3.0", norms, [{ document: doc(), sha256: A }, other]);
    const two = buildEliMarkers("0.3.0", [...norms].reverse(), [other, { document: doc(), sha256: A }]);
    expect(JSON.stringify(two)).toBe(JSON.stringify(one));
  });

  it("refuses inputs that could mix versions or sources", () => {
    expect(() => buildEliMarkers("0.3.0", norms, [{ document: doc("2026-04-16"), sha256: A }, { document: doc("2026-07-01"), sha256: B }]))
      .toThrow("one expression per law");
    expect(() => buildEliMarkers("0.3.0", norms, [{ document: doc(), sha256: A }, { document: doc("2026-04-16", "https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239", "SGG"), sha256: A }]))
      .toThrow("same file was given twice");
    expect(() => buildEliMarkers("0.3.0", norms, [{ document: doc(), sha256: "A".repeat(64) }])).toThrow("SHA-256");
    expect(() => buildEliMarkers("0.3.0", [norms[0]!, norms[0]!], [])).toThrow("Duplicate norm key");
    expect(() => buildEliMarkers("next", norms, [])).toThrow("release");
  });

  it("leaves every norm unresolved without files", () => {
    const empty = buildEliMarkers("0.3.0", norms, []);
    expect(empty.sources).toEqual([]);
    expect(empty.markers.every((m) => m.status === "unresolved" && m.quote === "not_checked" && !("elementId" in m))).toBe(true);
  });
});

describe("checkQuote", () => {
  it("checks only verbatim pieces longer than eight characters", () => {
    expect(checkQuote("[…] kurz […]", "kurz")).toBe("not_checked");
    expect(checkQuote(undefined, "Text")).toBe("not_checked");
    expect(checkQuote("Erfundener Satz", undefined)).toBe("not_checked");
    expect(checkQuote("Erfundener Satz […] zweiten Absatz", "(2) Erfundener Satz im zweiten Absatz.")).toBe("found");
  });
});
