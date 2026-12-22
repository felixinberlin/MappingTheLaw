# Working in Mapping the Law

Guide for coding agents and humans. Read [README.md](README.md) and [docs/vision.md](docs/vision.md) first. Use [Graph ausprobieren](docs/graph-ausprobieren.md) for the published graph and offline checks, [Graph weiterentwickeln](docs/graph-weiterentwickeln.md) for the review handoff, and [`.agents/skills/graph-review/SKILL.md`](.agents/skills/graph-review/SKILL.md) when sharpening relations or rebuilding a release.

## Public repository

`github.com/felixinberlin/MappingTheLaw` is **public**. Everything committed and pushed is published.

- Never commit real case data, letters, names, customer or BG numbers, credentials, `.env` files or binary case documents. Examples and tests are synthetic (e.g. "Max Mustermann", `123D456789`).
- Never commit funding, eligibility, income or personal planning material. That lives outside this repo (`~/felixinberlin/mappingthelaw-notes/`, not versioned, and `~/felixinberlin/jobcenter-hilfe/docs/business/`).
- No third-party protected text (commentaries, textbooks). Statutes are free (§ 5 UrhG); BA guidance and other material only after a recorded rights check.
- Before any push, scan the commits being pushed, not just the current tree, for the items above: `npm run scan -- --range origin/main..main` (or the range you are about to push). It must report 0 blocking findings; read every WARN line yourself.

## Git

`main` tells the project's story: a sequence of clean, semantic commits that a new contributor can read from the first commit on. Work happens on private branches; `main` is curated from them.

```text
wip/<topic>, agent/<task>, spike/<idea>   one branch per concern
        │  merge --no-ff when its checks pass
        ▼
future-main                               integration branch until a working, installable demo
        │  cherry-pick, squash or swap, only when Félix allows
        ▼
main                                      the published story
```

- **Integration branch `future-main`.** All work lands here until there is a working, installable demo. Start every branch from `future-main` and merge it back with `git merge --no-ff`, so each concern stays visible as one branch in the history. Merge only when `npm run check` passes on the branch.

