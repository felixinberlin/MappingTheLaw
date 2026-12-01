# Extended Synthetic Standards Walkthrough

Headless, offline end-to-end walkthrough uniting an extended synthetic graph (Mitwirkung `§§ 60–67 SGB I` + connected `SGB II`, `SGG`, and `GrusiGV` concepts and norms), persona ballots drafted via `@mappingthelaw/vote-form/draft`, NeuRIS / ELI / LegalDocML diffing, and every exported standard in this repository.

**All ballots, personas, and reviews in this folder are 100% synthetic.** Release `0.1.0` and `data/votes/` are never modified.

## Run offline walkthrough

```sh
npm run walkthrough
```

Optional flags:

- `--xml <path-to-xml>` — resolve norms and compute the SGB II structural diff against a locally saved official LegalDocML.de 1.9 XML file (zero network calls).
- `--xml-dir <dir>` — resolve norms across all `*.xml` files in a local directory.
- `--out <dir>` — export `graph.json`, `graph.ttl`, `graph.nt`, `graph.cypher`, `concepts.csv`, `norms.csv`, `relations.csv`, `provenance.ttl`, `skos.ttl`, `mappings.sssom.tsv`, `cpsv.ttl`, `cccev.ttl`, `dcat.jsonld`, `schema-org.jsonld`, and `summary.json`.
- `--json` — print the machine-readable walkthrough summary JSON.

## Independent pySHACL + RDFLib SPARQL check

After writing artifacts to a directory `<out-dir>`:

```sh
uv run fixtures/synthetic-walkthrough/verify-walkthrough.py <out-dir>
```

This checks:

1. `graph.ttl` against `schemas/shacl/release.shapes.ttl`
2. `provenance.ttl` against `schemas/shacl/votes.shapes.ttl` (verifying `mtl:synthetic true` and `mtl:timeSource "synthetic-fixture"`)
3. `cpsv.ttl`, `cccev.ttl`, and `dcat.jsonld` against the pinned EU SHACL shapes under `schemas/shacl/external/`
4. All 5 `queries/*.rq` SPARQL 1.1 queries across Turtle and JSON-LD (verifying all 5 `expertStatus` states appear)
