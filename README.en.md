# Mapping the Law

**Don't just map the law. Make the map trustworthy.**

[Deutsch](README.md) · **English**

Mapping the Law is open infrastructure for legal knowledge in German social law: a knowledge graph that links statutory provisions, decisions, forms and procedural steps. Each relation is meant to carry its source and its period of validity. Experts from social advice, the legal profession, research and public administration can review every single statement, narrow it down or dispute it with evidence. Versioned, machine-readable releases are available under an open licence for any application, so that no project has to work out the same knowledge again behind closed doors, and digital tools can show honestly what they rely on.

**[Open the graph explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/?lang=en)** · **[Interactive demo & review package](https://felixinberlin.github.io/MappingTheLaw/?lang=en)** · **[Reference app](https://felixinberlin.github.io/MappingTheLaw/reference/)** (German) · **[Download release 0.8.0](https://felixinberlin.github.io/MappingTheLaw/data/releases/0.8.0/)** · **[Documentation](docs/README.md)** (German)

> **Release 0.2.0 (2 December 2026)** contains 268 terms, 244 provisions and 666 relations. For 591 relations a quotation was found automatically in the official statute text. All 666 have the expert status "open". The reference app abstains on the question of the duty to cooperate. [What has improved](data/reviews/release-0.2.0/README.md) (German) · [Try the graph locally](docs/graph-ausprobieren.md) (German)
>
> **Release 0.3.0 (11 December 2026)** keeps this graph unchanged and adds, for 137 of the 244 provisions, the version (ELI) and element in the official RIS file; every checked quotation is found there. [ELI markers](data/reviews/release-0.3.0/README.md) (German)
>
> **Release 0.4.0 (12 December 2026)** sharpens the graph across two review rounds: "related to" goes down from 221 to 141 relations, 55 relations (including 13 connecting previously isolated concepts and gaps) and 35 provisions are added, and one more model vote is counted. Every change has a blind second check and a fragment of the statute text. All 713 relations keep the expert status "open". [Review rounds](data/reviews/release-0.4.0/README.md) (German)
>
> **Release 0.5.0 (12 December 2026)** connects 269 terms and 279 provisions. A blind model review supported five more precise relations and 17 additions. Of 730 relations, 136 remain thematic. All await expert review. [Decisions and evidence in German](data/reviews/release-0.5.0/README.md)
>
> **Release 0.6.0 (22 December 2026)** closes many gaps between terms and the law: 252 of 269 terms now lead to at least one provision (0.5.0: 191). Four review rounds added 111 `governed_by` links and 57 provisions, removed 20 duplicate links and sharpened 27 definitions. The graph has 335 provisions and 821 relations; 180 provisions carry ELI markers. Only models have checked it so far; all 821 relations remain open for expert review. [Decisions and evidence in German](data/reviews/release-0.6.0/README.md)
>
> **Release 0.7.0 (23 December 2026)** checks what depends on what: all 89 "requires" relations and 41 further cases went through a review round. It adds 19 requirements, turns four into "related to" and drops three shortcuts. Exceptions now stand next to a relation as their own quoted evidence. Before publication a model read the finished release; five relations already adopted were then held back. All 837 relations remain open for expert review. [Decisions and evidence in German](data/reviews/release-0.7.0/README.md)
>
> **Release 0.8.0 (25 December 2026)** checks what triggers what: all 63 "triggers" relations and 52 further cases went through round 12 plus a 24-case follow-up vote. It adds 24 relations (including one `evidence_for`), removes 21, turns two into "related to" and holds back five adopted links after the second reading and pre-publication review. Next to each `triggers` relation, `review.json` records how the consequence follows (`effect`) and what sets it off (`start`). All 838 relations remain open for expert review. [Decisions and evidence in German](data/reviews/release-0.8.0/README.md)

**Language.** The data is German: terms, provisions, quotations and most documentation come from German law and stay German. The demo and the explorer have an English interface (`?lang=en`, or the "English" link at the top right). The standards pages, the reference app and the figures are still German.

---

## Why this project is needed

Anyone who receives a decision from the Jobcenter, struggles with a deadline or helps out at an advice centre meets a dense web of sections, procedural steps and exceptions. Digital tools today mostly face two unsatisfying options:

1. **Every project starts from scratch, alone.** Teams translate the same rules from `SGB II`, `SGB I`, `SGB X` and `SGG` into their own program code again and again. Nobody outside can check whether a requirement is missing or has become outdated since the last change in the law.
2. **Language models sound certain even when they are wrong.** AI assistants name deadlines and duties to cooperate without a source that can be checked, and without saying where the law depends on conditions or is disputed. In the law that secures people's subsistence, false certainty can do direct harm.

**Mapping the Law builds a third way:** language models do the legwork of drafting and make inconsistencies visible, but **the judgement on reliability stays with people who have expert knowledge**, statement by statement, publicly traceable and free for everyone to reuse.

![Structure of a reviewable legal statement: the statement in the graph, three separate levels of review and its effect in applications that reuse it (figure in German)](docs/images/statement-anatomy.svg)

---

## A look into the graph

### 1. A neighbourhood in the explorer: *objection against an administrative act*

In the [explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/?lang=en) you can search the whole release `0.8.0`, filter by reference date and relation type, and explore around any term or section, either as an interactive map or as an accessible list for keyboard and screen reader.

![Real neighbourhood from release 0.1.0 around "Widerspruch gegen einen Verwaltungsakt" (objection against an administrative act) with 17 direct relations (figure in German)](docs/images/explorer-widerspruch.svg)

Every edge in the picture comes directly from [release 0.1.0](data/releases/0.1.0/): on the left are decisions and procedural steps that trigger or require an objection (such as the *Versagungsbescheid wegen fehlender Mitwirkung*, a refusal because of missing cooperation), on the right its requirements, legal consequences (*Aufschiebende Wirkung*, suspensive effect) and statutory bases (`§ 84 Abs. 1 SGG`, `§ 66 SGG`). Where the nine language models asked disagreed, the graph marks the spot in strong amber: that is where human expert review pays off first.

### 2. How a topic package grows step by step (*Mitwirkung*, the duty to cooperate, §§ 60–67 SGB I)

For expert review, the graph is cut into manageable topic packages. In the [demo](https://felixinberlin.github.io/MappingTheLaw/?lang=en#diagramm) the review package "Mitwirkung" (`18 terms`, `43 relations and links to provisions`) can be played back relation by relation:

| Step 0 | Step 6 |
| --- | --- |
| ![Step 0: a single term in front of the row of sections](docs/images/growth-00.svg) | ![Step 6: first relations around "Mitwirkungspflichten" (duties to cooperate)](docs/images/growth-06.svg) |
| **Step 18** | **Step 43: the whole review package** |
| ![Step 18: the graph reaches §§ 65 and 66](docs/images/growth-18.svg) | ![Step 43: all relations of the review package](docs/images/growth-43.svg) |

---

## What exists today, and what can grow from it

The tools, data formats and safeguards in this repository are built. Now begins the part no language model can do alone: working together with people from advice practice, legal research, the legal profession and civil society.

![Three stages: from today's technical foundation via an expert network to shared public infrastructure (figure in German)](docs/images/horizon-roadmap.svg)

### What a network of experts and partners makes possible

- **Reviewable quality in manageable time:** nobody has to work through hundreds of sections in one go. A review package of 15 relations takes about 45 minutes ([guide for reviewers](docs/reviewer-guide.md), German). With just **ten volunteers** (about 2.5 hours a month each), a review package the size of the **89 flagged spots from 0.1.0** can be reviewed from several professional roles within one quarter ([worked example in strand F](docs/roadmap.md#strang-f-freiwillige-fachleute), German).
- **Visible disputes instead of false clarity:** social law has room for interpretation, discretion and exceptions. A single objection backed by a citation prevents the status "confirmed" and keeps the spot visible as `◐ disputed`; nobody is silently outvoted ([expert voting](docs/expert-voting.md), German).
- **Targeted maintenance when laws change:** through official identifiers (`ELI` and `LegalDocML.de`) the system recognises changed versions of a section and marks exactly the affected relations and expert votes as `↻ outdated`, instead of letting whole applications go out of date unnoticed.
- **One shared foundation for many tools:** guides for advice centres, plain-language explanations of decisions, deadline and procedure guides, links to administrative services ([FIM](docs/integrations/fim.md), German) and research can all build on the same versioned release: offline, traceable and on equal terms for everyone.

---

## Where we stand and what is still open

Transparency is at the core of the project: everything that already runs with checks, and everything still ahead, is documented publicly ([roadmap](docs/roadmap.md#stand-und-nächste-schritte) and [open decisions E1–E26](docs/roadmap.md#offene-entscheidungen), German).

| Area | Available today | Open for the next steps |
| --- | --- | --- |
| **Graph & evidence** | [Release 0.8.0](data/releases/0.8.0/) with the official wording, quotation matching, model checks and a machine-readable diff (`CC BY 4.0`) | Individual evidence per relation, checked editorially against the official statute text (starting with `§§ 60–67 SGB I`), rights check of further source collections (`M8`, `E8`) |
| **Expert review & community** | Deterministic status and quorum rules (`@mappingthelaw/core`), voting form in demo & explorer, [review guide](docs/reviewer-guide.md) with practice cases | Legally reviewed consent text (`E6`), confidential channel for handing in vote files (`E14`), binding quorum (`E5`), finding the first reviewers ([strand F](docs/roadmap.md#strang-f-freiwillige-fachleute)) |
| **Interfaces & reuse** | [Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/?lang=en), [demo](https://felixinberlin.github.io/MappingTheLaw/?lang=en) (German and English interface), static [reference app](apps/reference/) with `shouldAbstain()`, reusable packages ([packages/README.md](packages/README.md)) | Form for `governed_by` links to provisions, blind mode without visible model values for independent samples (`E23`), automated browser and screen reader checks (`M6`, `E24`) |
| **Official sources & standards** | Offline parsers and checkers for `LegalDocML.de` / `ELI` (71/186 SGB II provisions in the local pilot), 3 approved `FIM` examples, checked exports for JSON-LD, CSV, RDF/SHACL, SPARQL, PROV-O, Cypher, CPSV-AP/CCCEV, DCAT-AP.de and OpenAPI | Version histories in LegalDocML.de for further books (`SGB I`, `SGB X`), rights clearance for the full `FIM` catalogue (`E25`), signed release tag `data-v0.1.0` (`E7`) |

---

## Principles

- **Evidence, not claims.** Each relation is meant to carry its citation and source date; as long as evidence is still waiting for editorial review, that stays visibly marked. Whoever objects backs the objection with evidence.
- **Models are not experts.** Assessments by language models are shown next to expert review and never count as such.
- **Uncertainty stays visible.** Disputed interpretations, exceptions and outdated reviews are shown, not overruled. When in doubt, applications abstain (`shouldAbstain`).
- **No proprietary services.** The core runs locally and deterministically, without a cloud account and without requiring AI. Optional AI support stays replaceable.
- **No real case data.** This repository handles only abstract legal knowledge; all examples and tests are synthetic.
- **Open standards & equal access.** Code (`Apache-2.0`) and releases (`CC BY 4.0`) are open to non-profit, academic, public and commercial projects alike.

---

## How the repository is organised

The project consists of small packages without cycles or hidden dependencies. The core has no network or file access; every export keeps the review status of each relation.

### Core, data and applications

| Part | What it does |
| --- | --- |
| [`packages/core`](packages/core/README.md) | Data-free core: graph model, status and voting rules, `shouldAbstain`, citation parser (`§ 59 SGB II i. V. m. …`), reference-date queries, drift detection and language checks |
| [`schemas/`](schemas/README.md) | Open exchange format in JSON Schema Draft 2020-12 (terms, provisions, relations, evidence, model assessments, expert votes, register, release manifest) |
| [`data/`](data/README.md) | Versioned graph releases from [`0.1.0`](data/releases/0.1.0/) to [`0.8.0`](data/releases/0.8.0/), and three checked examples of links to administrative services ([`fim-beispiele.json`](data/links/fim-beispiele.json)) |
| [`apps/explorer`](apps/explorer/) | Interactive graph explorer for all 838 relations with search, reference-date filter, accessible list and a voting form to try out |
| [`apps/demo`](apps/demo/) | Start page, the review package "Mitwirkung" as a list and a growth diagram, opening your own graph files locally, interactive standards walkthrough |
| [`apps/reference`](apps/reference/) | Static reference app without JavaScript: reads only a release and shows how an application abstains while a status is unconfirmed |
| [`packages/graph-viewer`](packages/graph-viewer/README.md) and others | Reusable Preact building blocks for the graph view, layout, relation details and voting form ([all packages at a glance](packages/README.md)). They ship German texts and take an application's own words for other languages |

### Open standards and interoperability

No standard adds legal truth to a statement. Standards make sure other tools can **officially identify, check or read** the same statement without losing its expert status ([all integration pages](docs/README.md) · [technical plan](docs/standards-plan.md), German):

- **Identity & administration:** [`legaldocml`](packages/legaldocml/README.md) & [`eli`](packages/eli/README.md) (official statute XML and ELI resolution), [`neuris`](packages/neuris/README.md) (offline parser for case-law and statute references), [`fim`](packages/fim/README.md) (administrative services), [`term-links`](packages/term-links/README.md) (checked vocabulary mappings following `SSSOM 1.0`).
- **Exchange, validation & queries:** [`open-data`](packages/open-data/README.md) (`JSON-LD`, `CSV`, `Neo4j/Cypher`, `DCAT-AP.de 3.0`), [`release-rdf`](packages/release-rdf/README.md) & [`rdf`](packages/rdf/README.md) (`Turtle`, `N-Triples`, a small `OWL` vocabulary with `rdf:Statement` qualification), [`skos`](packages/skos/README.md), [`schemas/shacl/`](docs/integrations/shacl.md) (shape rules checked with `pySHACL`), [`queries/`](docs/integrations/sparql.md) (five independently checked `SPARQL 1.1` queries).
- **Provenance, catalogues & rules:** [`prov`](packages/prov/README.md) (`W3C PROV-O` history of votes), [`cpsv`](packages/cpsv/README.md) & [`cccev`](packages/cccev/README.md) (`CPSV-AP 3.1.0` & `CCCEV 2.1.0`), `schema-org`, [`schemas/openapi/`](docs/integrations/openapi.md) (`OpenAPI 3.1.1`) and the specification for [`LegalRuleML`](docs/integrations/legalruleml.md) (code only once rules are confirmed by experts).

---

## Related projects

Mapping the Law complements existing open projects instead of replacing them: [OpenFisca](https://openfisca.org/) and [GETTSIM](https://gettsim.readthedocs.io/) model calculation rules for taxes and transfers, [Law in Progress](https://www.prototypefund.de/projects/law-in-progress) shows changes in the law as a synopsis, [FörderFunke](https://github.com/Citizen-Knowledge-Graph) checks benefit entitlements based on RDF/SHACL profiles. Mapping the Law concentrates on the **reviewable network of legal terms, statute references, procedural steps and disputes** behind them. The first idea came from an exchange with the [Amelie Project](https://felixinberlin.github.io/Amelie/).

---

## Run it locally

You need **Node 24 or newer** (`.nvmrc`):

```sh
npm ci
npm run dev            # demo at /, graph explorer at /explorer/, reference at /reference/
npm run dev:explorer   # start only the graph explorer
npm run walkthrough    # synthetic end-to-end run through the voting form and all exports
npm run check          # package build, type check, offline tests, schema validation and site build
```

The local address is shown in the output (usually `http://localhost:5173`; add `?lang=en` for English). Examples, export commands and the routine for later sessions are in [Try the graph](docs/graph-ausprobieren.md) (German). How to use single packages in your own projects is described in [`packages/README.md`](packages/README.md).

---

## Contributing

Expert review is as welcome as code, accessibility feedback or institutional connections:

- **From social advice, the legal profession, research or law clinics:** even looking at single relations, or pointing out an inaccurate citation, moves the graph forward. Get started in five minutes: **[Review a relation](docs/reviewer-guide.md)** and **[CONTRIBUTING.md](CONTRIBUTING.md)** (both German). *(Please never submit real case data, names or letters from authorities.)*
- **From software development, legal tech or open data:** our [vision](docs/vision.md), the [data model](docs/data-model.md) and the [roadmap](docs/roadmap.md) (German) show the next building blocks. Please respect our [code of conduct](CODE_OF_CONDUCT.md); report security or privacy issues confidentially as described in [SECURITY.md](SECURITY.md).

## Legal notice

The graph and all related applications contain general legal information only. They do not replace advice in an individual case, nor a review by a lawyer or a social-law specialist.

## Licences

- **Code:** [Apache License 2.0](LICENSE)
- **Data and documentation:** [Creative Commons Attribution 4.0 International](DATA_LICENSE), as far as the rights lie with the project. Official statute texts are in the public domain (§ 5 UrhG); third-party content keeps its own terms and is only included after a documented rights check.
