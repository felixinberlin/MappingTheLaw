// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseGiiLaw } from "../packages/gii/dist/index.js";
import { checkQuote, resolveCitation } from "../scripts/lib/statutes.mjs";

const law = parseGiiLaw(`<dokumente>
  <norm><metadaten><jurabk>SGB 1</jurabk></metadaten></norm>
  <norm><metadaten><enbez>§ 1</enbez></metadaten><textdaten><text><Content>
    <P>Der Teig wird gerührt. Die Pfanne wird erhitzt.</P>
  </Content></text></textdaten></norm>
  <norm><metadaten><enbez>§ 2</enbez></metadaten><textdaten><text><Content>
    <P>(1) Es braucht <DL><DT>1.</DT><DD>eine große Pfanne,</DD><DT>2.</DT><DD>einen Holzlöffel.</DD></DL></P>
  </Content></text></textdaten></norm>
</dokumente>`);
const laws = new Map([["SGB I", { law, source: { slug: "sgb_1" } }]]);

describe("statute quote locations", () => {
  it("uses sentence numbers in a provision with unnumbered text", () => {
    expect(checkQuote(laws, "§ 1 Satz 2 SGB I", "Die Pfanne wird erhitzt."))
      .toMatchObject({ ok: true, matchedAddresses: [{ law: "SGB I", paragraph: "1", satz: "2" }] });
    expect(resolveCitation(laws, "§ 1 Satz 3 SGB I")).toMatchObject([{ status: "missing_satz" }]);
  });

  it("reports the containing provision when the quote is outside the named sentence", () => {
    const result = checkQuote(laws, "§ 1 Satz 1 SGB I", "Die Pfanne wird erhitzt.");
    expect(result.matchedAddresses).toEqual([{ law: "SGB I", paragraph: "1" }]);
  });

  it("reports the containing sentence for a quote matched within a list", () => {
    const result = checkQuote(laws, "§ 2 Abs. 1 Satz 1 Nr. 1 SGB I", "eine große Pfanne");
    expect(result.matchedAddresses).toEqual([{ law: "SGB I", paragraph: "2", absatz: "1", satz: "1" }]);
  });
});
