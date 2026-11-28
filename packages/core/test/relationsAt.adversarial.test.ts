// SPDX-License-Identifier: Apache-2.0
// Attempts to break the date query: unclear input must never become "applies".
import { describe, expect, it } from "vitest";
import { relationsAt } from "../src/index.js";

const at = (applicability: unknown, date: string) =>
  relationsAt({ relations: [{ applicability } as never] }, date)[0]!.status;

describe("relationsAt under attack", () => {
  it.each(["2026-02-30", "2025-02-29", "2026-13-01", "2026-1-1", "2026-01-01T00:00", " 2026-01-01", ""])(
    "rejects the query date %j",
    (date) => {
      expect(() => relationsAt({ relations: [] }, date)).toThrow(RangeError);
    },
  );

  it("accepts a real leap day", () => {
    expect(at({ mode: "atemporal" }, "2024-02-29")).toBe("applies");
  });

  it("includes both boundary days of a bounded period", () => {
    const period = { mode: "bounded", from: "2023-01-01", until: "2023-12-31" };
    expect(at(period, "2023-01-01")).toBe("applies");
    expect(at(period, "2023-12-31")).toBe("applies");
    expect(at(period, "2022-12-31")).toBe("does_not_apply");
    expect(at(period, "2024-01-01")).toBe("does_not_apply");
  });

  it.each([
    ["an impossible start date", { mode: "open_ended", from: "2023-02-30" }],
    ["an end before the start", { mode: "bounded", from: "2024-01-01", until: "2023-01-01" }],
    ["an open-ended period with an end", { mode: "open_ended", from: "2023-01-01", until: "2024-01-01" }],
    ["an atemporal relation with a date", { mode: "atemporal", from: "2023-01-01" }],
    ["an unspecified period", { mode: "unspecified" }],
    ["a mode the core does not know", { mode: "until_further_notice", from: "2023-01-01" }],
    ["no applicability at all", null],
    ["a start date with a time", { mode: "open_ended", from: "2023-01-01T00:00:00Z" }],
  ])("answers unknown, never applies, for %s", (_, applicability) => {
    expect(at(applicability, "2025-06-01")).toBe("unknown");
  });
});
