# @mappingthelaw/term-links

Records proposed and human-reviewed mappings between concepts in Mapping the Law and external vocabularies (such as FIM-XDatenfelder, schema.org, CPSV-AP, or CCCEV), and exchanges them as deterministic [SSSOM 1.0](https://mapping-commons.github.io/sssom/1.0/spec-model/) TSV.

| Function | What it does |
| --- | --- |
| `createTermLink` | Validates and constructs a `TermLink` with an explicit `mappingJustification` and review status |
| `validateTermLink` | Checks identifiers, ISO dates, personal-data guard, and enforces human review before `exact` (`skos:exactMatch`) |
| `exportSssomTsv` | Serializes a validated `SssomMappingSet` into a deterministic `#`-headered SSSOM 1.0 TSV document |
| `parseSssomTsv` | Reads and validates an SSSOM 1.0 TSV document, rejecting unreviewed `skos:exactMatch` or invalid rows |

## Rules and limits

- **What it adds:** explicit provenance (`authorId`, `mappingDate`, `mappingJustification`, `objectSourceVersion`) and review state (`proposed`, `reviewed`, `rejected`) for cross-vocabulary links.
- **What it does not say:** a vocabulary mapping never establishes a legal claim or changes a graph relation, digest, or expert status. Missing a mapping does not mean no equivalent term exists.
- **`skos:exactMatch` gate:** because `skos:exactMatch` is transitive in SKOS, `validateTermLink` and `parseSssomTsv` reject `exact` unless `reviewStatus === "reviewed"` with both `reviewedBy` and `reviewedAt`.
- **What is carried in `other`:** SSSOM 1.0 has no built-in column for Mapping the Law's review state (`mtl_review_status`), review date (`mtl_reviewed_at`), or `reviewedSourceUri` (`mtl_reviewed_source`), so those fields are serialized in the standard `other` column as `key=value` pairs separated by `|`.
- **No files, network, or clock:** pure library; independent verification against `sssom-py` and real reviewed mappings are tracked as the next steps in [S2](../../docs/standards-plan.md#s2-mapping-records-sssom).
