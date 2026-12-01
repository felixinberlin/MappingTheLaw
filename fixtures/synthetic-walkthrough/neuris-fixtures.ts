// SPDX-License-Identifier: Apache-2.0
// Compact, offline synthetic NeuRIS fixtures modeled on official LegalDocML.de 1.9,
// Hydra JSON-LD collections, single-article HTML, and BSG /v1/rechtsprechung payloads.
// Zero network requests.

import { LEGALDOCML_RIS_NAMESPACE } from "@mappingthelaw/legaldocml";
import type { NeurisDecisionDetail } from "@mappingthelaw/neuris";

export const SYNTHETIC_SGB2_OLDER_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="attributsemantik-noch-undefiniert">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e">
          <akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2025-12-01/1/deu"/>
          <akn:FRBRdate date="2025-12-01" eId="ed" name="ausfertigung-aenderung"/>
        </akn:FRBRExpression>
        <akn:FRBRManifestation eId="mf">
          <akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2025-12-01/1/deu/2026-01-10/regelungstext-1.xml"/>
        </akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="p">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung>SGB 2</ris:abkuerzung>
          <ris:abkuerzung>SGB II</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="pf"><akn:longTitle eId="lt"><akn:p eId="lp"><akn:docTitle eId="dt">Sozialgesetzbuch (SGB) Zweites Buch (II)</akn:docTitle></akn:p></akn:longTitle></akn:preface>
    <akn:body eId="b">
      <akn:article eId="art-z11b">
        <akn:num eId="n11b">§ 11b</akn:num>
        <akn:heading eId="h11b">Absetzbeträge</akn:heading>
        <akn:paragraph eId="art-z11b_abs-z3"><akn:num eId="p11b3">(3)</akn:num><akn:content eId="c11b3"><akn:p eId="t11b3">Freibetrag Erwerbstätigkeit.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z15a">
        <akn:num eId="n15a">§ 15a</akn:num>
        <akn:heading eId="h15a">Schlichtungsverfahren</akn:heading>
        <akn:paragraph eId="art-z15a_abs-z1"><akn:num eId="p15a1">(1)</akn:num><akn:content eId="c15a1"><akn:p eId="t15a1">Schlichtung bei Unstimmigkeiten.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z22">
        <akn:num eId="n22">§ 22</akn:num>
        <akn:heading eId="h22">Bedarfe für Unterkunft und Heizung</akn:heading>
        <akn:paragraph eId="art-z22_abs-z1"><akn:num eId="p221">(1)</akn:num><akn:content eId="c221"><akn:p eId="t221">Bedarfe werden in Höhe der tatsächlichen Aufwendungen anerkannt.</akn:p></akn:content></akn:paragraph>
        <akn:paragraph eId="art-z22_abs-z2"><akn:num eId="p222">(2)</akn:num><akn:content eId="c222"><akn:p eId="t222">Instandhaltung und Reparatur.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z31">
        <akn:num eId="n31">§ 31</akn:num>
        <akn:heading eId="h31">Pflichtverletzungen</akn:heading>
        <akn:paragraph eId="art-z31_abs-z1"><akn:num eId="p311">(1)</akn:num><akn:content eId="c311"><akn:p eId="t311">Pflichtverletzung liegt vor bei Weigerung.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z59">
        <akn:num eId="n59">§ 59</akn:num>
        <akn:heading eId="h59">Meldepflicht</akn:heading>
        <akn:paragraph eId="art-z59_abs-z"><akn:num eId="p59"/><akn:content eId="c59"><akn:p eId="t59">Die Vorschriften über die allgemeine Meldepflicht gelten entsprechend.</akn:p></akn:content></akn:paragraph>
      </akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

