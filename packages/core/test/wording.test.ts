// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { assertKeinVersprechen, VERSPRECHENSWOERTER } from "../src/index.js";

describe("promise-word check", () => {
  it.each(["Das ist rechtssicher.", "Der Zuschuss ist garantiert.", "Ein Anspruch besteht immer."])("rejects %s", (text) => {
    expect(() => assertKeinVersprechen(text)).toThrow(/Versprechenswort im Text/);
  });

  it("ignores case", () => {
    expect(() => assertKeinVersprechen("RECHTSSICHER")).toThrow();
  });

  it("names the word it found", () => {
    expect(() => assertKeinVersprechen("garantiert")).toThrow('"garantiert"');
  });

  it.each(["In der Regel gilt eine Frist von einem Monat.", "Die Leistung kann versagt werden.", "Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall."])(
    "accepts %s",
    (text) => {
      expect(() => assertKeinVersprechen(text)).not.toThrow();
    },
  );

  it("keeps the list from knowledge unchanged, including its app-specific entries", () => {
    expect(VERSPRECHENSWOERTER).toContain("Anspruch auf Einstiegsgeld");
    expect(VERSPRECHENSWOERTER).toHaveLength(9);
  });
});
