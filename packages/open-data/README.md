# @mappingthelaw/open-data

Exports a checked Mapping the Law release (`ExportRelease`) into open interchange formats without losing `expertStatus`. Runs in Node and browsers with no files, network or clock access, and refuses any local build whose `rights` are `"not-cleared"`.

```ts
import { releaseToCypher, type ExportRelease } from "@mappingthelaw/open-data";

const release: ExportRelease = {
  manifest: { release: "0.1.0", knownAt: "2026-11-23", domain: "demo" },
  concepts: [
    { id: "A", label: "Mitwirkung", definition: null },
    { id: "B", label: "Hinweis", definition: null },
  ],
  norms: [],
  relations: [{
    id: "rel:demo",
    s: "concept:A",
    p: "requires",
    o: "concept:B",
    applicability: { mode: "atemporal" },
    evidence: [],
    evidenceStatus: "ausstehend",
  }],
  modelAssessments: [],
  expertStatus: [{ relationId: "rel:demo", status: "offen" }],
};

console.log(releaseToCypher(release));
```

## Formats

| Function | Format | What it keeps |
| --- | --- | --- |
| `releaseToJsonLd` | JSON-LD | Qualified `rdf:Statement` entries with citations and their notes (`mtl:evidence`, `rdfs:comment`; a note starting with "Ausnahme:" marks an exception, not support), validity, `mtl:expertStatus`, and separate `mtl:modelResult` |
| `releaseToCsv` | RFC 4180 CSV | `begriffe.csv`, `normen.csv`, `verbindungen.csv` with formula-injection protection and `fachstatus` |
| `releaseToCypher` | Neo4j Cypher | `Concept` and `Norm` uniqueness constraints, idempotent `MERGE` statements, `expertStatus`, `evidenceStatus`, `curatedByProject`, validity, and optional `modelScore` |
| `dcatCatalog` | DCAT-AP.de 3.0 JSON-LD | Catalogue, dataset and distribution metadata with CC BY 4.0 licence, byte sizes and SHA-256 checksums (`dcatde:contributorID` intentionally omitted) |

The browser downloads and current release checks are described in [Graph ausprobieren](../../docs/graph-ausprobieren.md). Use the canonical release files for statute wording and the model review transcript.

## Limits and recorded losses (Cypher)

- **Cypher keeps** every relation's `id`, direction, `expertStatus`, `evidenceStatus`, `curatedByProject`, `validityMode`, `validFrom`, `validUntil`, and `modelScore`.
- **Cypher omits** the `evidence` citation list (citations, dates, URLs), detailed model vote counts (`asked`/`answered`/`agree`/`reject`/`counterProposal`), and unresolved ELI placeholders (`"unresolved"`). Use JSON-LD or RDF when full citation provenance is needed.
- Verified with `node packages/open-data/test/verify-cypher.mjs` by importing Release `0.1.0` **twice** into a throwaway local **Neo4j 5.26.34** container (262 `Concept`, 186 `Norm`, 668 relations, all carrying `expertStatus`).
- **DCAT-AP.de 3.0 (`dcatCatalog`):** verified offline with `uv run packages/open-data/test/verify-dcat.py` (`pyshacl 0.40.2`) against the pinned DCAT-AP 3.0.0 base SHACL shapes. Fixed download tag (`data-v0.1.0`, E7) and external validation against the German DCAT-AP.de validator remain separate publication gates.

Related packages: [`core`](../core/README.md) for release types and rights checks, [`release-rdf`](../release-rdf/README.md) for Turtle/N-Triples and the `mtl:` vocabulary.
