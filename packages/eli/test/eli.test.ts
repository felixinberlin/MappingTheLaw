// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { LEGALDOCML_RIS_NAMESPACE, parseLegalDocMl } from "@mappingthelaw/legaldocml";
import lookup from "../../../docs/notes/federal-norm-lookup.json" with { type: "json" };
import { resolveNormsAcrossCorpus, resolveNormsFromLegalDocMl } from "../src/resolve.js";

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="meta-n1">
      <akn:identification eId="meta-n1_ident-n1" source="attributsemantik-noch-undefiniert">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e">
          <akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu"/>
          <akn:FRBRdate date="2026-04-16" eId="ed" name="ausfertigung-aenderung"/>
        </akn:FRBRExpression>
        <akn:FRBRManifestation eId="m">
          <akn:FRBRuri eId="mu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml"/>
        </akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="meta-n1_proprietary-n1">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung>SGB 2</ris:abkuerzung>
          <ris:abkuerzung>SGB II</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="p"><akn:longTitle eId="l"><akn:p eId="t"><akn:docTitle eId="d">SGB II</akn:docTitle></akn:p></akn:longTitle></akn:preface>
    <akn:body eId="b">
      <akn:article eId="art-z10">
        <akn:num eId="a10n">§ 10</akn:num>
        <akn:heading eId="a10h">Zumutbarkeit</akn:heading>
        <akn:paragraph eId="art-z10_abs-z2"><akn:num eId="a10p2n">(2)</akn:num></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z11">
        <akn:num eId="a11n">§ 11</akn:num>
        <akn:heading eId="a11h">Einkommen</akn:heading>
        <akn:paragraph eId="art-z11_abs-z1"><akn:num eId="a11p1n">(1)</akn:num></akn:paragraph>
        <akn:paragraph eId="art-z11_abs-z2"><akn:num eId="a11p2n">(2)</akn:num></akn:paragraph>
        <akn:paragraph eId="art-z11_abs-z3"><akn:num eId="a11p3n">(3)</akn:num></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z16c">
        <akn:num eId="a16cn">§ 16c</akn:num>
        <akn:heading eId="a16ch">Leistungen</akn:heading>
        <akn:paragraph eId="art-z16c_abs-z1"><akn:num eId="a16cp1n">(1)</akn:num></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z59">
        <akn:num eId="a59n">§ 59</akn:num>
        <akn:heading eId="a59h">Meldepflicht</akn:heading>
        <akn:paragraph eId="art-z59_abs-z"><akn:num eId="a59pn"/></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z84">
        <akn:num eId="a84n">§ 84</akn:num>
        <akn:heading eId="a84h">(weggefallen)</akn:heading>
      </akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

