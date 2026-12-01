// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import releaseNorms from "../../../data/releases/0.1.0/norms.json" with { type: "json" };
import {
  assertAllowedNeurisOrigin,
  buildNeurisLegislationSearchUrl,
  buildNeurisRechtsprechungSearchUrl,
  extractNeurisDecisionHits,
  extractNeurisLegislationHits,
  linkNeurisDecisionsToNormKeys,
  MAX_NEURIS_HTML_BYTES,
  NEURIS_PROD_ORIGIN,
  NEURIS_TESTPHASE_ORIGIN,
  parseNeurisArticleHtml,
  parseNeurisNormenketteEntry,
  resolveAllowedNeurisUrl,
} from "../src/index.js";

describe("NeuRIS SSRF allowlist & URL builders", () => {
  it("accepts only official HTTPS NeuRIS origins and rejects HTTP, lookalike hosts, ports, and credentials", () => {
    expect(assertAllowedNeurisOrigin(NEURIS_TESTPHASE_ORIGIN).hostname).toBe("testphase.rechtsinformationen.bund.de");
    expect(assertAllowedNeurisOrigin(NEURIS_PROD_ORIGIN).hostname).toBe("rechtsinformationen.bund.de");

    expect(() => assertAllowedNeurisOrigin("http://testphase.rechtsinformationen.bund.de")).toThrow(/HTTPS/);
    expect(() => assertAllowedNeurisOrigin("https://evil.rechtsinformationen.bund.de.example.com")).toThrow(/allowlist/);
    expect(() => assertAllowedNeurisOrigin("https://sub.testphase.rechtsinformationen.bund.de")).toThrow(/allowlist/);
    expect(() => assertAllowedNeurisOrigin(`https://user:${"secret"}${"@"}rechtsinformationen.bund.de`)).toThrow(/credentials/);
    expect(() => assertAllowedNeurisOrigin("https://rechtsinformationen.bund.de:8443")).toThrow(/custom port/);
    expect(() => assertAllowedNeurisOrigin("not-a-url")).toThrow(/Invalid NeuRIS origin/);
  });

  it("never echoes secret tokens, credentials, or hostnames in thrown allowlist errors", () => {
    const token = "TOK_SECRET_9911";
    const cases = [
      `http://testphase.rechtsinformationen.bund.de/${token}`,
      `https://${token}.evil.example/${token}`,
      `https://u:${token}${"@"}rechtsinformationen.bund.de/${token}`,
      `https://rechtsinformationen.bund.de:9443/${token}`,
      `not a url ${token}`,
    ];
    for (const bad of cases) {
      let thrown: unknown;
      try {
        assertAllowedNeurisOrigin(bad);
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toBeInstanceOf(Error);
      const message = (thrown as Error).message;
      expect(message).not.toContain(token);
      expect(message).not.toContain("evil.example");
    }
  });

  it("rejects cross-origin and protocol-relative content URLs", () => {
    expect(resolveAllowedNeurisUrl("/v1/legislation/eli/bund/bgbl-1/2003/s2955.xml")).toBe(
      "https://testphase.rechtsinformationen.bund.de/v1/legislation/eli/bund/bgbl-1/2003/s2955.xml",
    );
    expect(resolveAllowedNeurisUrl("https://evil.example/payload.xml")).toBeNull();
    expect(resolveAllowedNeurisUrl("//evil.example/payload.xml")).toBeNull();
  });

  it("builds /v1/legislation and /v1/rechtsprechung search URLs (never /v1/case-law)", () => {
    const legUrl = buildNeurisLegislationSearchUrl("  SGB 2  ", { size: 250, pageIndex: -3, temporalCoverageFrom: "2026-01-01" });
    expect(legUrl).toBe(
      "https://testphase.rechtsinformationen.bund.de/v1/legislation?searchTerm=SGB+2&size=100&pageIndex=0&temporalCoverageFrom=2026-01-01",
    );

    const caseUrl = buildNeurisRechtsprechungSearchUrl("Unterkunft", {
      origin: NEURIS_PROD_ORIGIN,
      court: "BSG",
      size: 10,
      pageIndex: 1,
    });
    expect(caseUrl).toBe(
      "https://rechtsinformationen.bund.de/v1/rechtsprechung?searchTerm=Unterkunft&court=BSG&size=10&pageIndex=1",
    );
    expect(caseUrl).not.toContain("/v1/case-law");
  });
});

describe("NeuRIS Hydra extractors", () => {
  it("extracts legislation hits and drops unsafe off-origin encodings", () => {
    const payload = {
      member: [
        {
          item: {
            "@id": "/v1/legislation/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu",
            legislationIdentifier: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu",
            exampleOfWork: { legislationIdentifier: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955" },
            name: "Sozialgesetzbuch (SGB) Zweites Buch (II)",
            abbreviation: "SGB 2",
            legislationLegalForce: "InForce",
            encoding: [
              { encodingFormat: "application/xml", contentUrl: "/v1/legislation/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml" },
              { encodingFormat: "text/html", contentUrl: "https://evil.invalid/sgb2.html" },
              { encodingFormat: "application/zip", contentUrl: "/v1/legislation/sgb2.zip" },
            ],
          },
          textMatches: [{ location: "art-z22" }, { location: "art-z22" }, { location: "art-z59" }],
        },
      ],
    };

    const hits = extractNeurisLegislationHits(payload);
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({
      workEli: "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955",
      abbreviation: "SGB 2",
      xmlUrl: "https://testphase.rechtsinformationen.bund.de/v1/legislation/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml",
      htmlUrl: null,
      zipUrl: "https://testphase.rechtsinformationen.bund.de/v1/legislation/sgb2.zip",
      matchedArticleIds: ["art-z22", "art-z59"],
    });
  });

  it("extracts court decision hits from /v1/rechtsprechung payloads", () => {
    const payload = {
      member: [
        {
          item: {
            "@id": "/v1/rechtsprechung/KORE12345",
            documentNumber: "KORE12345",
            ecli: "ECLI:DE:BSG:2025:120325B14AS1224R0",
            headline: "Bedarfe für Unterkunft & Heizung",
            decisionDate: "2025-03-12",
            courtType: "BSG",
            judicialBody: "14. Senat",
            fileNumbers: ["B 14 AS 12/24 R"],
            encoding: [
              { encodingFormat: "text/html", contentUrl: "/v1/rechtsprechung/KORE12345.html" },
              { encodingFormat: "application/xml", contentUrl: "/v1/rechtsprechung/KORE12345.xml" },
            ],
          },
        },
      ],
    };

    const hits = extractNeurisDecisionHits(payload);
    expect(hits).toEqual([
      {
        id: "/v1/rechtsprechung/KORE12345",
        dokumentNummer: "KORE12345",
        ecli: "ECLI:DE:BSG:2025:120325B14AS1224R0",
        headline: "Bedarfe für Unterkunft & Heizung",
        decisionDate: "2025-03-12",
        courtType: "BSG",
        judicialBody: "14. Senat",
        fileNumbers: ["B 14 AS 12/24 R"],
        htmlUrl: "https://testphase.rechtsinformationen.bund.de/v1/rechtsprechung/KORE12345.html",
        xmlUrl: "https://testphase.rechtsinformationen.bund.de/v1/rechtsprechung/KORE12345.xml",
      },
    ]);
  });
});

describe("parseNeurisArticleHtml", () => {
  it("strips script/style blocks, decodes German entities, and extracts article & Absatz text without raw HTML", () => {
    const html = `
      <html>
        <head><style>.hidden{display:none}</style><script>alert("xss")</script></head>
        <body>
          <section id="art-z11b" class="akn-article">
            <h1><span class="akn-num">&sect; 11b</span> <span class="akn-heading">Absetzbetr&auml;ge</span></h1>
            <div id="art-z11b_abs-z1" class="akn-paragraph"><span class="akn-num">(1)</span> Vom Einkommen sind abzusetzen&nbsp;&hellip;<script>evil()</script></div>
            <div id="art-z11b_abs-z3" class="akn-paragraph"><span class="akn-num">(3)</span> F&uuml;r Erwerbst&auml;tige gilt Ma&szlig;gabe &amp; Satz 2.</div>
          </section>
        </body>
      </html>`;

    const parsed = parseNeurisArticleHtml(html);
    expect(parsed.articleId).toBe("art-z11b");
    expect(parsed.numText).toBe("§ 11b");
    expect(parsed.heading).toBe("Absetzbeträge");
    expect(parsed.paragraphs).toEqual([
      { id: "art-z11b_abs-z1", num: "1", text: "(1) Vom Einkommen sind abzusetzen …" },
      { id: "art-z11b_abs-z3", num: "3", text: "(3) Für Erwerbstätige gilt Maßgabe & Satz 2." },
    ]);
    expect(parsed.text).not.toContain("alert");
    expect(parsed.text).not.toContain("display:none");
    expect(parsed.text).not.toContain("<section");
  });

  it("strips mixed-case, unclosed script/style payloads, event attributes, and decodes German quotes", () => {
    const hostile = `
      <section id="art-z9" class="akn-article">
        <StYlE>.a{color:red}</StYlE>
        <h1><span class="akn-num">Art. 9</span> <span class="akn-heading">&bdquo;Test&ldquo; &amp; &laquo;Mehr&raquo;</span></h1>
        <p onclick="alert(1)"><img src=x onerror="alert(2)">Satz eins &hellip; <ScRiPt>evil()</ScRiPt></p>
        <p>Satz zwei</p>
        <SCRIPT>unclosed_tail_payload()`;
    const parsed = parseNeurisArticleHtml(hostile);
    expect(parsed.heading).toBe("„Test“ & «Mehr»");
    expect(parsed.paragraphs).toEqual([
      { id: null, num: null, text: "Satz eins …" },
      { id: null, num: null, text: "Satz zwei" },
    ]);
    expect(parsed.text).not.toMatch(/alert|evil|unclosed_tail_payload|color:red|onerror|onclick/i);
  });

  it("rejects empty or byte-oversized UTF-8 HTML payloads", () => {
    expect(() => parseNeurisArticleHtml("   ")).toThrow(/empty/);
    expect(() => parseNeurisArticleHtml("a".repeat(MAX_NEURIS_HTML_BYTES + 1))).toThrow(/maximum size/);
    // Multi-byte UTF-8 ("§" is 2 bytes): under code-unit limit, over byte limit.
    expect(() => parseNeurisArticleHtml("§".repeat(MAX_NEURIS_HTML_BYTES / 2 + 1))).toThrow(/maximum size/);
  });
});

describe("parseNeurisNormenketteEntry & linkNeurisDecisionsToNormKeys", () => {
  it("normalizes Roman and Arabic SGB numbers, WoGG editions, and GG Art. citations", () => {
    expect(parseNeurisNormenketteEntry("SGB 2 § 22 Abs 1 S 4")?.candidateKeys).toEqual([
      "sgb2_22_1",
      "sgb2_221",
      "sgb2_22",
      "sgb222",
    ]);
    expect(parseNeurisNormenketteEntry("SGB X § 50 Abs. 1")?.candidateKeys).toContain("sgb10_50_1");
    expect(parseNeurisNormenketteEntry("SGG § 86b Abs 2")?.candidateKeys).toContain("sgg86b");
    expect(parseNeurisNormenketteEntry("WoGG 2 § 1")?.candidateKeys).toContain("wogg_1");
    expect(parseNeurisNormenketteEntry("GG Art. 1 Abs. 1")?.candidateKeys).toContain("gg_1_1");
    expect(parseNeurisNormenketteEntry("GG Artikel 20 Abs. 1")?.candidateKeys).toContain("gg_20_1");
    expect(parseNeurisNormenketteEntry("")).toBeNull();
    expect(parseNeurisNormenketteEntry("   ")).toBeNull();
    expect(parseNeurisNormenketteEntry("SGB II § 22 äöü")?.candidateKeys).toContain("sgb2_22");
    expect(parseNeurisNormenketteEntry("unparseable text")).toBeNull();
  });

  it("deterministically links BSG decisions to known release norm keys without fuzzy heuristics", () => {
    const knownKeys = new Set((releaseNorms as { key: string }[]).map((n) => n.key));
    const links = linkNeurisDecisionsToNormKeys(
      [
        {
          dokumentNummer: "BSG-002",
          ecli: "ECLI:DE:BSG:2025:002",
          aktenzeichen: "B 14 AS 2/25 R",
          datum: "2025-05-01",
          gericht: "BSG",
          spruchkoerper: "14. Senat",
          leitsatz: "Leitsatz 2",
          normenkette: ["SGG § 86b Abs 2", "SGB 2 § 59"],
        },
        {
          dokumentNummer: "BSG-001",
          ecli: "ECLI:DE:BSG:2025:001",
          aktenzeichen: "B 4 AS 1/25 R",
          datum: "2025-04-01",
          gericht: "BSG",
          spruchkoerper: "4. Senat",
          leitsatz: "Leitsatz 1",
          normenkette: ["SGB 1 § 66 Abs 1", "Unbekanntes Gesetz § 999"],
        },
      ],
      knownKeys,
    );

    expect(links.map((l) => l.dokumentNummer)).toEqual(["BSG-001", "BSG-002"]);
    expect(links[0]!.matchedNormKeys).toEqual(["sgb1_66"]);
    expect(links[1]!.matchedNormKeys).toEqual(["sgb2_59", "sgg86b", "sgg_86b"]);
  });
});
