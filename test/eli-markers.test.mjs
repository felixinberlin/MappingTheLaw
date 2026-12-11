// SPDX-License-Identifier: Apache-2.0
// The ELI markers command on synthetic files: invented wording, no real release changed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { LEGALDOCML_RIS_NAMESPACE } from "@mappingthelaw/legaldocml";
import { eliMarkersForRelease } from "../scripts/eli-markers.mjs";
import { createValidators } from "../scripts/schema-validator.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = join(ROOT, "scripts", "eli-markers.mjs");
const WORK = "https://www.ris.bund.de/eli/bund/bgbl-1/2003/s2955";
const XML = `<akn:akomaNtoso xmlns:akn="${LEGALDOCML_RIS_NAMESPACE}"><akn:act name="x"><akn:meta eId="m"><akn:identification eId="i" source="x">
<akn:FRBRWork eId="w"><akn:FRBRuri eId="wu" value="${WORK}"/></akn:FRBRWork>
<akn:FRBRExpression eId="e"><akn:FRBRuri eId="eu" value="${WORK}/2026-04-16/2/deu"/></akn:FRBRExpression>
</akn:identification><akn:proprietary eId="p"><ris:m xmlns:ris="http://rechtsinformationen.bund.de/schema/norm-metadata/0.1"><ris:abkuerzung>SGB II</ris:abkuerzung></ris:m></akn:proprietary></akn:meta>
<akn:body eId="b"><akn:article eId="art-z59"><akn:num eId="n">§ 59</akn:num><akn:heading eId="h">Erfunden</akn:heading>
<akn:paragraph eId="art-z59_abs-z1"><akn:num eId="pn">(1)</akn:num><akn:content eId="c"><akn:p eId="t">Ein erfundener Satz für den Test.</akn:p></akn:content></akn:paragraph>
</akn:article></akn:body></akn:act></akn:akomaNtoso>`;

const dir = mkdtempSync(join(tmpdir(), "mtl-eli-markers-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const release = join(dir, "release");
const xmlDir = join(dir, "xml");
mkdirSync(release);
mkdirSync(xmlDir);
writeFileSync(join(release, "manifest.json"), JSON.stringify({ release: "0.3.0" }));
writeFileSync(join(release, "norms.json"), JSON.stringify([
  { key: "sgb2_59", fundstelle: "§ 59 SGB II", url: null, quellenstand: null, quote: "Ein erfundener Satz für den Test.", eli: "unresolved" },
  { key: "sgb1_66", fundstelle: "§ 66 SGB I", url: null, quellenstand: null, eli: "unresolved" },
]));
writeFileSync(join(xmlDir, "sgb2.xml"), XML);

const run = (args) => {
  try {
    return { code: 0, output: execFileSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", stdio: "pipe" }) };
  } catch (error) {
    return { code: error.status, output: `${error.stdout}${error.stderr}` };
  }
};

describe("scripts/eli-markers.mjs", () => {
  it("writes markers that match their schema, with the file's checksum and the quote check", () => {
    const markers = eliMarkersForRelease(release, xmlDir);
    expect(createValidators(join(ROOT, "schemas"))("eli-markers")(markers)).toBe(true);
    expect(markers.sources[0].sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(markers.markers.map((m) => [m.key, m.status, m.quote])).toEqual([
      ["sgb1_66", "unresolved", "not_checked"],
      ["sgb2_59", "exact_paragraph", "found"],
    ]);
  });

  it("never changes the release", () => {
    const before = readFileSync(join(release, "norms.json"), "utf8");
    const out = join(dir, "markers.json");
    expect(run(["--release", release, "--xml-dir", xmlDir, "--out", out]).code).toBe(0);
    expect(JSON.parse(readFileSync(out, "utf8")).summary.quoteFound).toBe(1);
    expect(readFileSync(join(release, "norms.json"), "utf8")).toBe(before);
  });

  it("refuses to write into data/releases", () => {
    const target = join(ROOT, "data", "releases", "0.2.0", "eli-markers.json");
    const result = run(["--release", release, "--xml-dir", xmlDir, "--out", target]);
    expect(result.code).toBe(2);
    expect(result.output).toContain("must not be written into data/releases");
    expect(existsSync(target)).toBe(false);
  });

  it("refuses a file that is not RIS LegalDocML.de, and an empty folder", () => {
    const bad = join(dir, "bad");
    mkdirSync(bad);
    expect(() => eliMarkersForRelease(release, bad)).toThrow("no .xml files");
    writeFileSync(join(bad, "other.xml"), "<akn:akomaNtoso xmlns:akn=\"http://example.org/other\"/>");
    expect(() => eliMarkersForRelease(release, bad)).toThrow("other.xml is not a RIS LegalDocML.de file");
  });
});
