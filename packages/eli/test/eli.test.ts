// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { LEGALDOCML_RIS_NAMESPACE, parseLegalDocMl } from "@mappingthelaw/legaldocml";
import lookup from "../../../docs/notes/federal-norm-lookup.json" with { type: "json" };
import { resolveNormsFromLegalDocMl } from "../src/resolve.js";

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
      matchedGranularity: "absatz",
    });
    expect(byKey.get("sgb2_10")).toMatchObject({
      status: "coarser_match",
      elementId: "art-z10_abs-z2",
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