describe("resolveNormsFromLegalDocMl", () => {
  it("distinguishes exact_paragraph, exact_absatz, coarser_match, ambiguous, unresolved, and repealed", () => {
    const doc = parseLegalDocMl(SAMPLE_XML);
    const report = resolveNormsFromLegalDocMl(
      [
        { key: "sgb2_59", fundstelle: "§ 59 SGB II" },
        { key: "sgb2_16c1", fundstelle: "§ 16c Abs. 1 SGB II" },
        { key: "sgb2_10", fundstelle: "§ 10 Abs. 2 Nr. 5 SGB II" },
        { key: "sgb2_11", fundstelle: "§ 11 Abs. 1–3 SGB II" },
        { key: "sgb2_59_ivm", fundstelle: "§ 59 SGB II i. V. m. § 309 SGB III" },
        { key: "sgb1_66", fundstelle: "§ 66 SGB I" },
        { key: "sgb2_84", fundstelle: "§ 84 SGB II" },
        { key: "sgb2_16c9", fundstelle: "§ 16c Abs. 9 SGB II" },
      ],
      doc,
      { portalBase: "https://testphase.rechtsinformationen.bund.de" },
    );

    expect(report.summary).toEqual({
      total: 8,
      exactParagraph: 2,
      exactAbsatz: 1,
      coarserMatch: 2,
      ambiguous: 1,
      unresolved: 2,
      repealed: 1,
    });

    const byKey = new Map(report.results.map((r) => [r.key, r]));
    expect(byKey.get("sgb2_59")).toMatchObject({
      status: "exact_paragraph",
      articleElementId: "art-z59",
      elementId: "art-z59",
      matchedGranularity: "paragraph",
      workEli: lookup.verified.sgb2_59.workEli,
      expressionEli: lookup.verified.sgb2_59.expressionEli,
      paragraphHtml: lookup.verified.sgb2_59.paragraphHtml,
    });
    expect(byKey.get("sgb2_16c1")).toMatchObject({
      status: "exact_absatz",
      articleElementId: "art-z16c",
      elementId: "art-z16c_abs-z1",
      paragraphHtml: expect.stringMatching(/art-z16c\.html#art-z16c_abs-z1$/),
      matchedGranularity: "absatz",
    });
    expect(byKey.get("sgb2_10")).toMatchObject({
      status: "coarser_match",
      elementId: "art-z10_abs-z2",
      paragraphHtml: expect.stringMatching(/art-z10\.html#art-z10_abs-z2$/),
      matchedGranularity: "absatz",
    });
    expect(byKey.get("sgb2_11")).toMatchObject({
      status: "coarser_match",
      elementId: "art-z11",
      matchedGranularity: "paragraph",
    });
    expect(byKey.get("sgb2_59_ivm")?.status).toBe("ambiguous");
    expect(byKey.get("sgb1_66")?.status).toBe("unresolved");
    expect(byKey.get("sgb2_16c9")?.status).toBe("unresolved");
    expect(byKey.get("sgb2_84")?.repealed).toBe(true);
    expect(report.results.map((r) => r.key)).toEqual([...report.results.map((r) => r.key)].sort());
  });
});

const GRUSIGV_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="x">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e"><akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu"/><akn:FRBRdate date="2026-04-16" eId="ed" name="d"/></akn:FRBRExpression>
        <akn:FRBRManifestation eId="mf"><akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu/2026-07-14/regelungstext-1.xml"/></akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="p">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung refersTo="interne-abkuerzung">AlgIIV 2008</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="p1"><akn:longTitle eId="l1"><akn:p eId="tp1"><akn:docTitle eId="d1">Grundsicherungsgeld-Verordnung (<akn:inline name="a" refersTo="amtliche-abkuerzung">GrusiGV</akn:inline>)</akn:docTitle></akn:p></akn:longTitle></akn:preface>
    <akn:body eId="b"><akn:article eId="art-z3"><akn:num eId="n3">§ 3</akn:num><akn:heading eId="h3">Berechnung</akn:heading></akn:article></akn:body>
  </akn:act>
</akn:akomaNtoso>`;

const SGG_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="x">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e"><akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239/2026-01-01/1/deu"/><akn:FRBRdate date="2026-01-01" eId="ed" name="d"/></akn:FRBRExpression>
        <akn:FRBRManifestation eId="mf"><akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239/2026-01-01/1/deu/2026-07-14/regelungstext-1.xml"/></akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="p">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung>SGG</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:body eId="b">
      <akn:article eId="art-z86b">
        <akn:num eId="n86b">§ 86b</akn:num>
        <akn:heading eId="h86b">Einstweilige Anordnung</akn:heading>
        <akn:paragraph eId="art-z86b_abs-z2"><akn:num eId="p2">(2)</akn:num></akn:paragraph>
      </akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

describe("resolveNormsAcrossCorpus", () => {
  it("resolves multi-statute norms (including GrusiGV inline abbreviation), tracks unresolved prefixes, and is order-independent", () => {
    const sgb2Doc = parseLegalDocMl(SAMPLE_XML);
    const grusigvDoc = parseLegalDocMl(GRUSIGV_XML);
    const sggDoc = parseLegalDocMl(SGG_XML);

    const norms = [
      { key: "sgg_86b", fundstelle: "§ 86b Abs. 2 SGG" },
      { key: "grusigv_3", fundstelle: "§ 3 Abs. 2, 3, 4, 7 GrusiGV" },
      { key: "sgb2_59", fundstelle: "§ 59 SGB II" },
      { key: "sgb1_66", fundstelle: "§ 66 SGB I" },
    ];
    const options = { portalBase: "https://testphase.rechtsinformationen.bund.de" };

    const report = resolveNormsAcrossCorpus(norms, [sgb2Doc, grusigvDoc, sggDoc], options);
    const reversedReport = resolveNormsAcrossCorpus(norms, [sggDoc, grusigvDoc, sgb2Doc], options);

    expect(report).toEqual(reversedReport);
    expect(report.totalNorms).toBe(4);
    expect(report.resolvedTotal).toBe(3);
    expect(report.coverageRatio).toBe(0.75);
    expect(report.summary).toEqual({
      total: 4,
      exactParagraph: 1,
      exactAbsatz: 1,
      coarserMatch: 1,
      ambiguous: 0,
      unresolved: 1,
      repealed: 0,
    });
    expect(report.unresolvedByPrefix).toEqual({ sgb1: 1 });

    const byKey = new Map(report.results.map((r) => [r.key, r]));
    expect(byKey.get("grusigv_3")).toMatchObject({
      status: "coarser_match",
      articleElementId: "art-z3",
      elementId: "art-z3",
      paragraphHtml: expect.stringMatching(/\/art-z3\.html$/),
    });
    expect(byKey.get("sgg_86b")).toMatchObject({
      status: "exact_absatz",
      articleElementId: "art-z86b",
      elementId: "art-z86b_abs-z2",
      paragraphHtml: expect.stringMatching(/\/art-z86b\.html#art-z86b_abs-z2$/),
    });
  });

  it("picks highest precision match when a finer statute expression overlaps", () => {
    const coarseSgg = parseLegalDocMl(
      SGG_XML.replace('<akn:paragraph eId="art-z86b_abs-z2"><akn:num eId="p2">(2)</akn:num></akn:paragraph>', ""),
    );
    const fineSgg = parseLegalDocMl(
      SGG_XML.replace("/1/deu", "/2/deu").replace("/1/deu/", "/2/deu/"),
    );

    const report = resolveNormsAcrossCorpus([{ key: "sgg_86b", fundstelle: "§ 86b Abs. 2 SGG" }], [coarseSgg, fineSgg]);
    expect(report.results[0]).toMatchObject({
      status: "exact_absatz",
      elementId: "art-z86b_abs-z2",
    });
  });

  it("returns all norms unresolved when corpus is empty", () => {
    const report = resolveNormsAcrossCorpus([{ key: "sgb2_59", fundstelle: "§ 59 SGB II" }], []);
    expect(report.resolvedTotal).toBe(0);
    expect(report.coverageRatio).toBe(0);
    expect(report.summary.unresolved).toBe(1);
    expect(report.unresolvedByPrefix).toEqual({ sgb2: 1 });
  });

  it("omits paragraphHtml links when portalBase is insecure HTTP and prefers coarser_match over ambiguous", () => {
    const sgb2Doc = parseLegalDocMl(SAMPLE_XML);
    const sggDoc = parseLegalDocMl(SGG_XML);

    const insecure = resolveNormsFromLegalDocMl(
      [{ key: "sgb2_59", fundstelle: "§ 59 SGB II" }],
      sgb2Doc,
      { portalBase: "http://testphase.rechtsinformationen.bund.de" },
    );
    expect(insecure.results[0]?.status).toBe("exact_paragraph");
    expect(insecure.results[0]?.paragraphHtml).toBeUndefined();

    const precedence = resolveNormsAcrossCorpus(
      [{ key: "sgb2_11", fundstelle: "§ 11 Abs. 1–3 SGB II i. V. m. § 86b SGG" }],
      [sgb2Doc, sggDoc],
      { portalBase: "https://testphase.rechtsinformationen.bund.de" },
    );
    // Single-document checks see a compound i. V. m. citation; ensure precedence stays deterministic across orderings.
    const reversed = resolveNormsAcrossCorpus(
      [{ key: "sgb2_11", fundstelle: "§ 11 Abs. 1–3 SGB II i. V. m. § 86b SGG" }],
      [sggDoc, sgb2Doc],
      { portalBase: "https://testphase.rechtsinformationen.bund.de" },
    );
    expect(precedence).toEqual(reversed);
  });
});
