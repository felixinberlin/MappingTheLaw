// SPDX-License-Identifier: Apache-2.0
// Offline checks for the SPARQL query catalogue under queries/. queries/verify.py runs them with RDFLib.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assertKeinVersprechen } from "../packages/core/src/index.ts";
import { NAMESPACE } from "../packages/open-data/src/index.ts";
import { PREDICATES } from "../packages/package-text/src/index.ts";
import { TERMS } from "../packages/release-rdf/src/index.ts";

const root = new URL("../queries/", import.meta.url);
const readQuery = (name) => readFileSync(new URL(name, root), "utf8");

const manifest = JSON.parse(readQuery("expected-0.1.0.json"));
const readme = readQuery("README.md");
const queryFiles = readdirSync(root).filter((name) => name.endsWith(".rq")).sort();
const predicateNames = Object.keys(PREDICATES);

describe("SPARQL query catalogue", () => {
  it("lists every .rq file 1:1 in expected-0.1.0.json and README.md", () => {
    const manifestFiles = manifest.queries.map((q) => q.file).sort();
    expect(manifestFiles).toEqual(queryFiles);
    expect(queryFiles).toHaveLength(5);
    for (const q of manifest.queries) {
      expect(readme).toContain(q.file);
      expect(readme).toContain(String(q.expectedCount));
    }
  });

  it("uses only defined mtl: terms, queries rdf:Statement, returns status, and forbids plain triples", () => {
    const bareTriplePattern = new RegExp(
      `\\?[A-Za-z0-9_]+\\s+mtl:(?:${predicateNames.join("|")})\\s+(?:\\?[A-Za-z0-9_]+|<)`,
    );
    for (const q of manifest.queries) {
      const text = readQuery(q.file);
      expect(text, q.file).toContain(`PREFIX mtl: <${NAMESPACE}>`);
      expect(text, q.file).toContain("rdf:Statement");
      expect(text, q.file).toContain("mtl:expertStatus");
      expect(text, q.file).toContain("ORDER BY");

      const selectLine = text.match(/SELECT\s+(?:DISTINCT\s+)?([^\n]+)/)?.[1] ?? "";
      for (const col of q.statusColumns) {
        expect(selectLine, `${q.file} missing ?${col}`).toContain(`?${col}`);
      }

      const body = text.slice(text.indexOf("SELECT"));
      const usedMtl = new Set([...body.matchAll(/\bmtl:([A-Za-z0-9_]+)/g)].map((m) => m[1]));
      const unknown = [...usedMtl].filter((name) => !Object.hasOwn(TERMS, name));
      expect(unknown, q.file).toEqual([]);
      expect(body, `${q.file} must not query plain relation triples`).not.toMatch(bareTriplePattern);
    }
  });

  it("keeps German metadata free of legal promises", () => {
    for (const q of manifest.queries) {
      assertKeinVersprechen(q.title);
      assertKeinVersprechen(q.description);
      assertKeinVersprechen(q.summary);
    }
  });
});