export const SYNTHETIC_SGB2_NEWER_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="attributsemantik-noch-undefiniert">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e">
          <akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu"/>
          <akn:FRBRdate date="2026-04-16" eId="ed" name="ausfertigung-aenderung"/>
        </akn:FRBRExpression>
        <akn:FRBRManifestation eId="mf">
          <akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml"/>
        </akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="p">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung>SGB 2</ris:abkuerzung>
          <ris:abkuerzung>SGB II</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="pf"><akn:longTitle eId="lt"><akn:p eId="lp"><akn:docTitle eId="dt">Sozialgesetzbuch (SGB) Zweites Buch (II)</akn:docTitle></akn:p></akn:longTitle></akn:preface>
    <akn:body eId="b">
      <akn:article eId="art-z3a">
        <akn:num eId="n3a">§ 3a</akn:num>
        <akn:heading eId="h3a">Vorrang der Vermittlung</akn:heading>
        <akn:paragraph eId="art-z3a_abs-z1"><akn:num eId="p3a1">(1)</akn:num><akn:content eId="c3a1"><akn:p eId="t3a1">Vermittlung in Arbeit hat Vorrang.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z11b">
        <akn:num eId="n11b">§ 11b</akn:num>
        <akn:heading eId="h11b">Absetzbeträge</akn:heading>
        <akn:paragraph eId="art-z11b_abs-z3"><akn:num eId="p11b3">(3)</akn:num><akn:content eId="c11b3"><akn:p eId="t11b3">Freibetrag Erwerbstätigkeit.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z15a">
        <akn:num eId="n15a">§ 15a</akn:num>
        <akn:heading eId="h15a">Verpflichtung</akn:heading>
        <akn:paragraph eId="art-z15a_abs-z1"><akn:num eId="p15a1">(1)</akn:num><akn:content eId="c15a1"><akn:p eId="t15a1">Aufforderung zu Eigenbemühungen.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z22">
        <akn:num eId="n22">§ 22</akn:num>
        <akn:heading eId="h22">Bedarfe für Unterkunft und Heizung</akn:heading>
        <akn:paragraph eId="art-z22_abs-z1"><akn:num eId="p221">(1)</akn:num><akn:content eId="c221"><akn:p eId="t221">Bedarfe werden in Höhe der tatsächlichen Aufwendungen anerkannt.</akn:p></akn:content></akn:paragraph>
        <akn:paragraph eId="art-z22_abs-z2"><akn:num eId="p222">(2)</akn:num><akn:content eId="c222"><akn:p eId="t222">Instandhaltung und Reparatur.</akn:p></akn:content></akn:paragraph>
        <akn:paragraph eId="art-z22_abs-z3"><akn:num eId="p223">(3)</akn:num><akn:content eId="c223"><akn:p eId="t223">Rückzahlungen und Guthaben.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z31">
        <akn:num eId="n31">§ 31</akn:num>
        <akn:heading eId="h31">Pflichtverletzungen</akn:heading>
        <akn:paragraph eId="art-z31_abs-z1"><akn:num eId="p311">(1)</akn:num><akn:content eId="c311"><akn:p eId="t311">Pflichtverletzung liegt vor bei Weigerung.</akn:p></akn:content></akn:paragraph>
      </akn:article>
      <akn:article eId="art-z59">
        <akn:num eId="n59">§ 59</akn:num>
        <akn:heading eId="h59">Meldepflicht</akn:heading>
        <akn:paragraph eId="art-z59_abs-z"><akn:num eId="p59"/><akn:content eId="c59"><akn:p eId="t59">Die Vorschriften über die allgemeine Meldepflicht gelten entsprechend.</akn:p></akn:content></akn:paragraph>
      </akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

export const SYNTHETIC_GRUSIGV_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="attributsemantik-noch-undefiniert">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e">
          <akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu"/>
          <akn:FRBRdate date="2026-04-16" eId="ed" name="ausfertigung"/>
        </akn:FRBRExpression>
        <akn:FRBRManifestation eId="mf">
          <akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu/2026-07-14/regelungstext-1.xml"/>
        </akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="p">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung refersTo="interne-abkuerzung">AlgIIV 2008</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="pf">
      <akn:longTitle eId="lt"><akn:p eId="lp"><akn:docTitle eId="dt">Grundsicherungsgeld-Verordnung (<akn:inline name="attributsemantik-noch-undefiniert" refersTo="amtliche-abkuerzung">GrusiGV</akn:inline>)</akn:docTitle></akn:p></akn:longTitle>
    </akn:preface>
    <akn:body eId="b">
      <akn:article eId="art-z3">
        <akn:num eId="n3">§ 3</akn:num>
        <akn:heading eId="h3">Berechnung des Einkommens aus selbständiger Arbeit</akn:heading>
        <akn:paragraph eId="art-z3_abs-z2"><akn:num eId="p32">(2)</akn:num><akn:content eId="c32"><akn:p eId="t32">Betriebseinnahmen und Betriebsausgaben.</akn:p></akn:content></akn:paragraph>
      </akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

