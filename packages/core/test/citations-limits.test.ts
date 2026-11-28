// SPDX-License-Identifier: Apache-2.0
// Behaviour pinned while the parser is ported unchanged (roadmap M2, parity
// with knowledge). The two limitations below are known and documented; a fix
// changes both repositories together and updates these tests on purpose.

import { describe, expect, it } from "vitest";
import { findNormCitations, formatAddress, lawUrl, parseNormTitle } from "../src/index.js";

const read = (text: string) => findNormCitations([{ page: 1, text }]).map((c) => c.addresses.map(formatAddress));

describe("citations used by the Mitwirkung package", () => {
  it("reads a chain with i. V. m.", () => {
    expect(read("§ 59 SGB II i. V. m. § 309 Abs. 2 SGB III")).toEqual([["§ 59 SGB II", "§ 309 Abs. 2 SGB III"]]);
  });

  it("reads a lettered paragraph and builds its official link", () => {
    expect(read("§ 65a SGB I")).toEqual([["§ 65a SGB I"]]);
    expect(lawUrl({ law: "SGB I", paragraph: "65a" })).toBe("https://www.gesetze-im-internet.de/sgb_1/__65a.html");
  });

  it("splits a norm title with several paragraphs into addresses", () => {
    expect(parseNormTitle("§ 66 Abs. 1, 3 SGB I").map(formatAddress)).toEqual(["§ 66 Abs. 1 SGB I", "§ 66 Abs. 3 SGB I"]);
  });
});

describe("known limitations", () => {
  it("expands a range to whole-numbered paragraphs only: § 65a is missing from §§ 60–67", () => {
    const range = read("§§ 60–67 SGB I")[0]!;
    expect(range).toEqual(["§ 60 SGB I", "§ 61 SGB I", "§ 62 SGB I", "§ 63 SGB I", "§ 64 SGB I", "§ 65 SGB I", "§ 66 SGB I", "§ 67 SGB I"]);
    expect(range).not.toContain("§ 65a SGB I");
  });

  it("does not read articles (Art.), so EU law such as the GDPR is not recognised", () => {
    expect(read("Art. 13 DSGVO")).toEqual([]);
  });
});
