# @mappingthelaw/cpsv

Pure [CPSV-AP 3.1.0](https://semiceu.github.io/CPSV-AP/releases/3.1.0/) RDF builder for checked public services. Runs in Node and browsers with no files, network or clock access.

```ts
import { toTurtle } from "@mappingthelaw/rdf";
import { cpsvServicesToGraph } from "@mappingthelaw/cpsv";

const result = cpsvServicesToGraph([{
  id: "https://example.invalid/service/99007030000000",
  identifier: "99007030000000",
  name: "Einstiegsgeld zur Eingliederung in Arbeit",
  description: "Synthetische Beschreibung für den Testexport.",
  competentAuthority: {
    id: "https://example.invalid/org/jobcenter",
    name: "Musterbehörde",
    spatial: { id: "https://example.invalid/atu/de" },
  },
  legalResources: [{ id: "https://example.invalid/norm/sgb2_16b" }],
}]);

console.log(toTurtle(result.graph));
```

## Missing mandatory fields are never fabricated

CPSV-AP 3.1.0 requires a description (`dct:description`) and a competent authority (`m8g:hasCompetentAuthority` with `skos:prefLabel` and `dct:spatial`). Services missing any of these are reported in `findings` and omitted from the emitted graph (`skippedServices`). Error messages never echo raw input strings.

## Limits

- `data/links/fim-beispiele.json` contains only service keys, names, URLs, gold status, and norm references — no authority or description. Running `fimExampleToCpsvInput` without explicit authority/description therefore reports `missing_description` and `missing_competent_authority` and skips emission.
- Verified with `uv run packages/cpsv/test/verify-cpsv.py` against the pinned official CPSV-AP 3.1.0 SHACL shapes (`schemas/shacl/external/cpsv-ap-3.1.0.shacl.ttl`) using `pyshacl 0.40.2`.

Related packages: [`fim`](../fim/README.md) for checked FIM services, [`cccev`](../cccev/README.md) for reviewed criteria and evidence types, [`rdf`](../rdf/README.md) for Turtle output.
