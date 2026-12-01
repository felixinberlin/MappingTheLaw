// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { diffLegalDocMlVersions, LEGALDOCML_RIS_NAMESPACE, parseLegalDocMl } from "../src/index.js";

const buildDocXml = (options: {
  workEli?: string;
  expressionEli: string;
  expressionDate: string;
  articlesXml: string;
}): string => `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="x">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="${options.workEli ?? "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955"}"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e">
          <akn:FRBRuri eId="eu" value="${options.expressionEli}"/>
          <akn:FRBRdate date="${options.expressionDate}" eId="ed" name="ausfertigung"/>
        </akn:FRBRExpression>
      </akn:identification>
    </akn:meta>
    <akn:body eId="b">${options.articlesXml}</akn:body>
  </akn:act>
</akn:akomaNtoso>`;

describe("diffLegalDocMlVersions", () => {
  it("reports empty diff lists when two expressions are structurally identical", () => {
    const xml = buildDocXml({
      expressionEli: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-01-01/1/deu",
      expressionDate: "2026-01-01",
      articlesXml: `<akn:article eId="art-z1"><akn:num eId="n1">§ 1</akn:num><akn:heading eId="h1">Aufgabe</akn:heading><akn:paragraph eId="art-z1_abs-z1"><akn:num eId="p1">(1)</akn:num></akn:paragraph></akn:article>`,
    });
    const doc = parseLegalDocMl(xml);
    const diff = diffLegalDocMlVersions(doc, doc);

    expect(diff.sameWork).toBe(true);
    expect(diff.workEli).toBe("https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955");
    expect(diff.addedArticles).toEqual([]);
    expect(diff.removedArticles).toEqual([]);
    expect(diff.newlyRepealed).toEqual([]);
    expect(diff.headingChanges).toEqual([]);
    expect(diff.absatzCountChanges).toEqual([]);
  });

  it("flags sameWork: false when Work ELIs differ", () => {
    const older = parseLegalDocMl(
      buildDocXml({
        workEli: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955",
        expressionEli: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-01-01/1/deu",
        expressionDate: "2026-01-01",
        articlesXml: "",
      }),
    );
    const newer = parseLegalDocMl(
      buildDocXml({
        workEli: "https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239",
        expressionEli: "https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239/2026-01-01/1/deu",
        expressionDate: "2026-01-01",
        articlesXml: "",
      }),
    );
    expect(diffLegalDocMlVersions(older, newer).sameWork).toBe(false);
  });

  it("detects added, removed, newly repealed, heading-changed, and Absatz-shifted articles deterministically", () => {
    const older = parseLegalDocMl(
      buildDocXml({
        expressionEli: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2025-12-01/1/deu",
        expressionDate: "2025-12-01",
        articlesXml: `
          <akn:article eId="art-z15a"><akn:num eId="n15a">§ 15a</akn:num><akn:heading eId="h15a">Schlichtungsverfahren</akn:heading><akn:paragraph eId="art-z15a_abs-z1"><akn:num eId="p15a">(1)</akn:num></akn:paragraph></akn:article>
          <akn:article eId="art-z22"><akn:num eId="n22">§ 22</akn:num><akn:heading eId="h22">Bedarfe für Unterkunft</akn:heading><akn:paragraph eId="art-z22_abs-z1"><akn:num eId="p22_1">(1)</akn:num></akn:paragraph><akn:paragraph eId="art-z22_abs-z2"><akn:num eId="p22_2">(2)</akn:num></akn:paragraph></akn:article>
          <akn:article eId="art-z41a"><akn:num eId="n41a">§ 41a</akn:num><akn:heading eId="h41a">Vorläufige Entscheidung</akn:heading></akn:article>
          <akn:article eId="art-z99"><akn:num eId="n99">§ 99</akn:num><akn:heading eId="h99">Übergang</akn:heading></akn:article>
        `,
      }),
    );

    const newer = parseLegalDocMl(
      buildDocXml({
        expressionEli: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu",
        expressionDate: "2026-04-16",
        articlesXml: `
          <akn:article eId="art-z3a"><akn:num eId="n3a">§ 3a</akn:num><akn:heading eId="h3a">Vorrang der Vermittlung</akn:heading></akn:article>
          <akn:article eId="art-z22"><akn:num eId="n22">§ 22</akn:num><akn:heading eId="h22">Bedarfe für Unterkunft</akn:heading><akn:paragraph eId="art-z22_abs-z1"><akn:num eId="p22_1">(1)</akn:num></akn:paragraph><akn:paragraph eId="art-z22_abs-z2"><akn:num eId="p22_2">(2)</akn:num></akn:paragraph><akn:paragraph eId="art-z22_abs-z3"><akn:num eId="p22_3">(3)</akn:num></akn:paragraph></akn:article>
          <akn:article eId="art-z15a"><akn:num eId="n15a">§ 15a</akn:num><akn:heading eId="h15a">Verpflichtung</akn:heading><akn:paragraph eId="art-z15a_abs-z1"><akn:num eId="p15a">(1)</akn:num></akn:paragraph></akn:article>
          <akn:article eId="art-z41a"><akn:num eId="n41a">§ 41a</akn:num><akn:heading eId="h41a">(weggefallen)</akn:heading></akn:article>
          <akn:article eId="art-z5b"><akn:num eId="n5b">§ 5b</akn:num><akn:heading eId="h5b">Neuregelung</akn:heading></akn:article>
        `,
      }),
    );

    const diff = diffLegalDocMlVersions(older, newer);
    expect(diff.sameWork).toBe(true);
    expect(diff.olderDate).toBe("2025-12-01");
    expect(diff.newerDate).toBe("2026-04-16");
    expect(diff.addedArticles).toEqual([
      { number: "3a", eId: "art-z3a", heading: "Vorrang der Vermittlung" },
      { number: "5b", eId: "art-z5b", heading: "Neuregelung" },
    ]);
    expect(diff.removedArticles).toEqual([{ number: "99", eId: "art-z99", heading: "Übergang" }]);
    expect(diff.newlyRepealed).toEqual([{ number: "41a", eId: "art-z41a" }]);
    expect(diff.headingChanges).toEqual([
      { number: "15a", eId: "art-z15a", before: "Schlichtungsverfahren", after: "Verpflichtung" },
      { number: "41a", eId: "art-z41a", before: "Vorläufige Entscheidung", after: "(weggefallen)" },
    ]);
    expect(diff.absatzCountChanges).toEqual([
      { number: "22", eId: "art-z22", beforeCount: 2, afterCount: 3 },
    ]);
  });

  it("handles Art. headings, skips articles with number: null, and keeps first duplicate article deterministically", () => {
    const older = parseLegalDocMl(
      buildDocXml({
        workEli: "https://www.ris.bund.de/eli/bund/bgbl-1/1949/s1",
        expressionEli: "https://www.ris.bund.de/eli/bund/bgbl-1/1949/s1/2025-01-01/1/deu",
        expressionDate: "2025-01-01",
        articlesXml: `
          <akn:article eId="art-unnumbered"><akn:num eId="nu">Ohne Nummer</akn:num><akn:heading eId="hu">Präambel</akn:heading></akn:article>
          <akn:article eId="art-z1"><akn:num eId="n1a">Art. 1</akn:num><akn:heading eId="h1a">Menschenwürde</akn:heading></akn:article>
          <akn:article eId="art-z1-dup"><akn:num eId="n1b">Art. 1</akn:num><akn:heading eId="h1b">Duplikat</akn:heading></akn:article>
        `,
      }),
    );
    const newer = parseLegalDocMl(
      buildDocXml({
        workEli: "https://www.ris.bund.de/eli/bund/bgbl-1/1949/s1",
        expressionEli: "https://www.ris.bund.de/eli/bund/bgbl-1/1949/s1/2026-01-01/1/deu",
        expressionDate: "2026-01-01",
        articlesXml: `
          <akn:article eId="art-z1"><akn:num eId="n1a">Art. 1</akn:num><akn:heading eId="h1a">Schutz der Menschenwürde</akn:heading></akn:article>
          <akn:article eId="art-z20a"><akn:num eId="n20a">Art. 20a</akn:num><akn:heading eId="h20a">Lebensgrundlagen</akn:heading></akn:article>
        `,
      }),
    );

    const diff = diffLegalDocMlVersions(older, newer);
    expect(diff.addedArticles).toEqual([{ number: "20a", eId: "art-z20a", heading: "Lebensgrundlagen" }]);
    expect(diff.removedArticles).toEqual([]);
    expect(diff.headingChanges).toEqual([
      { number: "1", eId: "art-z1", before: "Menschenwürde", after: "Schutz der Menschenwürde" },
    ]);
  });
});