export const SYNTHETIC_SGG_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m">
      <akn:identification eId="i" source="attributsemantik-noch-undefiniert">
        <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239"/></akn:FRBRWork>
        <akn:FRBRExpression eId="e">
          <akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239/2026-01-01/1/deu"/>
          <akn:FRBRdate date="2026-01-01" eId="ed" name="ausfertigung"/>
        </akn:FRBRExpression>
        <akn:FRBRManifestation eId="mf">
          <akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/1953/s1239/2026-01-01/1/deu/2026-07-14/regelungstext-1.xml"/>
        </akn:FRBRManifestation>
      </akn:identification>
      <akn:proprietary eId="p">
        <ris:legalDocML.de_metadaten xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1">
          <ris:abkuerzung>SGG</ris:abkuerzung>
        </ris:legalDocML.de_metadaten>
      </akn:proprietary>
    </akn:meta>
    <akn:preface eId="pf"><akn:longTitle eId="lt"><akn:p eId="lp"><akn:docTitle eId="dt">Sozialgerichtsgesetz (SGG)</akn:docTitle></akn:p></akn:longTitle></akn:preface>
    <akn:body eId="b">
      <akn:article eId="art-z86b">
        <akn:num eId="n86b">§ 86b</akn:num>
        <akn:heading eId="h86b">Einstweiliger Rechtsschutz</akn:heading>
        <akn:paragraph eId="art-z86b_abs-z2"><akn:num eId="p86b2">(2)</akn:num><akn:content eId="c86b2"><akn:p eId="t86b2">Regelungsanordnung des Gerichts.</akn:p></akn:content></akn:paragraph>
      </akn:article>
    </akn:body>
  </akn:act>
</akn:akomaNtoso>`;

export const SYNTHETIC_HYDRA_LEGISLATION_PAYLOAD = {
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
          {
            encodingFormat: "application/xml",
            contentUrl: "/v1/legislation/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml",
          },
          {
            encodingFormat: "text/html",
            contentUrl: "/v1/legislation/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.html",
          },
        ],
      },
      textMatches: [{ location: "art-z22" }, { location: "art-z59" }],
    },
  ],
};

export const SYNTHETIC_HYDRA_DECISIONS_PAYLOAD = {
  member: [
    {
      item: {
        "@id": "/v1/rechtsprechung/KORESYN001",
        documentNumber: "KORESYN001",
        ecli: "ECLI:DE:BSG:2025:SYN001",
        headline: "Synthetischer Leitsatz zu Unterkunft und Mitwirkung",
        decisionDate: "2025-03-12",
        courtType: "BSG",
        judicialBody: "14. Senat",
        fileNumbers: ["B 14 AS 9001/25 SYN"],
        encoding: [
          { encodingFormat: "text/html", contentUrl: "/v1/rechtsprechung/KORESYN001.html" },
          { encodingFormat: "application/xml", contentUrl: "/v1/rechtsprechung/KORESYN001.xml" },
        ],
      },
    },
  ],
};

export const SYNTHETIC_ARTICLE_HTML = `
  <section id="art-z11b" class="akn-article">
    <h1><span class="akn-num">&sect; 11b</span> <span class="akn-heading">Absetzbetr&auml;ge</span></h1>
    <div id="art-z11b_abs-z3" class="akn-paragraph">
      <span class="akn-num">(3)</span> F&uuml;r erwerbst&auml;tige Leistungsberechtigte gilt der Freibetrag nach Ma&szlig;gabe der Stufenregelung.
    </div>
  </section>
`;

export const SYNTHETIC_BSG_DECISIONS: readonly NeurisDecisionDetail[] = [
  {
    dokumentNummer: "KORESYN001",
    ecli: "ECLI:DE:BSG:2025:SYN001",
    aktenzeichen: "B 14 AS 9001/25 SYN",
    datum: "2025-03-12",
    gericht: "BSG",
    spruchkoerper: "14. Senat",
    leitsatz: "Synthetischer Testleitsatz: Vor einer Versagung nach § 66 SGB I ist die Erforderlichkeit der Unterkunftsnachweise zu prüfen.",
    normenkette: ["SGB 2 § 22 Abs 1", "SGB 1 § 66 Abs 1"],
  },
  {
    dokumentNummer: "KORESYN002",
    ecli: "ECLI:DE:BSG:2025:SYN002",
    aktenzeichen: "B 4 AS 9002/25 SYN",
    datum: "2025-06-18",
    gericht: "BSG",
    spruchkoerper: "4. Senat",
    leitsatz: "Synthetischer Testleitsatz: Einstweiliger Rechtsschutz nach § 86b Abs. 2 SGG erfordert Glaubhaftmachung des Anordnungsgrundes.",
    normenkette: ["SGG § 86b Abs 2", "SGB 2 § 59"],
  },
];
