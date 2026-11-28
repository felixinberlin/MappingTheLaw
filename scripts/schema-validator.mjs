// SPDX-License-Identifier: Apache-2.0
// Loads every JSON Schema in schemas/ once (JSON Schema 2020-12, strict mode)
// and hands out validators by schema name.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020Module from "ajv/dist/2020.js";

const Ajv2020 = Ajv2020Module.default ?? Ajv2020Module;
const BASE = "https://mappingthelaw.org/schemas/";

export function createValidators(schemaDir) {
  // Dates are checked by the schemas' own patterns; format keywords are annotations here.
  const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
  for (const file of readdirSync(schemaDir).filter((f) => f.endsWith(".schema.json")).sort()) {
    ajv.addSchema(JSON.parse(readFileSync(join(schemaDir, file), "utf8")));
  }
  return (name) => {
    const validate = ajv.getSchema(`${BASE}${name}.schema.json`);
    if (!validate) throw new Error(`Unknown schema: ${name}`);
    return validate;
  };
}

/** Where and why a document fails, without echoing the values themselves. */
export function describeErrors(errors) {
  return (errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`);
}
