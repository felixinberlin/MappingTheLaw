// SPDX-License-Identifier: Apache-2.0
// Local reproduction only. Never fetch, install, or execute an unpinned project.
import { createHash } from "node:crypto";
import { readFileSync, mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import ts from "typescript";
import { earnings, housing, families } from "./cases.mjs";

const pins = JSON.parse(readFileSync(new URL("upstream.json", import.meta.url)));
const intervention = process.argv[3] === "--intervene";
if (process.argv.length !== (intervention ? 4 : 3)) throw Error("Supply a folder containing the three pinned source trees (0, 1, 2)");
const input = resolve(process.argv[2]);
const scratch = mkdtempSync(join(tmpdir(), "mtl-observe-"));
const require = createRequire(import.meta.url);
function prepare() {
  for (const [i, { blobs }] of pins.entries()) {
    for (const [name, id] of Object.entries(blobs)) {
      const buf = readFileSync(join(input, String(i), name));
      assert.equal(createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex"), id, name);
      if (name.endsWith(".tsx")) continue; // UI provenance only
      const dest = join(scratch, String(i), name.replace(/\.ts$/, ".js"));
      mkdirSync(dirname(dest), { recursive: true });
      if (name.endsWith(".py")) {
        writeFileSync(dest, buf);
        continue;
      }
      let source = buf.toString("utf8");
      if (intervention && i === 2 && name === "src/calc/haushalt.ts") {
        const call = /kduBerechnen\([^()]*?\)/g;
        assert.equal(source.match(call)?.length, 1);
        source = source.replace(call, expr => {
          assert.equal(expr.match(/e\.angemesseneMiete/g)?.length, 1);
          return expr.replace("e.angemesseneMiete", "(jahr === 2025 && e.karenzzeit ? 0 : e.angemesseneMiete)");
        });
      }
      if (i === 0) {
        // This pure export has no free project variables. Avoid loading the unrelated form dependencies.
        const tree = ts.createSourceFile(name, source, ts.ScriptTarget.Latest);
        const functions = tree.statements.filter(s => ts.isFunctionDeclaration(s) && s.name?.text === "calculateSalary");
        assert.equal(functions.length, 1);
        source = functions[0].getText(tree);
      }
      writeFileSync(dest, ts.transpileModule(source, { compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      } }).outputText);
    }
  }
}

function cli(...args) {
  return JSON.parse(execFileSync("python3", ["-B", "-S", "-m", "buergergeld", ...args, "--json"], {
    cwd: join(scratch, "1/src"), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    env: { PATH: process.env.PATH, BUERGERGELD_HEUTE: "2026-12-06", PYTHONUTF8: "1" },
  }));
}

function observe() {
  const { calculateSalary } = require(join(scratch, "0/packages/calculation/src/calculation.js"));
  const { absetzbetrag } = require(join(scratch, "2/src/calc/grundsicherung.js"));
  const { STANDARD, berechneHaushalt } = require(join(scratch, "2/src/calc/haushalt.js"));
  const household = (jahr, age, cold, heat, limit) => berechneHaushalt({
    ...STANDARD, jahr, haushaltstyp: age === null ? "single" : "alleinerziehend",
    kinderAlter: age === null ? [] : [age], bruttoVater: 0, bruttoMutter: 0,
    stklVater: age === null ? 1 : 2, karenzzeit: true, warmmiete: cold + heat,
    angemesseneMiete: limit, heizkosten: heat, unterhaltModus: "keiner",
  });
  const result = {
    revisions: pins.map(pin => pin.revision),
    earnings: earnings.map(({ gross, child }) => {
      const net = gross <= 520 ? gross : Math.round(0.75 * gross);
      return { gross, child, net, leipzig: calculateSalary({ gross, net, isYoung: false, hasMinorChild: child }).allowance,
        cli26: cli("freibetrag", String(gross), ...(child ? ["--kind"] : [])).freibetrag,
        web25: absetzbetrag(gross, child, 2025), web26: absetzbetrag(gross, child, 2026) };
    }),
    families: families.map(({ year, age }) => {
      const web = household(year, age, 500, 100, 0);
      const cmd = year === 2026 ? cli("berechne", "--miete", "600", "--netto", "0",
        ...(age === null ? [] : ["--alleinerziehend", "--kind", String(age)])) : null;
      return { year, age, web: { path: web.pfad, amount: web.grundsicherung,
        supplement: web.details.sofortzuschlagKinder, childBenefit: web.kindergeld,
        needsIncludingSupplement: web.sgb2Bedarf, extra: web.mehrbedarfAlleinerziehend },
        cli: cmd && { amount: cmd.anspruch, needs: cmd.bedarf, income: cmd.einkommen,
          extra: cmd.personen[0].mehrbedarf, warnings: cmd.warnungen.length } };
    }),
    housing: housing.map(({ year, cold, heat, limit }) => {
      const web = household(year, null, cold, heat, limit);
      const control = household(year, null, cold, heat, 0);
      return { year, cold, heat, limit, path: web.pfad, recognized: web.details.kduAnerkannt,
        benefit: web.grundsicherung, residual: web.verfuegbarNachWohnen, noLimitBenefit: control.grundsicherung };
    }),
  };
  if (intervention) result.intervention = "2025-grace";
  return result;
}

try {
  prepare();
  writeFileSync(1, JSON.stringify(observe(), null, 2) + "\n");
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
