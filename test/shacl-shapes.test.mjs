// SPDX-License-Identifier: Apache-2.0
// Offline checks of the SHACL files. schemas/shacl/verify.py runs the rules.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODEL_NOTE, NAMESPACE } from "../packages/open-data/src/index.ts";
import { PREDICATES } from "../packages/package-text/src/index.ts";
import { TERMS } from "../packages/release-rdf/src/index.ts";
import { bouncerCases } from "../apps/demo/src/standards/bouncerCases.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = ["release", "votes"].map((name) => read(`schemas/shacl/${name}.shapes.ttl`));
const [release] = files;
const verify = read("schemas/shacl/verify.py");
/** Rule name → German message. */
const rules = new Map(files.flatMap((text) => text.split(/\n(?=rule:[\w-]+ a )/).flatMap((block) => {
  const name = /^rule:([\w-]+) a /.exec(block)?.[1];
  const message = /sh:message "([^"]+)"@de/.exec(block)?.[1];
  return name && message ? [[name, message]] : [];
})));
const listOf = (path) => [...new RegExp(`sh:path ${path} ;[^.]*?sh:in \\(([^)]*)\\)`).exec(release)[1].matchAll(/"([^"]+)"|mtl:(\w+)/g)].map((m) => m[1] ?? m[2]);

describe("SHACL rules", () => {
  it("allow exactly the project's relation types, also where plain facts are refused", () => {
    const types = Object.keys(PREDICATES).sort();
    expect(listOf("rdf:predicate").sort()).toEqual(types);
    const plain = /rule:no-plain-facts a [\s\S]*?alternativePath \(([^)]*)\)/.exec(release)[1];
    expect([...plain.matchAll(/mtl:(\w+)/g)].map((m) => m[1]).sort()).toEqual(types);
  });

  it("allow exactly the statuses of the download contract", () => {
    const contract = JSON.parse(read("schemas/openapi/release.openapi.json"));
    const status = JSON.stringify(contract).match(/"mtl:expertStatus":\{"enum":(\[[^\]]+\])/)[1];
    expect(listOf("mtl:expertStatus").sort()).toEqual(JSON.parse(status).sort());
  });

  it("use only described terms, the shared namespace and the model note", () => {
    for (const text of files) {
      expect(text).toContain(`@prefix mtl: <${NAMESPACE}> .`);
      const body = text.slice(text.lastIndexOf("@prefix"));
      const used = new Set([...body.matchAll(/\bmtl:(\w+)/g)].map((m) => m[1]));
      used.delete(""); // the prefix itself
      expect([...used].filter((name) => !Object.hasOwn(TERMS, name))).toEqual([]);
      expect(text).not.toMatch(/sh:(sparql|js|rule)\b/);
    }
    expect(release).toContain(`"${MODEL_NOTE}"@de`);
  });

  it("each have their own name and message, and verify.py breaks each one", () => {
    expect(rules.size).toBe(37);
    expect(new Set(rules.values()).size).toBe(rules.size);
    for (const name of rules.keys()) expect(verify, name).toContain(`("${name}", `);
  });
});

describe("the bouncer's examples", () => {
  it("show the rules' own messages, and let a wrong statement in", () => {
    for (const { rule, message } of bouncerCases) if (rule) expect(message, rule).toBe(rules.get(rule));
    expect(bouncerCases.filter(({ rule }) => !rule).map(({ label }) => label)).toEqual(["Alles vollständig", "Falsch, aber ordentlich"]);
    expect(verify).toContain("wrong, but well formed");
  });
});
