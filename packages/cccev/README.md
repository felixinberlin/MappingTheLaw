# @mappingthelaw/cccev

Pure [CCCEV 2.1.0](https://semiceu.github.io/CCCEV/releases/2.1.0/) RDF builder for explicitly reviewed requirements and evidence types. Runs in Node and browsers with no files, network or clock access.

```ts
import { toTurtle } from "@mappingthelaw/rdf";
import { cccevRequirementsToGraph } from "@mappingthelaw/cccev";

const result = cccevRequirementsToGraph([{
  id: "https://example.invalid/requirement/uebungsnachweis",
  name: "Vorlage eines Übungsnachweises",
  description: "Synthetisches Beispiel für eine geprüfte Nachweisanforderung.",
  synthetic: true,
  review: { status: "reviewed", reviewedBy: "exp-demo", reviewedAt: "2026-12-01" },
  referenceFramework: { id: "https://example.invalid/framework/sgb1-60", label: "§ 60 SGB I (Beispiel)" },
  evidenceTypeLists: [{
    id: "https://example.invalid/etl/nachweise",
    name: "Zulässige Nachweisarten",
    description: "Synthetische Liste möglicher Belege.",
    evidenceTypes: [{ id: "https://example.invalid/evidence-type/bescheinigung" }],
  }],
}]);

console.log(toTurtle(result.graph));
```

## Review gate: graph edges are never promoted automatically

A graph `requires` relation may express a legal precondition without being an exchangeable CCCEV `Requirement`. Every entry must carry `review.status === "reviewed"`, a `reviewedBy` identifier, and a valid ISO `reviewedAt` date. Proposed or unreviewed entries are rejected (`unreviewed_requirement`) and omitted (`skippedRequirements`).

## Limits

- Because Release `0.1.0` contains no human-reviewed mappings yet, this package is tested only on synthetic examples (`example.invalid`).
- CCCEV 2.1.0 SHACL rules require plain `xsd:string` literals (no `@de` language tags) on `m8g:Requirement` and `m8g:EvidenceTypeList` labels and descriptions.
- Verified with `uv run packages/cccev/test/verify-cccev.py` against the pinned official CCCEV 2.1.0 SHACL shapes (`schemas/shacl/external/cccev-2.1.0.shacl.ttl`) using `pyshacl 0.40.2`.

Related packages: [`cpsv`](../cpsv/README.md) for services, [`term-links`](../term-links/README.md) for reviewed vocabulary mappings, [`rdf`](../rdf/README.md) for Turtle output.
