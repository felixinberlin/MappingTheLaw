// SPDX-License-Identifier: Apache-2.0
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasRisNamespace, LEGALDOCML_RIS_NAMESPACE, MAX_LEGALDOCML_BYTES, parseLegalDocMl } from "../src/parser.js";

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="meta-n1">
      <akn:identification eId="meta-n1_ident-n1" source="attributsemantik-noch-undefiniert">
        <akn:FRBRWork eId="meta-n1_ident-n1_frbrwork-n1">
          <akn:FRBRuri eId="w1" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955"/>
          <akn:FRBRdate date="2003-12-24" eId="w2" name="verkuendungsdatum"/>
        </akn:FRBRWork>
        <akn:FRBRExpression eId="meta-n1_ident-n1_frbrexpression-n1">
          <akn:FRBRuri eId="e1" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu"/>
          <akn:FRBRdate date="2026-04-16" eId="e2" name="ausfertigung-aenderung"/>
          <akn:FRBRlanguage eId="e3" language="deu"/>
          <akn:FRBRversionNumber eId="e4" value="2"/>
        </akn:FRBRExpression>
        <akn:FRBRManifestation eId="meta-n1_ident-n1_frbrmanifestation-n1">
          <akn:FRBRuri eId="m1" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml"/>
          <akn:FRBRdate date="2026-07-14" eId="m2" name="generierung"/>
        </akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="meta-n1_proprietary-n1">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung>SGB 2</ris:abkuerzung>
          <ris:abkuerzung>SGB II</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="einleitung-n1">
      <akn:longTitle eId="l1"><akn:p eId="p1"><akn:docTitle eId="d1">Sozialgesetzbuch (SGB) Zweites Buch (II)</akn:docTitle></akn:p></akn:longTitle>
    </akn:preface>
    <akn:body eId="hauptteil-n1">
      <akn:article eId="art-z16b">
        <akn:num eId="art-z16b_bezeichnung-n1">§ 16b</akn:num>
        <akn:heading eId="art-z16b_ueberschrift-n1">Einstiegsgeld</akn:heading>
        <akn:paragraph eId="art-z16b_abs-z1"><akn:num eId="p1n">(1)</akn:num><akn:content eId="p1c"><akn:p eId="p1t">Text 1</akn:p></akn:content></akn:paragraph>
        <akn:paragraph eId="art-z16b_abs-z2"><akn:num eId="p2n">(2)</akn:num><akn:content eId="p2c"><akn:p eId="p2t">Text 2</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z22">
        <akn:num eId="art-z22_bezeichnung-n1">§ 22</akn:num>
        <akn:heading eId="art-z22_ueberschrift-n1">Bedarfe für Unterkunft &amp; Heizung</akn:heading>
        <akn:paragraph eId="art-z22_abs-z1"><akn:num eId="a22p1n">(1)</akn:num><akn:content eId="a22p1c"><akn:p eId="a22p1t">Text</akn:p></akn:content></akn:paragraph>
        <akn:paragraph eId="art-z22_abs-z1a"><akn:num eId="a22p1an">(1a)</akn:num><akn:content eId="a22p1ac"><akn:p eId="a22p1at">Text</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z59">
        <akn:num eId="art-z59_bezeichnung-n1">§ 59</akn:num>
        <akn:heading eId="art-z59_ueberschrift-n1">Meldepflicht</akn:heading>
        <akn:paragraph eId="art-z59_abs-z"><akn:num eId="a59pn"/><akn:content eId="a59pc"><akn:p eId="a59pt">Text</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z84">
        <akn:num eId="art-z84_bezeichnung-n1">§ 84</akn:num>
        <akn:heading eId="art-z84_ueberschrift-n1">(weggefallen)</akn:heading>
        <akn:paragraph eId="art-z84_abs-z"><akn:num eId="a84pn"/><akn:content eId="a84pc"><akn:p eId="a84pt"/></akn:content></akn:paragraph>
      </akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

