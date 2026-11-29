// SPDX-License-Identifier: Apache-2.0
// Made-up entries in the form of the official list.
import { sha256Hex } from "@mappingthelaw/core";
import { describe, expect, it } from "vitest";
import { checkFimReference, readLeikaCodeList } from "../src/index.js";

const origin = { url: "https://example.invalid/list.json", retrievedAt: "2026-11-29" };
const list = {
  metadaten: { kennungInhalt: "urn:de:fim:leika:leistung", version: "20260101" },
  spalten: [{ spaltennameTechnisch: "Schluessel" }, { spaltennameTechnisch: "Bezeichnung" }, { spaltennameTechnisch: "Bezeichnung2" }],
  daten: [["99000000000001", "Prüfung von Anträgen", null], ["99000000000002", "Zweites Beispiel", "Anderer Name"]],
};
const read = (change: object = {}) => readLeikaCodeList(JSON.stringify({ ...list, ...change }), origin);

describe("official code list", () => {
  it("confirms keys by their name, with the digest of the whole file and an unknown status", () => {
    const { version, records } = read();
    expect(version).toBe("20260101");
    expect(records[0]).toEqual({
      kind: "service", namespace: null, id: "99000000000001", version: null, name: "Prüfung von Anträgen", releaseStatus: null,
      source: { ...origin, sha256: sha256Hex(JSON.stringify(list)) },
    });
    const reference = { kind: "service", namespace: null, id: "99000000000002", version: null } as const;
    expect(checkFimReference({ ...reference, name: "Zweites Beispiel" }, records).result).toBe("confirmed");
    expect(checkFimReference({ ...reference, name: "Anderer Name" }, records).result).toBe("other_name");
  });
  it("finds the columns by name, in any order", () => {
    const records = read({ spalten: [...list.spalten].reverse(), daten: list.daten.map((row) => [...row].reverse()) }).records;
    expect(records.map((r) => r.id)).toEqual(["99000000000001", "99000000000002"]);
  });
  it("stops for other lists and broken content, without repeating it", () => {
    expect(() => readLeikaCodeList("{private", origin)).toThrow(/^The code list is not valid JSON$/);
    expect(() => readLeikaCodeList("null", origin)).toThrow("not the LeiKa list");
    expect(() => read({ metadaten: { ...list.metadaten, kennungInhalt: "urn:de:other" } })).toThrow("not the LeiKa list");
    expect(() => read({ spalten: list.spalten.slice(1) })).toThrow("columns");
    expect(() => read({ daten: null })).toThrow("columns");
    expect(() => read({ daten: [["99000000000001", " ", null]] })).toThrow("lacks");
    expect(() => read({ daten: ["99000000000001"] })).toThrow("lacks");
    expect(() => read({ daten: [list.daten[0], list.daten[0]] })).toThrow("repeats a key");
  });
});
