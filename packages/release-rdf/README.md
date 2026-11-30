# @mappingthelaw/release-rdf

Turns a Mapping the Law release into RDF and explains the terms it uses.

| Function | What it does |
| --- | --- |
| `releaseToRdf` | Returns the same graph as the JSON-LD export |
| `vocabularyGraph`, `TERMS` | Describe every `mtl:` term in the release and PROV exports |

Write the result with `toTurtle` or `toNTriples` from [`@mappingthelaw/rdf`](../rdf/README.md). From the command line:

```sh
npm run build:packages
npm run --silent export:rdf -- data/releases/0.1.0 > graph.ttl
npm run --silent export:rdf -- --vocabulary > vocabulary.ttl
uv run packages/release-rdf/test/verify-rdf.py   # independent check with RDFLib
```

## Rules

- **No relation becomes a plain fact.** Each one is an `rdf:Statement` with its expert status. An open relation must not look true just because the format changed.
- **The export stops when a status is missing.** It never guesses one.
- **The vocabulary explains terms but adds no logic.** It has no domain, range, subclass, symmetric or disjoint rules, because programs could draw legal conclusions nobody has reviewed.
- **The addresses under `mappingthelaw.org` are placeholders.** You cannot open them yet.
