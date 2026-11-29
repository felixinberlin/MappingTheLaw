// SPDX-License-Identifier: Apache-2.0
// The entries are made up, except for one real identifier and its official
// name: an earlier prototype used it for something else.
import { sha256Hex } from "@mappingthelaw/core";
import { describe, expect, it } from "vitest";
import { checkFimReference, readFimCatalogue, type FimReference } from "../src/index.js";

const origin = { url: "https://example.invalid/fields", retrievedAt: "2026-11-29" };
const entry = { namespace: "beispiel", fim_id: "BEISPIEL-1", fim_version: "1.0", name: "Straße und\n Hausnummer", freigabe_status: 6 };
const field: FimReference = { kind: "field", namespace: "beispiel", id: "BEISPIEL-1", version: "1.0", name: "Straße und Hausnummer" };
const read = (...entries: object[]) => readFimCatalogue("field", JSON.stringify({ items: entries }), origin);

describe("reading a saved catalogue answer", () => {
  it("keeps identity, status and source", () => {
    const answer = JSON.stringify([entry]);
    expect(readFimCatalogue("field", answer, origin)).toEqual([{
      kind: "field", namespace: "beispiel", id: "BEISPIEL-1", version: "1.0", name: "Straße und Hausnummer", releaseStatus: 6,
      source: { ...origin, sha256: sha256Hex(answer) },
    }]);
  });
  it("reads services and schemas in their own form, and a single entry", () => {
    expect(readFimCatalogue("service", JSON.stringify({ leistungsschluessel: "BEISPIEL-2", leistungsbezeichnung: "Beispiel", freigabe_status: "1" }), origin))
      .toMatchObject([{ kind: "service", namespace: null, version: null, releaseStatus: 1 }]);
    expect(readFimCatalogue("schema", JSON.stringify({ ...entry, freigabe_status: null }), origin))
      .toMatchObject([{ kind: "schema", namespace: null, version: "1.0", releaseStatus: null }]);
  });
  it("reads an empty answer", () => expect(read()).toEqual([]));
  it("stops for incomplete entries and unknown sources", () => {
    for (const key of ["namespace", "fim_id", "fim_version", "name"]) expect(() => read({ ...entry, [key]: " " }), key).toThrow("lacks");
    for (const value of ["null", "[null]", "3", '{"detail":"x"}']) expect(() => readFimCatalogue("field", value, origin), value).toThrow("lacks");
    expect(() => readFimCatalogue("field", "[]", { ...origin, url: "http://example.invalid" })).toThrow("address");
    expect(() => readFimCatalogue("field", "[]", { ...origin, retrievedAt: "2026-02-30" })).toThrow("date");
    expect(() => readFimCatalogue("field", " ".repeat(10_000_001), origin)).toThrow("too large");
  });
  it("never repeats the content of a broken file", () => {
    expect(() => readFimCatalogue("field", "{private", origin)).toThrow(/^The FIM file is not valid JSON$/);
  });
});

describe("checking a reference", () => {
  it("confirms only the same kind, namespace, version and name", () => {
    const records = read(entry);
    expect(checkFimReference(field, records).result).toBe("confirmed");
    expect(checkFimReference({ ...field, name: "Geburtsname" }, records).result).toBe("other_name");
    for (const other of [{ kind: "schema" }, { namespace: "anderswo" }, { version: "1.1" }, { id: "BEISPIEL-2" }] as const)
      expect(checkFimReference({ ...field, ...other }, records)).toEqual({ result: "not_in_file" });
  });
  it("finds a real identifier that was used for something else", () => {
    const records = read({ namespace: "baukasten", fim_id: "F00000102", fim_version: "1.0", name: "Handelsregisternummer" });
    const claim: FimReference = { kind: "field", namespace: "baukasten", id: "F00000102", version: "1.0", name: "Hauptantrag" };
    expect(checkFimReference(claim, records)).toMatchObject({ result: "other_name", record: { name: "Handelsregisternummer" } });
  });
  it("does not choose between contradicting entries, and accepts repeats", () => {
    expect(checkFimReference(field, read(entry, { ...entry, name: "Ort" })).result).toBe("ambiguous");
    expect(checkFimReference(field, read(entry, { ...entry, freigabe_status: 1 })).result).toBe("ambiguous");
    expect(checkFimReference(field, read(entry, entry)).result).toBe("confirmed");
  });
});