- **Never commit to `main` unless Félix explicitly allows that specific commit.** Approval for one commit does not cover the next.
- **Work on private local branches, and use many of them**: one per task or experiment, e.g. `agent/<task-id>` (see [docs/agent-prompts.md](docs/agent-prompts.md)), `wip/<topic>` or `spike/<idea>`. Use `git worktree add ../mtl-<task> -b agent/<task>` when several agents work at once. Commit there as often as useful; messy history is fine on a private branch.
- **Private means local.** This repository is public: pushing a branch publishes it, including every commit on it. Never push a private branch, and never push anything unless Félix asks.
- **Curating `main`.** When Félix agrees, the work is brought to `main` as clean commits by cherry-picking, squashing or re-committing (`git cherry-pick`, `git merge --squash`, `git commit -p`). Each `main` commit is small and semantic ([Conventional Commits](https://www.conventionalcommits.org/)): `feat(core):`, `fix(schema):`, `docs:`, `chore:`, `test:`. One concern per commit; data, schema and code changes separate. Each commit passes the checks on its own.
- Keep private branches until Félix says they can go; they are the record of how a result was reached.
- Do not add GitHub Actions triggers other than `workflow_dispatch` unless Félix asks (GitHub minutes are limited).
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

## Packages

Small packages with one job each, dependencies in one direction only (a cycle stops the build). Texts are German;
translations belong to the applications that need them (each package with interface text takes them through a `set…Text` function or, for the viewer, `GraphTextContext`). The site (demo, explorer) also has an English interface: its words live in `apps/explorer/src/language.ts` and next to the German in the pages (`pick(de, en)`); the data stays German (E21). What comes from Jobcenter-Hilfe is moved, not copied: released
here, then removed there, with the same behaviour proven before and after. Jobcenter-Hilfe and `knowledge` link these
packages, so keep this checkout on a branch that contains them (`future-main` or `main`) and rebuild them after
switching. Prepare commits for `main` in a worktree.

## Checks

Node 24 or newer (`.nvmrc`), npm workspaces. Versions are pinned exactly (`.npmrc`: `save-exact`).

| Command | What it does |
| --- | --- |
| `npm ci` | install exactly what `package-lock.json` records |
| `npm run typecheck` | build the packages, then check the types of the root files and every workspace, several at once |
| `npm test` | Vitest, once, offline |
| `npm run build` | build every workspace (the demo into `apps/demo/dist`) |
| `node scripts/statute-check.mjs --gii <XML folder> --release data/releases/0.4.0` | check stored statute addresses offline after building the packages |
| `npm run validate` | schema examples behave as named; data files match their schemas (part of `check`) |
| `npm run check` | build the packages once, then typecheck, tests, validate and build. Stops at the first failure and shows how long each step took. Run it before every commit and before every merge into `future-main`. |
| `npm run fim` | FIM on this computer; lists its commands ([guide](docs/integrations/fim.md#auf-dem-eigenen-rechner-arbeiten)). `codelist` uses the network. **Agents never run `services`:** the FIM Portal excludes them. |
| `npm run votes:check` | check the vote store (schemas, core rules, Git order) and print the expert status of relations with votes |
| `npm run scan -- --range <a>..<b>` | pre-push scan of the commits in the range; exit code 1 on any blocking finding |
| `npm run export:prov -- <release-folder> [--repo <path>] [--ref <rev>]` | PROV-O (Turtle) of a release's expert votes and trust records, checked against the manifest and the Git history of `data/votes/` |
| `npm run build:packages` | build all packages, dependencies first and several at once; run it before testing applications that link them. `MTL_JOBS` sets how many run at the same time (normally 4). Never set `MTL_PACKAGES_BUILT` yourself: the build would be skipped and you could use old files. |
| `npm run walkthrough` | run the synthetic end-to-end standards and persona-voting walkthrough (`fixtures/synthetic-walkthrough/run.ts`) |
| `npm run dev:explorer` | build the packages and start the explorer (`apps/explorer`) with Vite |
| `npm run dev` | start the site with Vite: the demo on `http://localhost:5173`, the graph below `/explorer/`; restart it after package or dependency changes; only when the task needs a running server |

**Diagram frames.** `npm run frames -w @mappingthelaw/demo` writes every growth step as SVG into `apps/demo/frames/` (not tracked). The images in `docs/images/` are generated too and a test keeps them in sync with the data; after changing the data or the diagram, regenerate them:

```sh
npm run frames -w @mappingthelaw/demo -- --steps 0,6,18,last --out ../../docs/images
ffmpeg -framerate 2 -i apps/demo/frames/growth-%02d.svg -vf "scale=1920:-2,format=yuv420p" -c:v libx264 apps/demo/frames/growth.mp4   # optional video, never committed
```

**Sample data.** `apps/demo/src/sample/mitwirkung.json` is generated, not edited by hand:

```sh
node scripts/sample-from-knowledge.mjs --knowledge ../knowledge          # small example, §§ 60–67 SGB I
node scripts/sample-from-knowledge.mjs --knowledge ../knowledge --all --out graph.json   # whole graph, for "Graph laden"
```

A package is the result of the model rounds: counts, value and band per relation. Each agent's answers stay private.

The script takes the path to a local `knowledge` checkout as an argument and is deterministic. Commit the regenerated file on its own, with the knowledge commit in the message. `validateSample` and `apps/demo/test/sample.test.ts` must stay green.

Run checks so that a failure stops you: do not pipe them through `tail` or `grep` without keeping the exit code. Every commit passes the checks on its own. Do not install further packages or start servers unless the task needs it and Félix agreed; a new dependency gets its own commit with the reason in the message.
