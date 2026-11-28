# Working in Mapping the Law

Guide for coding agents and humans. Read [README.md](README.md) and [docs/vision.md](docs/vision.md) first.

## Public repository

`github.com/felixinberlin/MappingTheLaw` is **public**. Everything committed and pushed is published.

- Never commit real case data, letters, names, customer or BG numbers, credentials, `.env` files or binary case documents. Examples and tests are synthetic (e.g. "Max Mustermann", `123D456789`).
- Never commit funding, eligibility, income or personal planning material. That lives outside this repo (`~/felixinberlin/mappingthelaw-notes/`, not versioned, and `~/felixinberlin/jobcenter-hilfe/docs/business/`).
- No third-party protected text (commentaries, textbooks). Statutes are free (§ 5 UrhG); BA guidance and other material only after a recorded rights check.
- Before any push, scan the commits being pushed, not just the current tree, for the items above.

## Git

- Small, semantic commits ([Conventional Commits](https://www.conventionalcommits.org/)): `feat(core):`, `fix(schema):`, `docs:`, `chore:`, `test:`. One concern per commit; data, schema and code changes separate.
- Commit on local `main`. Push only when Félix asks. Do not add GitHub Actions triggers other than `workflow_dispatch` unless Félix asks (GitHub minutes are limited).
- Code imported from sibling repositories keeps its history where practical (`git filter-repo` on selected paths) or names its source commit in the commit message.

## Sources inside the workspace (read-only unless Félix says otherwise)

| Source | What to take | Notes |
| --- | --- | --- |
| `~/felixinberlin/knowledge` (`felixinberlin/sozialrecht-knowledge`) | Graph engine and data: `src/knowledge`, `src/trust`, `src/citations`, `src/sprache`, `content/schemas`, `content/semantic`, Graph Studio | Source of truth for graph data (knownAt 23.11.2026). Ledger data (`content/trust`) only after the rights check. |
| `~/felixinberlin/jobcenter-hilfe` | Frontend base and practice: `app/src/routes/wissenGraph`, design tokens, e2e and a11y checks | Demonstrator and consumer. Read its AGENTS.md before touching it. |
| `~/wissengraph` (AI Studio export), branch `open-source`, and `remix-wissengraph.zip` | Akoma Ntoso/ELI library, Neo4j/OpenAPI export, votes-as-files idea, expert voting rules (`src/lib/voting/`) | Prototype quality; take ideas and tested modules, not the whole app. Its snapshot is older (13.11.2026). |

## Principles that code must keep

- Model assessments and human expert review are separate data and separate UI. Model consensus never yields a human-review status.
- Every objection carries a citation (Fundstelle + Quellenstand). Votes on an outdated relation or source version are stale.
- Disputes, exceptions and abstentions stay visible; no silent majority truth.
- The core runs offline, deterministic, without proprietary services. Optional AI goes through an OpenAI-compatible endpoint.
- General legal information only; no individual legal advice (RDG). No "rechtssicher", "garantiert" or similar promises in user-facing text.

## Checks

There is no code yet. Once added, document the commands here (tests, schema validation, build) and run them before every commit. Do not install packages or start servers unless the task needs it and Félix agreed.
