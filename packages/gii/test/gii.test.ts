// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { containsQuote, findAbsatz, findNorm, GII_DTD, parseGiiLaw, splitSentences } from "../src/index.js";

// Synthetic law in the official structure; the wording is made up.
const XML = `<?xml version="1.0" encoding="UTF-8" ?><!DOCTYPE dokumente SYSTEM "${GII_DTD}">
<dokumente builddate="20261028220010" doknr="BJNR000000000"><norm builddate="20261028220010" doknr="BJNR000000000"><metadaten><jurabk>TestG</jurabk><langue>Testgesetz über Pfannkuchen</langue><standangabe checked="ja"><standtyp>Stand</standtyp><standkommentar>zuletzt geändert durch Art. 1 G v. 1.1.2026 I Nr. 1</standkommentar></standangabe></metadaten><textdaten><fussnoten/></textdaten></norm>
<norm doknr="x1"><metadaten><jurabk>TestG</jurabk><enbez>Inhaltsübersicht</enbez></metadaten><textdaten><text format="XML"><TOC/></text></textdaten></norm>
<norm doknr="x2"><metadaten><jurabk>TestG</jurabk><enbez>§ 7</enbez><titel format="XML">Pfann&shy;kuchen</titel></metadaten><textdaten><text format="XML"><Content><P>(1) Pfannkuchen erhalten Personen, die <DL Type="arabic"><DT>1.</DT><DD><LA>das 15. Lebensjahr vollendet haben,</LA></DD><DT>2.</DT><DD><LA>hungrig sind.</LA></DD></DL>Ausgenommen sind Personen nach Abs. 2 Nr. 1. Satz 2 gilt nicht am Sonntag.</P><P>(1a) Zucker ist erlaubt.</P><P>(2) Sirup bleibt unberührt.</P></Content></text></textdaten></norm>
<norm doknr="x3"><metadaten><jurabk>TestG</jurabk><enbez>§ 8</enbez><titel format="XML">(weggefallen)</titel></metadaten><textdaten><text format="XML"><Content><P>-</P></Content></text></textdaten></norm>
<norm doknr="x4"><metadaten><jurabk>TestG</jurabk><enbez>§ 9</enbez></metadaten><textdaten><text format="XML"><Content><P>Ein einziger Satz ohne Absatz.</P></Content></text></textdaten></norm>
</dokumente>`;

describe("parseGiiLaw", () => {
  const law = parseGiiLaw(XML);

  it("reads the law's metadata", () => {
    expect(law.abbreviation).toBe("TestG");
    expect(law.title).toBe("Testgesetz über Pfannkuchen");
    expect(law.buildDate).toBe("2026-10-28");
    expect(law.status).toEqual(["Stand: zuletzt geändert durch Art. 1 G v. 1.1.2026 I Nr. 1"]);
    expect(law.norms.map((n) => n.designation)).toEqual(["§ 7", "§ 8", "§ 9"]);
  });

  it("splits paragraphs into Absätze and sentences", () => {
    const norm = findNorm(law, "7")!;
    expect(norm.title).toBe("Pfannkuchen");
    expect(norm.absaetze.map((a) => a.number)).toEqual(["1", "1a", "2"]);
    expect(findAbsatz(norm, "1")!.sentences).toEqual([
      "Pfannkuchen erhalten Personen, die 1. das 15. Lebensjahr vollendet haben, 2. hungrig sind.",
      "Ausgenommen sind Personen nach Abs. 2 Nr. 1.",
      "Satz 2 gilt nicht am Sonntag.",
    ]);
  });

  it("starts a sentence at a provision, and can still count as before 22.12.2026", () => {
    const text = "(1) Leistungen erhalten Personen nach § 7. § 8 Absatz 2 ist nicht anzuwenden. §§ 3 und 4 gelten nach Abs. 2 Nr. 1. Der Zeitraum ist zu verkürzen.";
    expect(splitSentences(text)).toEqual([
      "Leistungen erhalten Personen nach § 7.", "§ 8 Absatz 2 ist nicht anzuwenden.", "§§ 3 und 4 gelten nach Abs. 2 Nr. 1.", "Der Zeitraum ist zu verkürzen.",
    ]);
    expect(splitSentences(text, { provisionStarts: false })).toHaveLength(2);
  });

  it("marks repealed provisions and unnumbered texts", () => {
    expect(findNorm(law, "8")!.repealed).toBe(true);
    const single = findNorm(law, "9")!;
    expect(single.repealed).toBe(false);
    expect(findAbsatz(single, null)!.sentences).toEqual(["Ein einziger Satz ohne Absatz."]);
  });

  it("rejects other declarations and empty input", () => {
    expect(() => parseGiiLaw("")).toThrow(/Empty/);
    expect(() => parseGiiLaw(XML.replace("<dokumente", '<!ENTITY x "y"><dokumente'))).toThrow(/declaration/);
    expect(() => parseGiiLaw("<dokumente></dokumente>")).toThrow(/no <norm>/);
  });
});

describe("splitSentences", () => {
  it("does not split after numbers and abbreviations", () => {
    expect(splitSentences("(3) Nach § 2 Abs. 1 S. 2 gilt das. Am 1. Januar endet es.")).toEqual([
      "Nach § 2 Abs. 1 S. 2 gilt das.",
      "Am 1. Januar endet es.",
    ]);
  });
});

describe("containsQuote", () => {
  const wording = "Bedarfe für Unterkunft und Heizung werden in Höhe der tatsächlichen Aufwendungen anerkannt, soweit diese angemessen sind.";
  it("finds exact passages despite spacing and quote marks", () => {
    expect(containsQuote(wording, "in Höhe der  tatsächlichen Aufwendungen anerkannt")).toBe(true);
    expect(containsQuote(wording, "Bedarfe für Unterkunft […] soweit diese angemessen sind")).toBe(true);
  });
  it("rejects changed wording, wrong order and short fragments", () => {
    expect(containsQuote(wording, "in Höhe der angemessenen Aufwendungen anerkannt")).toBe(false);
    expect(containsQuote(wording, "soweit diese angemessen sind […] Bedarfe für Unterkunft")).toBe(false);
    expect(containsQuote(wording, "Heizung")).toBe(false);
  });
});