describe("parseLegalDocMl", () => {
  it("extracts Work/Expression/Manifestation ELIs, abbreviations, articles, and paragraphs", () => {
    const doc = parseLegalDocMl(SAMPLE_XML);
    expect(doc.workEli).toBe("https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955");
    expect(doc.expressionEli).toBe("https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu");
    expect(doc.expressionDate).toBe("2026-04-16");
    expect(doc.expressionVersion).toBe("2");
    expect(doc.manifestationEli).toBe(
      "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml",
    );
    expect(doc.abbreviations).toEqual(["SGB 2", "SGB II"]);
    expect(doc.articles).toHaveLength(4);
    expect(doc.articles[0]).toEqual({
      eId: "art-z16b",
      numText: "§ 16b",
      number: "16b",
      heading: "Einstiegsgeld",
      repealed: false,
      text: "§ 16b Einstiegsgeld (1) Text 1 (2) Text 2",
      paragraphs: [
        { eId: "art-z16b_abs-z1", numText: "(1)", number: "1", text: "(1) Text 1" },
        { eId: "art-z16b_abs-z2", numText: "(2)", number: "2", text: "(2) Text 2" },
      ],
    });
    expect(doc.articles[1]!.heading).toBe("Bedarfe für Unterkunft & Heizung");
    expect(doc.articles[1]!.paragraphs.map((p) => p.number)).toEqual(["1", "1a"]);
    expect(doc.articles[2]!.paragraphs).toEqual([{ eId: "art-z59_abs-z", numText: "", number: null, text: "Text" }]);
    expect(doc.articles[3]!.repealed).toBe(true);
  });

  it("keeps list items, sentence markers and entities apart in the text", () => {
    const xml = SAMPLE_XML.replace(
      '<akn:p eId="p1t">Text 1</akn:p>',
      '<akn:blockList eId="b"><akn:listIntroduction eId="li">Erster Satz.<akn:marker eId="m"/>Wer</akn:listIntroduction>' +
        '<akn:item eId="i1"><akn:num eId="n1">1.</akn:num><akn:p eId="t1">A &amp; B oder</akn:p></akn:item>' +
        '<akn:item eId="i2"><akn:num eId="n2">2.</akn:num><akn:p eId="t2">C</akn:p></akn:item></akn:blockList>',
    );
    const article = parseLegalDocMl(xml).articles[0]!;
    expect(article.paragraphs[0]!.text).toBe("(1) Erster Satz. Wer 1. A & B oder 2. C");
    expect(article.paragraphs[1]!.text).toBe("(2) Text 2");
    expect(article.text).toBe("§ 16b Einstiegsgeld (1) Erster Satz. Wer 1. A & B oder 2. C (2) Text 2");
  });

  it("rejects empty, oversized, DTD/ENTITY, prototype 1.7 namespaces, and missing FRBR metadata without echoing XML", () => {
    expect(() => parseLegalDocMl("   ")).toThrow(/must not be empty/);
    expect(() => parseLegalDocMl("x".repeat(MAX_LEGALDOCML_BYTES + 1))).toThrow(/maximum size limit/);

    const xxe = `<!DOCTYPE foo [<!ENTITY secret "SECRET_TOKEN_XYZ">]>${SAMPLE_XML}`;
    let xxeMessage = "";
    try {
      parseLegalDocMl(xxe);
    } catch (error) {
      xxeMessage = (error as Error).message;
    }
    expect(xxeMessage).toMatch(/DTD or entity/);
    expect(xxeMessage).not.toContain("SECRET_TOKEN_XYZ");

    const proto17 = SAMPLE_XML.replace(LEGALDOCML_RIS_NAMESPACE, "http://Inhalt.LegalDocML.de/1.7/");
    expect(() => parseLegalDocMl(proto17)).toThrow(/Unsupported LegalDocML namespace/);

    const missingExpr = SAMPLE_XML.replace(/<akn:FRBRExpression[\s\S]*?<\/akn:FRBRExpression>/, "");
    expect(() => parseLegalDocMl(missingExpr)).toThrow(/Missing FRBRWork or FRBRExpression/);
  });
});

describe("in a browser", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("gives the same result without Node's Buffer", () => {
    const expected = parseLegalDocMl(SAMPLE_XML);
    vi.stubGlobal("Buffer", undefined);
    expect(parseLegalDocMl(SAMPLE_XML)).toEqual(expected);
    expect(hasRisNamespace(SAMPLE_XML)).toBe(true);
  });

  it("counts bytes, not characters", () => {
    const fill = (text: string, bytes: number) => SAMPLE_XML + text.repeat(Math.ceil(bytes / new TextEncoder().encode(text).byteLength));
    const room = MAX_LEGALDOCML_BYTES - new TextEncoder().encode(SAMPLE_XML).byteLength;
    expect(hasRisNamespace(SAMPLE_XML + " ".repeat(room))).toBe(true);
    expect(hasRisNamespace(SAMPLE_XML + " ".repeat(room + 1))).toBe(false);
    for (const text of ["ä", "😀"]) {
      const xml = fill(text, room + 4);
      expect(xml.length).toBeLessThan(MAX_LEGALDOCML_BYTES);
      expect(hasRisNamespace(xml)).toBe(false);
      expect(() => parseLegalDocMl(xml)).toThrow("maximum size");
    }
  });
});

