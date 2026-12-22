# Prompts for graph and development sessions

## Current graph review prompt

Use the [graph-review skill](../.agents/skills/graph-review/SKILL.md), the [graph contribution guide](graph-weiterentwickeln.md), [graph handoff](graph-ausprobieren.md#eine-kleine-modellprüfung-fortsetzen), and the [0.6.0 review method](../data/reviews/release-0.6.0/README.md) before choosing a task. The original implementation waves below are retained for context.

- For focused topical checks: supply 3–5 cases per task.
- For batch blind A/B checks (as in rounds 4 and 5): order options A and B from `SHA-256(key)`, include the full enclosing `Absatz` wording (not just single sentences from `unitText`) in `statutes`, isolate the reviewer from `data/releases/*` and `data/reviews/*`, and require an exact verbatim consecutive `fragment` (≥ 4 words, no `...`) from the shown statute text.

```text
Read ONLY the supplied batch file (do not inspect data/releases/* or data/reviews/*).
Compare options A and B objectively against the concept definitions, validity
periods, and the full statute excerpts shown in each case before any key lookup.
For each case return its case id, A/B/offen, exact fundstelle, an exact verbatim
consecutive fragment (at least 4 words, no ellipsis) from the shown statute text
(or "" when statutes is empty or choice is offen), and one short factual German
sentence explaining why. Choose offen if neither option follows from the text.
This is model review. Leave human votes and public release files to the
integrating session. Spawn no further agents.
```

### Informed review (rounds 9 and 10)

Use this when context decides: definitions, periods, coarse next to precise provisions. Give the reviewer the case file, the release, the statute archive with the lookup command, and earlier decisions. Fix `rule.json` with the hash of the case file before the first vote.

```text
Judge every case in the case file on its own. You may use the release, the statute
archive and earlier decisions; they are information, not authority, and proposals can
be wrong. Do not open the vote folder of this round before your own file is saved.
For a governed_by link ask: does the provision directly govern the concept as defined,
does the period fit, and does the link add distinct legal information?
Back every decision except "offen" with fundstelle and an exact verbatim fragment (at
least 4 words, no ellipsis) and one short German reason. For a definition choose adopt,
keep, fix (with your full corrected text) or offen. "fix" does not count as adopt.
This is model review. Change no other file and spawn no further agents.
```

## Historical implementation waves

> **Archived plan, 28.11.2026.** Work orders for coding agents that work on [roadmap](roadmap.md) milestones at the same time. Each prompt is self-contained: paste the [shared preamble](#shared-preamble) and one task prompt into a fresh agent session.

## How to use

- **Waves.** Tasks in the same wave do not depend on each other and can run in parallel. A wave starts when the one before it is accepted by a maintainer.
- **Isolation.** Each agent works in its own Git worktree on its own branch (`agent/<task-id>`), so parallel edits do not collide:

  ```sh
  git worktree add ../mtl-A3 -b agent/A3 future-main
  ```

- **Start from `future-main`, commit on your own branch, never on `main`.** `future-main` is the integration branch until there is a working, installable demo. Agents commit as often as useful on `agent/<task-id>`, and may open further private branches for experiments (`spike/<task-id>-<idea>`). Nothing reaches `main` unless Félix explicitly allows it. Then the work is cherry-picked or squashed into clean semantic commits, so `main` reads as a good story even if the branches were messy (see [AGENTS.md](../AGENTS.md#git)).
- **No pushes and no installs unless the task says so.** The repository is public, so pushing a branch publishes it.
- **Report format.** Every agent ends with the [report template](#report-template).

| Wave | Tasks | Needs |
| --- | --- | --- |
| A (read-only and pure code) | A1 schema draft, A2 data-coupling map, A3 voting rules, A4 standards research, A5 rights inventory, A6 privacy texts, A7 pre-push scanner, A8 reviewer guide, A9 model method, A11 boundary check | nothing installed |
| A+ (private repo, needs Félix's go) | A10 parity snapshot (writes to knowledge on a private branch) | explicit go, see preamble rule 8 |
| B0 (scaffold, first) | B0 workspace and validation script | decisions E2 and E13, maintainer approval to install packages |
| B (core) | B1 graph engine, B2 trust ledger, B3 citations and wording, B4 vote store and register, B5 date queries and abstention (abstention part after B4) | B0 accepted; B1–B3 also need the permission for the source code (E15) |
| B+ (switch) | B6 switch knowledge to this core | B1–B5, A10; Félix's go for changes in the private repo |
| C (releases and standards) | C1 sample release, C2 ELI/LegalDocML.de mapping, C3 PROV-O export | B1–B4 (C2 and C3 do not depend on C1; C1 uses C2's mapping if accepted, otherwise marks norms `unresolved`) |
| D (apps) | D1 explorer read view and D2 voting panel (both built, remaining parts below), D3 reference app, D4 manual CI workflow | C1 |
| Any time | R1 pre-push review | before every push |

---

## Shared preamble

```text
You are working in Mapping the Law (~/felixinberlin/mappingthelaw), a PUBLIC
repository: everything committed may be published.

Read first: AGENTS.md, README.md, docs/vision.md, docs/roadmap.md,
docs/expert-voting.md.

Hard rules:
1. No real case data: no real names, addresses, customer or BG numbers, file
   numbers, letters or case PDFs, not even redacted. Use synthetic examples
   ("Max Mustermann", 123D456789).
2. No funding, eligibility, income or personal planning material.
3. No third-party protected text (commentaries, textbooks). Statutes are free
   (§ 5 UrhG). BA guidance only with a recorded rights check.
4. Model assessments and human expert review stay separate in data and UI.
   Model consensus never yields a human-review status.
5. The core runs offline and deterministically, without proprietary services.
6. No promise words in user-facing text ("rechtssicher", "garantiert", ...).
7. Branch from future-main. Commit only on your own private branch
   agent/<task-id> (or spike/... branches you create). Never commit to main
   or future-main and never merge into them; the maintainer merges your
   branch into future-main once `npm run check` passes. Never push any
   branch: this repository is public. Do not install packages,
   start servers or open network connections unless this task explicitly
   allows it.
8. Sibling repositories are read-only, except where a task says Félix gave an
   explicit go (A10, B6); then work on a private branch there, never on its
   main. From ~/wissengraph copy single files with
   `git show open-source:<path>`; never fetch, merge, cherry-pick or add any
   of its branches as a remote.
9. Work only inside your own worktree and the paths your task names.
10. Licences. knowledge, Jobcenter-Hilfe and parts of ~/wissengraph are "all
    rights reserved" or carry their own notices. Reading is fine. Copy code or
    data into this repository only if the task names the recorded permission
    (decision E15 in docs/roadmap.md); otherwise write it from scratch. Never
    copy ~/wissengraph/snapshot. Replace file headers ("all rights reserved")
    only when the maintainer says so.

Finish with the report template from docs/agent-prompts.md.
```

---

## Wave A

### A1 Exchange format draft

```text
Task A1: draft the JSON Schemas for schemas/ (roadmap M1).

Inputs (read-only): ~/felixinberlin/knowledge/content/schemas/*.json,
especially semantic-graph-concepts, semantic-graph-relations,
semantic-graph-votes, normen, trust-record, and the origin table in
docs/roadmap.md (M1). Note: semantic-graph-evidence holds model notes and
curation rationales, NOT citations. evidence.schema.json is new (fundstelle,
quellenstand, note); do not derive it from that file.

Produce in your worktree:
- schemas/concept, norm, relation, evidence, model-assessment, expert-vote,
  expert, release-manifest (.schema.json, JSON Schema 2020-12, $id under
  https://mappingthelaw.org/schemas/ as a placeholder).
- schemas/examples/<name>.valid.json and <name>.invalid.json for each, with
  synthetic content based on §§ 60–67 SGB I.
- schemas/README.md: one table, field by field, with source schema and field.

Rules:
- knowledge calls model votes "votes"; here they are "model-assessment".
  "expert-vote" is only for humans and follows docs/expert-voting.md.
- expert-vote must not contain a name, account or e-mail field.
- Keep field names from knowledge where they exist (s, p, o, applicability).
- All values in knowledge are AI-generated; the maintainer curated them but
  is not a legal expert. Map rank "reviewed" to `curation` (by maintainer),
  rank "supported", `models`, `validity` (agreed/disputed, a statement about
  the models), `t` and `proposedBy` to `modelAssessment`, and rename the model
  band "verified" to "model_high". Nothing imported may set an expert status.
- Drop `documentType` from concepts (app-specific). Map norm fields t, u,
  geprueftAm (and optional q) to fundstelle, url, quellenstand (and optional
  quote); do not take d (third-party link).
- relation `id` derives from s, p, o only (not from applicability or
  evidence); keep the old ledger: id as `legacyId`.
- relation has an optional `scope` (own description), see decision E13.

Done when: every example parses as JSON and you list, per schema, which
knowledge fields you dropped or renamed and why. Do not install ajv; state
which validation you could not run.
```

### A2 Data-coupling map

```text
Task A2: map how ~/felixinberlin/knowledge/src/{knowledge,trust,citations,sprache}
depends on content/ data (read-only, report only).

For each .ts file report:
- imports from content/ (which JSON, which fields are used),
- imports from other src/ modules,
- the matching test file in test/ and whether it reads real content data,
- a verdict: "core" (pure, can take data as parameters), "core after
  refactor" (name the functions to change), or "stays out" (app-specific).

Known starting point (verify, do not assume): only plainWords,
conceptIdentity, conceptTable, graphTables and appGraph import content JSON;
the other modules mention content/ paths only in comments. appGraph,
plainWords, conceptTable and graphTables look app-specific. Also note the
dependency cycle risk: knowledge/voteCost imports trust/hash and
trust/propagation imports knowledge/semanticRelations. Keep
test/boundary.test.ts in the list of tests to take along.

Output: docs/notes/a2-data-coupling.md in your worktree, one table plus a
proposed import order for B1–B3. No code changes.
```

### A3 Expert voting rules

```text
Task A3: port the expert voting rules into packages/core/src/voting/
(roadmap M3, docs/expert-voting.md).

Source: `git -C ~/wissengraph show open-source:src/lib/voting/expertVoting.ts`
and `...expertVoting.test.ts` (copy via git show only, see rule 8).

Change, each with tests:
1. relationDigest: SHA-256 (node:crypto) over RFC 8785 canonical JSON of
   s, p, o, applicability, scope (if present) and the fundstelle and
   quellenstand of every evidence entry (the prototype hashes only
   s, p, o and the validity period with FNV-1a).
   Examples: changing quellenstand of § 66 SGB I from 2026-11-23 to
   2027-01-01, or correcting a fundstelle from Abs. 1 to Abs. 3, makes every
   existing vote stale.
2. Order votes by an injected `order` (position in the first-parent Git
   history, frozen as a sequence number in a release), not by createdAt and
   not by commit time (rebase and cherry-pick change commit times).
3. Quorum and majority as parameters with defaults QUORUM=3, MAJORITY=2/3,
   MIN_ROLES_FOR_CONFIRMED=2 (pending decision E5; keep them in one place).
4. Validate free text (comment, scopeNote) for case data: BG numbers like
   123D456789, dates of birth, German postal addresses. A hit makes the vote
   invalid with problem "case_data_suspected".
   Also: confirmed needs the role diversity; if votes agree with no
   objection but too few roles, the status is "offen", not "strittig".
5. Keep every existing rule and test (citation per objection, stale,
   unverified hints, dissent turns "bestätigt" into "strittig").

Add the table "Beispiele" from docs/expert-voting.md as one test case per row.

Done when: the test file covers every row of both tables in
docs/expert-voting.md. You may not be able to run Vitest yet; say so.
```

### A4 Standards research

```text
Task A4: research identifiers and formats for German federal law
(roadmap M4). Network access for reading public documentation is allowed;
do not create accounts and do not send project data anywhere.

Answer, each with source URL and access date:
1. Exact ELI pattern used by rechtsinformationen.bund.de (NeuRIS) for a
   paragraph of a consolidated federal law, with one real example for
   § 66 SGB I and § 59 SGB II (or state that consolidated SGB texts are not
   available there yet).
2. Current LegalDocML.de version and where its schema is published.
3. Licence terms of the portal's data and API.
4. How the Akoma Ntoso/ELI library in ~/wissengraph/remix-wissengraph.zip
   (extract into a new empty folder under your scratchpad, never into the
   repo) builds identifiers, and where it differs from 1–2.
5. Minimal W3C PROV-O terms needed to express: vote attributed to expert,
   derived from norm version, generated at time.

Output: docs/notes/a4-standards.md. Mark anything you could not verify.
```

### A5 Rights inventory

```text
Task A5: prepare the rights check for knowledge data (roadmap M8,
decision E8). Read-only; you assess, a person decides.

Scan ~/felixinberlin/knowledge/content/semantic and content/trust:
- count records and fields that hold free text,
- find passages that look quoted from third-party works (quotation marks,
  long verbatim sentences, names of commentaries or publishers, "Rn."),
- find model outputs and quotes inside trust records,
- find anything that looks like case data (see preamble rule 1); report the
  file and record id only, never copy the content into your report.

Output: docs/notes/a5-rights-inventory.md with a table per data set
(records, free-text fields, suspected quotes, suspected case data, proposed
action: keep / strip field / exclude). Do not change the knowledge repo.
```

### A6 Privacy and consent texts

```text
Task A6: draft the texts experts see before they vote (docs/expert-voting.md,
decision E6). These drafts will be reviewed by a data protection or legal
expert; write them so that review is quick.

Produce docs/notes/a6-privacy-drafts.md with:
1. Information under Art. 13 GDPR for experts: controller placeholder,
   purpose, legal basis (consent), what is public (pseudonym, role, votes),
   what is not (identity mapping, verification evidence), retention,
   withdrawal, rights, complaint to a supervisory authority.
2. The consent statement, building on the draft in docs/expert-voting.md.
3. A short German text for the voting form: "allgemeine Einschätzung, keine
   Angaben aus Einzelfällen, keine Rechtsberatung".
4. A list of open legal questions for the reviewer (e.g. does an
   administration employee need employer permission?).

German, plain language, no promise words. Mark every placeholder [OFFEN].
```

### A7 Pre-push scanner

```text
Task A7: write scripts/scan-publish.mjs, a dependency-free Node script that
scans what a push would publish.

Behaviour:
- Input: a commit range (default origin/main..HEAD, or all commits if there
  is no remote branch yet).
- Scans every blob added in that range, every commit message and every
  author and committer e-mail.
- Flags (exit code 1): e-mail addresses other than
  *@users.noreply.github.com and noreply@anthropic.com; BG and customer
  numbers (e.g. 123D456789); German IBANs; dates of birth near "geb.";
  binary files (.pdf, .jpg, .png, .docx) outside an allowlist; .env files and
  private keys.
- Warns only (no exit code 1, listed for manual reading): the words
  "Förderung", "Bewerbung", "Einkommen" in README and docs/. These are
  legitimate legal terms (SGB II) and this file itself contains them, so they
  can only prompt a human look, never block. Skip docs/agent-prompts.md for
  this rule.
- Prints file, commit and rule, never the matched personal value itself.

Add test/scan-publish.test.mjs with synthetic positives and negatives
(Max Mustermann, 123D456789). Do not run it against the sibling
repositories.
```

### A8 Reviewer guide and first review package

```text
Task A8: write the material a volunteer expert reads before their first
review (roadmap, Strang F, steps F1 and F2).

Context: no human legal expert has reviewed the graph yet. All values come
from rounds of language-model agents, curated by a maintainer who is not a
legal expert. Volunteers are social counsellors, lawyers, academics,
administration staff and, pending E10, supervised students.

Produce in your worktree:
1. docs/reviewer-guide.md (German, plain language, at most 2 pages):
   what a relation is; what the five choices mean; how to cite
   (Fundstelle + Quellenstand); three good and three weak example
   objections, all on §§ 60–67 SGB I; what not to do (no case facts, no
   legal advice, no confidential information); how long a package takes;
   how to pause or leave; how to withdraw consent.
2. docs/notes/a8-review-package-1.md: a proposed first package of 10–20
   relations from ~/felixinberlin/knowledge on Mitwirkung (§§ 60–67 SGB I),
   ranked by where models disagreed or where many uses depend on it. Give
   relation id, s, p, o, model count and why it is in the package.
   Do not copy model texts or quotes.
   Keep this file on your private branch: it lists data from knowledge that
   has not passed the rights check (decision E8, partial check). It reaches
   main only after the maintainer clears it.

No promise words; do not suggest that model agreement means correctness.
Order by (a) models disagree (`models`, `validity`; the 68 relations with a
"nein" or a counter-proposal of another type and the 29 `disputed` ones make
89 together; "anders: <the relation's own type>" is carried-over support,
see docs/model-method.md), then (b) graph connectivity
(`weightedPageRank` in graphMetrics.ts), not by voteCost or semanticImpact
(those measure the cost of an edit and the effect of a changed source).
```

### A9 Model method description

```text
Task A9: describe honestly how the model assessments in knowledge were
produced, so experts know what they are reviewing (read-only research,
one doc).

Sources: ~/felixinberlin/knowledge/docs (README, backlog,
consensus-norm-dependencies.md), scripts/semantic-graph-tables.mjs, the
"profile" and "round" fields in content/semantic/graph/relations.json.

Produce docs/model-method.md (German) covering: how many agents, how they
are weighted and why, thresholds and bands, what "stale" and "quarantined"
mean, how a round improves on the last, known weaknesses (shared training
data, correlated errors, no access to case law), and the statement that
model agreement is not expert review. Use counts only with their knownAt
date. List any number you could not reproduce from the files.
```

### A10 Parity snapshot

```text
Task A10: record what the engine in ~/felixinberlin/knowledge produces
today, so the switch (roadmap M2b) can prove it changes nothing.

Needs Félix's explicit go, because it writes to a private repository.
Work in the knowledge repo on a private branch agent/A10 (read its
AGENTS.md first; never commit to its main). Write a script there, not in
Mapping the Law, that runs the main engine functions (edition, drift,
impact, worklist, weighted truth) on the current content and writes one
sha256 per result to parity/*.sha256, plus the knowledge commit hash.
Results must be deterministic: sort keys and arrays, fix any clock or
random input; run twice and show identical hashes.

The script stays private because it reads unreleased data.
```

### A11 Boundary check

```text
Task A11: add test/boundary.test.mjs to Mapping the Law (dependency-free
Node, node:test). It fails when any tracked file:
- imports or requires a path that resolves to outside the repository root
  (resolve it; `../..` inside the repo is fine) or uses file:../,
- references a sibling checkout by package name (@felixinberlin/*),
- contains an absolute home path (/home/, ~/) outside docs/ and AGENTS.md,
- adds a dependency on a private registry.
Print file, line and rule. Include synthetic positive and negative cases,
built from string fragments so the test file does not trip its own rules.
```

---

## Wave B0 and B (after the workspace decision)

### B0 Workspace and validation script

```text
Task B0: create the M1 scaffold (roadmap M1). Installing packages is allowed
for this task only, after the maintainer approved decision E2.

- package.json (npm workspaces packages/*, apps/*), package-lock.json,
  .nvmrc (24), tsconfig (strict), Vitest config, esbuild script.
- scripts/validate.mjs behind `npm run validate`: validates schemas/examples/
  (and data/ when it exists) with ajv/dist/2020 against schemas/. Valid
  examples must pass, *.invalid.json must fail, with a readable error path.
- Document the commands in AGENTS.md under Checks.
- No network access at test time; `npm audit` is a release step, not a test.

Done when: npm test and npm run validate pass offline from a clean clone.
```


### B1 Graph engine

```text
Task B1: import the graph engine into packages/core/src/graph/ (roadmap M2).

Use docs/notes/a2-data-coupling.md for the list and order of files.
Source: ~/felixinberlin/knowledge/src/knowledge at the commit you record.
Only after the maintainer has recorded the permission (E15); name it in your
report. Import 1:1: behaviour changes come after the switch (B6), so the
parity proof from A10 stays valid.

For every module:
- replace imports from content/ with function parameters typed against
  schemas/ (see the before/after example in docs/roadmap.md, M2),
- port its tests; replace real data with synthetic fixtures in
  packages/core/test/fixtures/ (§§ 60–67 SGB I),
- keep behaviour identical; if a test has to change, explain why.

Run: npm test -w packages/core.
Report the source commit hash; the maintainer puts it in the commit message:
"Source: felixinberlin/sozialrecht-knowledge@<sha>, src/knowledge/<files>".
```

### B2 Trust ledger and drift

```text
Task B2: import src/trust (records, hash, drift, propagation) into
packages/core/src/trust/, same method as B1.

Example to keep as a test (real functions; verify names and signatures in
src/trust/drift.ts and propagation.ts): two source snapshots where only the
statute text of § 66 SGB I changes; driftFindings(next, previous) reports
that source, and the propagation lists the relations that depend on it. This
is advisory and changes no relation. Votes become stale only in M3 when a
maintainer raises the quellenstand of the affected evidence; do not claim
that drift detection marks relations as drifted by itself.

Do not import any ledger data from content/trust (pending rights check).
```

### B3 Citation parser and wording check

```text
Task B3: import src/citations/normParser and src/sprache into
packages/core/src/citations/ and packages/core/src/wording/.

Add test cases:
Baseline (behaviour of knowledge, checked 28.11.2026; import and test it 1:1):
- parseNormTitle("§ 59 SGB II i. V. m. § 309 Abs. 2 SGB III") → two
  addresses (no relation field)
- parseNormTitle("§§ 60–67 SGB I") → eight addresses 60..67 (not § 65a)
- parseNormTitle("Art. 13 DSGVO") → [] (silently dropped)
- assertKeinVersprechen: "rechtssicher" and "garantiert" throw; "in der
  Regel" and "immer fristgerecht" do not.

Only after B6 (the switch), add each of these as a named behaviour change
with its own test:
- the "i. V. m." link is kept as a relation between the two addresses
- unsupported references ("Art. 13 DSGVO") are reported, not dropped
- "immer" is added to the promise list with word boundaries, so "nimmer"
  and quotations do not trigger; "in der Regel" stays allowed
```

### B4 Vote store and expert register

```text
Task B4: implement reading and checking data/votes/ and data/experts/
(docs/expert-voting.md, decision E3).

- packages/core/src/voting/store.ts: read vote files, validate against
  schemas/expert-vote.schema.json, take the order from the first-parent Git
  history (e.g. `git log --first-parent --reverse --format=%H -- data/votes`)
  through an injected function so tests need no Git. Do not order by commit
  time.
- A command `npm run votes:check` that validates all vote and expert files,
  runs the case-data check from A3 and prints the status per relation.
- Synthetic fixtures for every row of the example tables in
  docs/expert-voting.md.

No server, no SQLite in this task. No real expert data.
```

### B5 Abstention and date queries

```text
Task B5: add two functions to packages/core (roadmap M2 item 4 and M3).

- relationsAt(release, date): three-valued result per relation: applies, does
  not apply, unknown. applicability.mode has four values in knowledge:
  atemporal (applies), open_ended, bounded (from/until, both bounds
  inclusive, tested) and unspecified (unknown: never answered as applies or
  as does not apply).
- shouldAbstain(relation, tally) (after B4): answer only when the expert
  status is "fachlich_bestaetigt"; abstain for offen, strittig,
  fachlich_abgelehnt and korrektur_vorgeschlagen. Stale votes never count, so
  they are not a separate case. Returns a reason code and a German sentence
  without promise words.

Tests on the §§ 60–67 SGB I fixtures and on a tiny second-domain fixture
(three Wohngeld relations, synthetic) to show nothing is SGB-specific.
```

### B6 Switch knowledge to this core

```text
Task B6: make ~/felixinberlin/knowledge use packages/core from Mapping the
Law (roadmap M2b, step 3). Needs Félix's explicit go, because it changes a
private repository. Work on a private branch agent/B6 in knowledge.

- add "@mappingthelaw/core": "file:../mappingthelaw/packages/core"
  (name pending E16),
- make the exports ./knowledge, ./trust, ./citations, ./sprache re-export
  from the core; delete the duplicated modules,
- run the parity script from A10: every hash must match,
- build in dependency order and run the tests of every consumer listed in
  the workspace guide; report each result.

Mapping the Law itself must not change in this task.
```

---

## Wave C

### C1 Sample release

```text
Task C1: build data/releases/0.1.0 for the domain "sgb1-mitwirkung"
(roadmap M5).

- Write concepts, norms and relations for §§ 60–67 and § 65a SGB I yourself,
  from the statute text only (gesetze-im-internet.de; record the
  quellenstand). Relations in knowledge carry no citations, so every
  evidence entry is authored by you. Mark each relation `origin: authored`.
  You may reuse a relation from knowledge only as `origin: imported` and only
  after the maintainer cleared the partial rights check (E8); then add the
  model count (answered, agree, asked), nothing else.
- No model texts, no quotes beyond the statute, no trust records.
- The release folder is self-contained: manifest, concepts, norms, relations,
  model-assessments, experts, expert-votes (empty), derived expert-status.
- scripts/release.mjs: writes manifest with sha256 per file, CHANGELOG.md
  entry and diff against the previous release (none for 0.1.0).
- data/releases/0.1.0/RIGHTS.md: sources, dates, licence CC BY 4.0.

Example relations to include: see the table in docs/roadmap.md, M5.
Run validation and release tests. Do not create a Git tag.
```

### C2 ELI and LegalDocML.de mapping

```text
Task C2: implement packages/core/src/standards/eli.ts using the findings
in docs/notes/a4-standards.md and the library from the remix zip (copy
single files from a scratch extraction, never the archive into the repo).

- map the fixed norm list sgb1_60 … sgb1_67 and sgb1_65a to an ELI or mark it
  "unresolved" (do not wait for C1),
- tests with fixed expected identifiers; no network access in tests,
- note the licence of every file you copy (the zip's package.json says MIT;
  code here is Apache-2.0; nothing CC BY-SA may enter data/). Never copy
  snapshot/ from the zip: it has its own restrictive notice.
```

### C3 PROV-O export

```text
Task C3: add `npm run export:prov` that writes the votes and ledger
entries of a release as Turtle using the terms listed in
docs/notes/a4-standards.md. Deterministic output: sort triples; test with a
fixed sha256 of the output for the fixtures from B4.
```

---

## Wave D

### D1 Explorer read view

> **Built on 29.11.2026** (`apps/explorer`, `packages/graph-*`). Do not run this prompt again. Still missing: blind
> mode, size budget, accessibility checks and an end-to-end test. Texts are German only (E21), so the language line
> below no longer applies. See the [roadmap](roadmap.md#als-nächstes).

```text
Task D1: create apps/explorer from the Jobcenter-Hilfe graph UI
(~/felixinberlin/jobcenter-hilfe/app/src/routes/wissenGraph). Read that
repo's AGENTS.md first; copy, do not modify it. That code is "all rights
reserved": copy only after the maintainer recorded the permission (E15).

- Preact + Signals, design tokens as CSS custom properties, de and en
  language files.
- Reads a release folder (0.1.0). Search, concept page, relations with
  evidence and validity, model assessment and expert status side by side
  with separate labels (see the example in docs/roadmap.md, M6).
- Keep: code splitting with a size budget check, a11y check, one e2e
  journey "search → relation → evidence".
- Add a blind mode that hides the model assessment until the vote is
  submitted (needed for the sample in roadmap Strang F), with a test.
- Remove everything specific to Jobcenter-Hilfe (cases, letters, forms).
```

### D2 Voting panel

> **Built on 29.11.2026** (`packages/vote-form`) as a trial. Do not run this prompt again. Still missing: a form for
> links to norms and an end-to-end test. The case-data check runs when the vote file is created, not while typing.

```text
Task D2: add the voting panel to apps/explorer.

- Form per choice with required fields from docs/expert-voting.md; inline
  messages from VOTE_PROBLEM_LABELS; the case-data check runs while typing.
- Shows the statement text from A6 before the first vote.
- Output: a preview and download of the vote JSON file for a maintainer to
  submit (decision E4). No account, no server, no upload.
- e2e test: choose "Gilt nur eingeschränkt" without citation → blocked;
  with citation → valid file preview.
```

### D3 Reference app

```text
Task D3: create apps/reference, a static page with no build-time server
dependency that reads one release folder and answers:
"Was muss vor einer Versagung wegen fehlender Mitwirkung passieren?"
It lists relations, evidence and expert status, and answers only for
`fachlich_bestaetigt` (use shouldAbstain from B5). For every other status it
visibly abstains and points to counselling services. Must work offline:
browsers block fetch() on file://, so embed the release into the page at
build time (or document a simple local web server). Test the abstention for
all four non-confirmed statuses and the confirmed case with synthetic votes.
```

### D4 Manual CI workflow

```text
Task D4: add .github/workflows/check.yml with `on: workflow_dispatch` ONLY
(no push, pull_request or schedule). Steps: npm ci, npm test,
npm run validate, npm run votes:check, node scripts/scan-publish.mjs.
Pin actions to a commit SHA. Do not start a run.
```

---

## R1 Pre-push review

```text
Task R1: review everything a push to the public origin would publish.

1. git log origin/main..HEAD (or all commits before the first push):
   list every commit, its author e-mail and changed files.
2. Run node scripts/scan-publish.mjs on that range and report findings
   by file, commit and rule only.
3. Read every new or changed doc for funding, personal or case material.
4. Check that no file comes from ~/wissengraph history other than through
   single-file copies named in commit messages.
5. Check that GitHub workflows only use workflow_dispatch.

Verdict: "ready to push" or a list of blocking findings. Do not push.
```

---

## Report template

```markdown
## Report: <task id>

**Branch:** (agent/<task-id>, plus any spike branches, with their last commit hash)
**Changed files:** (paths, one line each, with what changed)
**Sources used:** (repo, path, commit hash)
**Checks run:** (command → result; say plainly what could not be run)
**Open questions for the maintainer:**
**Proposed commits for main:** (Conventional Commit subject + files or branch commits to cherry-pick or squash, in story order)
**Risks or doubts:** (privacy, rights, behaviour changes)
```
