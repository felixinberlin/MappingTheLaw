// SPDX-License-Identifier: Apache-2.0
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGALDOCML_RIS_NAMESPACE } from "@mappingthelaw/legaldocml";
import { runEliPilot, runEliPilotCorpus } from "../scripts/eli-pilot.mjs";

const FIXTURE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}">
  <akn:act name="/akn/ontology/de/concept/documenttype/bund/regelungstext">
    <akn:meta eId="m"><akn:identification eId="i" source="x">
      <akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955"/></akn:FRBRWork>
      <akn:FRBRExpression eId="e"><akn:FRBRuri eId="eu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu"/><akn:FRBRdate date="2026-04-16" eId="ed" name="d"/></akn:FRBRExpression>
      <akn:FRBRManifestation eId="mf"><akn:FRBRuri eId="mfu" value="https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml"/></akn:FRBRManifestation>
    </akn:identification><akn:proprietary eId="p"><ris:m xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1"><ris:abkuerzung>SGB II</ris:abkuerzung></ris:m></akn:proprietary></akn:meta>
    <akn:body eId="b"><akn:article eId="art-z59"><akn:num eId="n">§ 59</akn:num><akn:heading eId="h">Meldepflicht</akn:heading></akn:article></akn:body>
  </akn:act>
</akn:akomaNtoso>`;

describe("scripts/eli-pilot.mjs", () => {
  it("resolves norms from a local XML file offline and computes its SHA-256", () => {
    const dir = mkdtempSync(join(tmpdir(), "mtl-eli-pilot-"));
    try {
      const xmlPath = join(dir, "sgb2.xml");
      const normsPath = join(dir, "norms.json");
      writeFileSync(xmlPath, FIXTURE_XML, "utf8");
      writeFileSync(
        normsPath,
        JSON.stringify([
          { key: "sgb2_59", fundstelle: "§ 59 SGB II" },
          { key: "sgb1_66", fundstelle: "§ 66 SGB I" },
        ]),
        "utf8",
      );
      const { xmlSha256, articleCount, report } = runEliPilot({ xmlPath, normsPath });
      expect(xmlSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(articleCount).toBe(1);
      expect(report.summary.exactParagraph).toBe(1);
      expect(report.summary.unresolved).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("resolves norms across all .xml files in a directory with runEliPilotCorpus", () => {
    const dir = mkdtempSync(join(tmpdir(), "mtl-eli-corpus-"));
    try {
      const grusigvXml = FIXTURE_XML
        .replace("2003/s2955", "2007/s2942")
        .replace("2003/s2955", "2007/s2942")
        .replace("2003/s2955", "2007/s2942")
        .replace("<ris:abkuerzung>SGB II</ris:abkuerzung>", '<ris:abkuerzung refersTo="interne-abkuerzung">AlgIIV 2008</ris:abkuerzung>')
        .replace('<akn:body eId="b"><akn:article eId="art-z59"><akn:num eId="n">§ 59</akn:num><akn:heading eId="h">Meldepflicht</akn:heading></akn:article></akn:body>',
          '<akn:preface eId="pf"><akn:longTitle eId="lt"><akn:p eId="lp"><akn:inline name="a" refersTo="amtliche-abkuerzung">GrusiGV</akn:inline></akn:p></akn:longTitle></akn:preface><akn:body eId="b"><akn:article eId="art-z3"><akn:num eId="n3">§ 3</akn:num><akn:heading eId="h3">Berechnung</akn:heading></akn:article></akn:body>');

      const normsPath = join(dir, "norms.json");
      writeFileSync(join(dir, "sgb2.xml"), FIXTURE_XML, "utf8");
      writeFileSync(join(dir, "grusigv.xml"), grusigvXml, "utf8");
      writeFileSync(
        normsPath,
        JSON.stringify([
          { key: "sgb2_59", fundstelle: "§ 59 SGB II" },
          { key: "grusigv_3", fundstelle: "§ 3 Abs. 2, 3, 4, 7 GrusiGV" },
          { key: "sgb1_66", fundstelle: "§ 66 SGB I" },
        ]),
        "utf8",
      );

      const { files, report } = runEliPilotCorpus({
        xmlDir: dir,
        normsPath,
        portalBase: "https://testphase.rechtsinformationen.bund.de",
      });
      expect(files.map((f) => f.file)).toEqual(["grusigv.xml", "sgb2.xml"]);
      expect(files.every((f) => /^[0-9a-f]{64}$/.test(f.sha256))).toBe(true);
      expect(report.resolvedTotal).toBe(2);
      expect(report.summary.exactParagraph).toBe(1);
      expect(report.summary.coarserMatch).toBe(1);
      expect(report.summary.unresolved).toBe(1);
      expect(report.unresolvedByPrefix).toEqual({ sgb1: 1 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