describe("hasRisNamespace", () => {
  it.each([
    ["empty text", ""],
    ["something else", "<html></html>"],
    ["OASIS Akoma Ntoso", '<akomaNtoso xmlns="http://docs.oasis-open.org/legaldocml/ns/akn/3.0"><doc/></akomaNtoso>'],
    ["a file with a DTD", `<!DOCTYPE x>${SAMPLE_XML}`],
    ["the namespace only in a text", `<akomaNtoso><p>${LEGALDOCML_RIS_NAMESPACE}</p></akomaNtoso>`],
    ["no text at all", undefined as unknown as string],
  ])("rejects %s without throwing, like the parser", (_, xml) => {
    expect(hasRisNamespace(xml)).toBe(false);
    expect(() => parseLegalDocMl(xml)).toThrow();
  });

  it("does not promise that the parser can read the rest", () => {
    const xml = `<akomaNtoso xmlns="${LEGALDOCML_RIS_NAMESPACE}"><act/></akomaNtoso>`;
    expect(hasRisNamespace(xml)).toBe(true);
    expect(() => parseLegalDocMl(xml)).toThrow("identification");
  });
});

describe("skipped elements", () => {
  it("counts articles and paragraphs without an eId", () => {
    expect(parseLegalDocMl(SAMPLE_XML).skipped).toEqual({ articles: 0, paragraphs: 0 });
    const xml = SAMPLE_XML
      .replace('<akn:article eId="art-z22">', "<akn:article>")
      .replace('<akn:paragraph eId="art-z16b_abs-z2">', "<akn:paragraph>");
    const doc = parseLegalDocMl(xml);
    // The two paragraphs inside the skipped article are not counted.
    expect(doc.skipped).toEqual({ articles: 1, paragraphs: 1 });
    expect(doc.articles.map((article) => article.eId)).toEqual(["art-z16b", "art-z59", "art-z84"]);
    expect(doc.articles[0]!.paragraphs).toHaveLength(1);
  });
});

describe("official abbreviations and Art. headings", () => {
  it("merges inline amtliche-abkuerzung entries with metadata abbreviations and deduplicates", () => {
    const grusigvXml = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="x">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e"><akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu"/><akn:FRBRdate date="2026-04-16" eId="ed" name="ausfertigung"/></akn:FRBRExpression>
        <akn:FRBRManifestation eId="mf"><akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu/2026-07-14/regelungstext-1.xml"/></akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="p">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung refersTo="interne-abkuerzung">AlgIIV 2008</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="p1">
      <akn:longTitle eId="l1"><akn:p eId="tp1"><akn:docTitle eId="d1">Grundsicherungsgeld-Verordnung (<akn:inline name="attributsemantik-noch-undefiniert" refersTo="amtliche-abkuerzung">GrusiGV</akn:inline>)</akn:docTitle> (<akn:inline name="other" refersTo="amtliche-abkuerzung">GrusiGV</akn:inline>) (<akn:inline name="other" refersTo="kurzbezeichnung">Ignoriert</akn:inline>)</akn:p></akn:longTitle>
    </akn:preface>
    <akn:body eId="b">
      <akn:article eId="art-z3"><akn:num eId="n3">§ 3</akn:num><akn:heading eId="h3">Berechnung</akn:heading></akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

    const doc = parseLegalDocMl(grusigvXml);
    expect(doc.abbreviations).toEqual(["AlgIIV 2008", "GrusiGV"]);
  });

  it("extracts article numbers for Art., Art, and Artikel forms", () => {
    const artXml = SAMPLE_XML.replace(
      /<akn:body eId="hauptteil-n1">[\s\S]*?<\/akn:body>/,
      `<akn:body eId="hauptteil-n1">
        <akn:article eId="art-z1"><akn:num eId="n1">Art. 1</akn:num><akn:heading eId="h1">Würde</akn:heading></akn:article>
        <akn:article eId="art-z20a"><akn:num eId="n20a">Art 20a</akn:num><akn:heading eId="h20a">Umwelt</akn:heading></akn:article>
        <akn:article eId="art-z3"><akn:num eId="n3">Artikel 3</akn:num><akn:heading eId="h3">Gleichheit</akn:heading></akn:article>
      </akn:body>`,
    );
    const doc = parseLegalDocMl(artXml);
    expect(doc.articles.map((article) => article.number)).toEqual(["1", "20a", "3"]);
  });
});
