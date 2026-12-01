# @mappingthelaw/prov

Pure PROV-O Turtle serializer for checked expert votes and trust-ledger records. Runs in Node and browsers with no file, network or clock access. Git commit resolution stays outside in `scripts/export-prov.mjs`.

```ts
import { renderProvenance, type ProvenanceOrigin } from "@mappingthelaw/prov";

const origins = new Map<string, ProvenanceOrigin>([
  ["vote-0001", { synthetic: true, time: "2026-11-29T10:00:01.000Z" }],
]);

const turtle = renderProvenance(
  [{
    id: "vote-0001",
    relationId: `rel:sha256:${"a".repeat(64)}`,
    relationDigest: `sha256:${"b".repeat(64)}`,
    expertId: "exp-demo",
    choice: "zustimmen",
    sequence: 1,
    citation: { fundstelle: "§ 60 Abs. 1 SGB I", quellenstand: "2026-11-23", normKey: "sgb1_60" },
  }],
  [],
  origins,
);
console.log(turtle);
```

## What it keeps and what it leaves out

- **Kept:** pseudonymous `expertId`, `relationId` + `relationDigest`, `choice`, release `sequence`, citation date (`mtl:sourceCheckedOn`), optional `normKey`, SHA-256 hash of `fundstelle` (inside the citation IRI), `gitCommit` or `synthetic` marker, `prov:generatedAtTime`, and trust-ledger links.
- **Left out on purpose:** free-text comments, `scopeNote`, and raw `fundstelle` strings. Error messages never repeat input values.
- **Limits:** Release `0.1.0` contains 0 expert votes, so its PROV-O export emits prefixes only. Provenance records who stored which file and when; it does not prove that a legal statement is correct.

Related packages: [`core`](../core/README.md) for vote validation and digests, [`release-rdf`](../release-rdf/README.md) for the release RDF graph and `mtl:` vocabulary.
