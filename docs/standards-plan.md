# Standards und mögliche Anbindungen

Release 0.2.0 verwendet amtliche XML-Dateien von Gesetze im Internet. ELI bleibt `unresolved`. Für RIS sind Zugang und Rechte entschieden ([E27](roadmap.md#offene-entscheidungen)): ELI-Kennungen, Element-Kennungen und Prüfsummen dürfen veröffentlicht werden; Programme nutzen die dokumentierte NeuRIS-API mit höchstens einer Anfrage pro Sekunde. Die [Release-Prüfung](../data/reviews/release-0.2.0/README.md) dokumentiert den Gesetzesabgleich und die Modell-Gegenproben.

Die Standards helfen, Fundstellen genauer zu bezeichnen, Graphdaten auszutauschen und ihre Herkunft zu prüfen. Jeder Schritt soll mit einem kleinen, nachvollziehbaren Beispiel beginnen.

## Why each standard is in the plan

| Standard | Why it helps the graph | Why we chose it and where we stand |
| --- | --- | --- |
| **S1 FIM / XDatenfelder** | Connects an administrative service or form field to the norms the graph already cites. A user can start from the service or from the law. | Reuse stable administrative identifiers and shared legal references. Three public service examples demonstrate the link. Broader data use still needs a rights decision, and field suggestions need review. |
| **S2 SSSOM** | Records why two terms were linked, who reviewed the link and which vocabulary versions were used. | Use an explicit mapping record so a proposed match can remain distinct from a reviewed equivalence (`packages/term-links`). The synthetic TSV passes the local round-trip tests and independent `sssom-py` validation. Real reviewed mappings remain open. |
| **S3 schema.org** | Helps search tools discover the dataset, its concepts and its legislation pages. | Use a small discovery vocabulary with familiar types such as Dataset. Keep the release as the canonical source for evidence and review. `packages/schema-org` describes the release; RDFLib reads the output. |
| **S4 ELI and LegalDocML.de / Akoma Ntoso** | ELI identifies legislation and versions. The XML structure helps locate the cited provision within an official document. Together they support source-change warnings. | Prefer official identifiers and structural references over locally guessed identifiers. `packages/legaldocml` (including `diffLegalDocMlVersions` and `Art.` headings), `packages/eli` (`resolveNormsAcrossCorpus`), `packages/neuris` (pure offline parsers without network access), and `npm run eli:pilot` are offline-tested on saved SGB II XML (71/186 Release 0.1.0 norms matched, 0 ambiguous; Release 0.1.0 remains `unresolved`). Access, rights and XML profile validation are separate gates. |
| **S5 JSON-LD** | Lets consumers read identifiers and relationships as linked data while keeping a JSON-shaped release exchange. | It is the shortest path from the current release to an interchange format other graph tools can read. `packages/open-data` exports the release; RDFLib checked all 668 relations with their citations and statuses. |
| **S6 RDF / OWL** | Gives independent graph tools a common model for nodes, statements and vocabulary. | Use RDF for exchange and a small OWL vocabulary for explicit meaning. Preserve the original statement and review status through the projection. `packages/release-rdf` builds the graph and `packages/rdf` writes it. RDFLib finds the same graph as in JSON-LD. `packages/skos` exports other projects' own concepts. |
| **S7 SHACL** | Checks properties that should survive an export, such as a relation's endpoints and source reference. | Publish portable shape checks alongside the RDF so another tool can reproduce them. A passing check demonstrates structural conformity. `schemas/shacl` holds the rules. pySHACL accepts releases 0.1.0 and 0.2.0 and finds the deliberate mistakes. |
| **S8 SPARQL** | Lets consumers ask reproducible questions, for example which relations cite a given norm and still await review. | Five SPARQL 1.1 queries in `queries/` run locally with RDFLib 7.6.0 identically over Turtle and JSON-LD of releases 0.1.0 and 0.2.0 (all returning the `Fachstatus` over `rdf:Statement`). Displayed in the demo under `#standards/s8`. No hosted endpoint. |
| **S9 PROV-O** | Carries the trail from a released statement or assessment back to its recorded source and version. | Extracted into pure `@mappingthelaw/prov` (`npm run export:prov`); RDFLib 7.6.0 checks both the standalone vote fixture (`packages/prov/test/verify-prov.py`) and the end-to-end synthetic walkthrough. Provenance and substantive expert review remain distinct in the graph. |
| **S10 CPSV-AP and CCCEV** | CPSV-AP describes public services. CCCEV describes criteria and the evidence that may satisfy them. Together they can connect a service journey to reviewed requirements. | Implemented as `@mappingthelaw/cpsv` (CPSV-AP 3.1.0) and `@mappingthelaw/cccev` (CCCEV 2.1.0), verified with pySHACL 0.40.2 against pinned EU SEMIC SHACL shapes (`schemas/shacl/external/`). Missing fields and unreviewed entries are rejected; real criteria depend on reviewed mappings and rights clearance. |
| **S11 Neo4j / Cypher** | Gives property-graph users a practical way to import and explore a release. | `releaseToCypher` in `packages/open-data` passes an idempotent double-import verification (`packages/open-data/test/verify-cypher.mjs`) against local Neo4j 5.26.34 (262 Concepts, 186 Norms, 668 Relations with review and model status). |
| **S12 DCAT-AP.de** | Makes a versioned release findable in data catalogues with rights, distribution links and checksums. | `dcatCatalog` in `packages/open-data` writes DCAT-AP.de 3.0 / DCAT-AP 3.0.0 metadata using Release 0.1.0 sizes and SHA-256 checksums (verified offline with pySHACL 0.40.2 against pinned DCAT-AP 3.0.0 SHACL). Final release-tag URLs (E7) and external validator approval remain open. |
| **S13 OpenAPI** | Gives a consumer a machine-readable contract for a service that exposes graph data. | A contract describes the two static JSON downloads for each published release. An independent validator accepts it. There is no server API. |
| **S14 LegalRuleML** | Can represent the conditions and exceptions of a reviewed legal rule for exchange with another rule-aware system. | Eligibility criteria, fail-closed blockers, and a well-formed synthetic OASIS LegalRuleML 1.0 example are documented in `docs/notes/s14-legalruleml-rules.md` and `fixtures/legalruleml/`. Code waits for `fachlich_bestaetigt` relations and legal review. |

### Work after submission

| Workstream | Next step | Acceptance criterion |
| --- | --- | --- |
| Sources and identifiers | Use the § 59 SGB II ELI example, then check an official version history before expanding. | Keep law, expression and element identifiers distinct. Resolve a dated reference only when its applicability is documented. |
| Data exchange | Verify one JSON-LD fixture before extending to RDF, SHACL, SPARQL and Cypher. | An independent reader preserves identity, evidence, validity and expert status. |
| Discovery | Verify PROV-O and prepare a DCAT-AP.de catalogue record for a versioned release. | The record points to the distribution, rights notice and checksums. |
| Reviewed mappings and rules | Exercise SSSOM with synthetic entries and assess service and rule formats after review. | A round-trip preserves mapping type, rationale, vocabulary versions and review status. |

### First exchange proposals

| Candidate | Smallest useful exchange | Pass condition |
| --- | --- | --- |
| Advice tool (example) | Read one relation with its citation and expert status. | The consumer reproduces the same abstention. |
| Graph editor (example) | Round-trip a relation as linked data. | Identifiers, validity, evidence and review survive. |
| FörderFunke (P7) | Try an invented condition with an upstream example and a graph citation. | Missing input remains distinguishable. Check the interface and data rights before using real criteria. |

## ELI example and open tasks

The official XML inspected offline identifies the SGB II work, the expression dated 2026-04-16 and § 59 as `art-z59`. In an offline SGB II pilot run (`npm run eli:pilot`), `@mappingthelaw/legaldocml` and `@mappingthelaw/eli` match 71 of 186 Release 0.1.0 norms (31 exact paragraph, 27 exact Absatz, 13 coarser, 0 ambiguous; 115 non-SGB-II norms unresolved). The provision's temporal metadata does not supply a usable validity interval. The graph links to the inspected version as an additional source. Release 0.1.0 retains its existing ELI values.

- [x] Confirm the identifiers of the one inspected example and run an offline SGB II pilot against Release 0.1.0.
- [x] Decide publication rights and access (E27, 11.12.2026): ELIs, element IDs and checksums may be published; programs may use the documented NeuRIS API at most once per second. Re-check once NeuRIS publishes terms of use.
- [ ] Save and verify SGB I / SGB X XML files once RIS offers them, obtain official version history for source dates, and clarify XML profile validation (GPL-3.0).
- [x] Test an independent SSSOM reader (`sssom-py`) with a synthetic fixture before publishing reviewed mappings. See the [fixture and verifier](../fixtures/synthetic-standards/README.md).
- [x] Exercise the full synthetic end-to-end standards walkthrough (`npm run walkthrough`, UI under `#standards/durchlauf` in the demo) from vote drafts through SHACL, SPARQL, PROV-O, CPSV-AP/CCCEV, DCAT-AP.de, ELI/NeuRIS, and LegalRuleML gates. See [`fixtures/synthetic-walkthrough/README.md`](../fixtures/synthetic-walkthrough/README.md).
