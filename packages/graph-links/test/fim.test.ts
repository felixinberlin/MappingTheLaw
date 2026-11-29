// SPDX-License-Identifier: Apache-2.0
import { graphSelectionFromHash } from "@mappingthelaw/graph-model";
import { describe, expect, it } from "vitest";
import { fimNormOfHash, graphFimHash } from "../src/index.js";

describe("address of the FIM services at a norm", () => {
  it("selects the norm in the graph and asks for its services", () => {
    expect(graphFimHash("sgb1_60")).toBe("#norm=sgb1_60&fim=1");
    expect(graphSelectionFromHash(graphFimHash("sgb1_60"))).toEqual({ kind: "node", id: "norm:sgb1_60" });
    expect(fimNormOfHash(graphFimHash("§ 60&x"))).toBe("§ 60&x");
  });
  it.each(["", "#norm=sgb1_60", "#norm=sgb1_60&fim=0", "#fim=1", "#concept=x&fim=1", `#norm=${"x".repeat(1001)}&fim=1`])("leaves other addresses alone: %.40s", (hash) => {
    expect(fimNormOfHash(hash)).toBeNull();
  });
});
