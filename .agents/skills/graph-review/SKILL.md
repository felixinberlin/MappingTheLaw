---
name: graph-review
description: Sharpen, add, or audit legal graph relations, definitions and periods, count outside model votes (such as graph-studio), and build a Mapping the Law data release using deterministic statute-quote checks and blind or informed model second checks. Use when evolving relations, reducing related_to, importing model proposals, connecting isolated concepts, or preparing a new data/releases/<version> build.
---

# Graph Review & Release Build

Workflow for sharpening `related_to` relations, fixing structural inconsistencies, connecting isolated concepts, counting outside model votes, running blind A/B model checks, and rebuilding a deterministic release in Mapping the Law. Release `0.4.0` (`data/reviews/release-0.4.0/`, rounds 4 and 5) is the worked example.

## 0. Where to Work

- **Worktree, not the main checkout.** Knowledge and Jobcenter-Hilfe link the packages of `~/felixinberlin/mappingthelaw`, so that checkout stays on `future-main`. Work in a worktree on an `agent/…` branch from `future-main` (`git worktree add ../mtl-<topic> -b agent/<topic> future-main`, then `npm ci --prefer-offline` and `npm run build:packages` there). After the `--no-ff` merge, run `npm run build:packages` in the main checkout. Never leave the main checkout on a side branch.
- **This repository is public.** No case data, letters, names or customer numbers. No push and no deploy unless Félix asks; `main` only with his explicit consent.
- **Sources stay read-only.** Never edit, install in or commit to `~/felixinberlin/graph-studio`. Saved statute XML comes from `~/Jobcenter-research/` (GII archive of the release, RIS files). Programs call RIS at most once per second.

## 1. Pre-flight & Predicate Discipline

1. Read `AGENTS.md`, `docs/data-model.md`, and the latest `data/reviews/release-<ver>/README.md`.
2. Inspect thematic review packages first (e.g. `data/reviews/brennholz/statements.ts`). **Do not sharpen** `related_to` edges that were intentionally kept open because case-by-case or cross-book rules prevent a stricter single relation.
3. Follow the domain modelling lessons established in Release `0.4.0`:
   - **Forms vs. facts:** Official forms or attachments use `Formular --[evidence_for]--> Sachverhalt/Größe`, never `Größe --[part_of]--> Formular`.
   - **Administrative act vs. legal consequence:** A `Bescheid` (`Verwaltungsakt`) is not a subtype (`broader_than`) of the substantive legal consequence it enforces.
   - **Parallel statutory prerequisites:** Conditions listed side-by-side in a single provision (e.g. `§ 74 Abs. 1 Satz 1 SGB II`) do not `requires` each other.
   - **Duties arising by law:** A repayment duty that arises by law does not `requires` the decision that fixes its amount (`§ 50 SGB X`).
   - **Exclusion is not exception:** Something that rules a status out (assets vs. need) is not `exception_to` it; deductions that reduce income are not `exception_to` income.
   - **Multi-edge hygiene:** Never keep `close_match` alongside `exact_match`, or `related_to` alongside a sharper predicate between the same concept pair.
   - **Form asks for a proof (`asks_for`, since 12.12.2026):** `Vordruck --[asks_for]--> Nachweis` is copied from a form, not judged. It belongs to consumer layers on top of a release (knowledge), not to the releases, which do not use it. Keep it apart from `evidence_for` (what the proof shows) and `requires` (a legal dependency).
   - **`governed_by` is many-to-many:** no minimum or maximum on either side, and a concept without a norm can be the right result (record why). Judge every proposed edge on its own; how many edges the concept or the norm already has is no argument either way. Three questions decide: does the provision directly govern the concept as defined (not just mention it), does the applicability period fit, and does the link add distinct legal information? A coarser provision next to a more specific one usually fails the third; no program checks this. Read [`docs/governed-by.md`](../../../docs/governed-by.md).
   - **No promise words:** Keep user-facing descriptions free of `"rechtssicher"`, `"garantiert"`, or `"immer"` as legal promises.
4. **Keeping is a result.** A `related_to` stays when the law only shows that two topics are close. Report how many stay and why, rather than forcing a sharper type.

## 2. Outside Model Votes and Proposals

An outside tool (e.g. graph-studio) that votes on every relation counts as **one more model vote, with no special weight** (Félix, 12.12.2026):

| Action | Counts in `model-assessments.json` |
| --- | --- |
| approve | asked +1, answered +1, agree +1 |
| alternative, change_norm, restrict_scope | asked +1, answered +1, counterProposal +1 |
| remove_redundant | asked +1, answered +1, reject +1 |
| abstain | asked +1 only |

- Relations without an assessment get a new entry. Recompute `agreement` (`disputed` when reject or counterProposal > 0). Keep `score`/`band`: they come from the 0.1.0 profile.
- **Licence:** graph-studio data is CC BY-SA, ours CC BY. Import only ids, actions, triples, norm citations and periods (`studio-vote.json`), never its prose. Write all notes in your own words.
- **Say whether it was blind.** Compare its votes with the earlier `review.json`; graph-studio agreed with it in 642 of 666 cases, so the README calls it neither blind nor independent.
- Its counter-proposals and new relations are only proposals. They go through the same pre-check and blind check (sections 3 and 4). Record declines before the check with a reason (`new-relations.json`, `declined` in the round file).

## 3. Pre-Validating Proposals Before Any Blind Check

Validate every candidate offline in Node before launching blind reviewers:
- **Quote check (`scripts/lib/statutes.mjs`):** Run `checkQuote(laws, citation, fragment)` against `<gii-xml-folder>` (`gesetze-im-internet.de` XML archive). Fragments must be verbatim consecutive substrings (≥ 4 words, no ellipsis `...`).
- **Explicit citation in proposals (`build.mjs`):** `locate(fragment)` only searches quotes already stored in the base release. Always attach an explicit `citation` field to proposals touching provisions outside the base corpus, and resolve via `(proposal.citation ? citation(proposal.citation, proposal.fragment) : null) ?? locate(proposal.fragment)`.
- **Concept validity:** Check `overlaps(applicability, concept.validity)` on both `s` and `o`.
- **Sequential cycle check:** Simulate changes in order across `broader_than`, `part_of`, `requires`, `supersedes`, and `exception_to`; reject anything that closes a new cycle. Release 0.3.0 already holds one mixed cycle (Verwaltungsakt → Widerspruchsbescheid → Widerspruch → Verwaltungsakt); the builder tolerates exactly the cycles of the base release.
- **Duplicates:** A proposal whose triple already exists adds its evidence to the existing relation, and the old relation goes.

## 4. Preparing Truly Blind A/B Packets

- **Deterministic A/B blinding:** Order `optionA` vs. `optionB` from `SHA-256(key)` (e.g. first hex nibble `< 8` → `optionA` is the proposal, otherwise `optionB`). Store the secret key mapping only in scratch outside the batch files given to reviewers.
- **Endpoint direction formatting:** When formatting the existing relation (`old`) for `change` proposals that reverse direction (`s ↔ o`), look up labels from `old.s` and `old.o`, never from the proposal's `s` and `o`.
- **Enclosing subsection text (`unitText` trap):** Calling `unitText(laws, address)` on a sentence-level citation (`§ 41a Abs. 3 Satz 1 SGB II`) returns *only that single sentence*, which causes blind reviewers to answer `offen` when the relation depends on neighboring sentences (`Satz 2–5`). Always include the enclosing `Absatz` (or full `Paragraph` when short) in each case's `statutes` array alongside specific provisions.
- **Removals need context.** A case "this relation goes" fails without the sharper relation that makes it redundant; show that relation in the packet.
- **Strict isolation:** Blind reviewer subagents (read-only) must read **only** their assigned batch file (never `data/releases/*` or `data/reviews/*`) and return `{ case, pick: "A" | "B" | "offen", fundstelle, fragment, note }` with an exact verbatim consecutive quote (or `""` when `statutes` is empty or `pick === "offen"`). No proposer notes, no hint who proposed what.
- **Scale:** at most four reviewer subagents at once, each with a topic batch; spawn them only when Félix asked for blind subagents or the plan he approved says so.
- **Adoption:** the reviewer picked the proposal, and for anything that states something new its fragment stands at the cited provision. Removals and period changes need the pick only. `bisher` and `offen` keep the old state and stay listed in `review.json`.
- **Fix the rule first (round 8):** write the adoption threshold, the counted providers and the packet hashes down before the first vote. Mix in a few control cases that are known to be wrong; they are never adopted and show whether a reviewer agrees with everything.
- **Show the norms a concept already has:** for a new `governed_by` edge, list the concept's existing governing norms in the case and ask whether the edge adds distinct legal information. Name them as context only, so they do not hint which option is the proposal. Rounds 7 and 8 did not ask this.
- **Publish what makes the count checkable:** packets and original vote files with their quotes belong in `data/reviews/round-<N>/`, and the builder recounts them. Leave out prompts with local paths.
- **No results from private repositories:** never write votes or notes from `knowledge` into a round file, not even as the reason for a control case. The publish scan does not catch this. If it happens before a push, amend the commit; a later commit leaves it in the history.
- **Not independent:** reviewers from the same model family as the proposer are blind, not independent. Say so in the README.

## 4b. Informed Reviews (rounds 9 and 10, Félix's preference since 22.12.2026)

Félix prefers reviewers who get all tools, sources and earlier decisions over blind ones; results are better for definitions, periods and overlaps. Prompt: [`docs/agent-prompts.md`](../../../docs/agent-prompts.md#informed-review-rounds-9-and-10). Worked example: `data/reviews/round-10/`.

- **Call it informed, never blind.** Only the votes of the running round stay hidden: tell reviewers not to open the vote folder before their own file is saved.
- **Rule before votes:** `rule.json` with counted providers, threshold and the SHA-256 of each case file. After the first vote neither cases nor rule change; new ideas go to a later round.
- **`fix` is never an adoption**, even when every reviewer answers `fix`: their texts differ. The first tally of round 10 counted 19 such cases as agreement. Test a tally with made-up votes for every answer type, two equal `fix` answers included.
- **Equal wording between two vote files** would be a sign of copying; compare texts before trusting high agreement.
- **Links offered next to a definition count on their own.** List those whose concept keeps its old definition; they need a second look later.
- **Different periods for an agreed link** give `unspecified`, not one side's date.
- **Changed period, new count:** votes on the old period do not count for the new one. Replace the entry in `model-assessments.json` and keep the old counts in `review.json` (`earlierAssessment`).
- **A removed link hands its quotes on** to the most precise remaining link that covers them; the build fails if one would be lost.
- **Same provision under two keys** (a paragraph with a single sentence): not a vote but a maintenance decision by Félix, recorded in `decisions.json`.
- **Offers from outside lists** (graph-studio) are often based on an older release. Compare with the current one first: of 78 offers on 22.12.2026, 41 were already there and 25 were coarser doubles.

## 4c. Read the Finished Release Before Publishing (22.12.2026)

After the build, one outside model reads the finished release against the statutes, not the votes. In 0.6.0 this found 21 points after ten rounds and a green build. Check each point at the source yourself, then record it in `corrections.json` with its reason; votes stay untouched.

- **An adopted link can lend authority to a wrong old definition.** When a definition stays open, read it next to its new links before publishing.
- **Expired rules:** the archive holds today's wording only. For a link that ended, quote words found in both versions, or the repealing provision. A matching quote does not prove the wording applied then.
- **A sentence can start with "§".** Counts before 22.12.2026 missed it. Current data uses the new count; frozen rounds and old builds call `loadLaws(folder, { provisionStarts: false })`.
- **A period changed by the build itself has no votes:** set the model count to zero, keep the old one in the record.
- **Exceptions are evidence of their own** (0.7.0): one citation each, its note starting with "Ausnahme:" or "Entsprechende Anwendung:". Text appended to another note changes neither the digest nor the diff, and exports lose it. "Gilt entsprechend" is often a second route, not an exception.
- **The diff must name every kept relation whose JSON changed.** Let the builder assert it.
- **A need that enters the calculation of Hilfebedürftigkeit cannot require it.** Read both definitions in the direction of the link.
- **"The quote moved" means its words are still there,** not only its citation.

## 5. Status Fields Stay Separate

- Model judgments go into `model-assessments.json` and `review.json` only, never into `expert-votes.json`.
- Every relation keeps `evidenceStatus: "ausstehend"`, and expert status stays `offen` (derived by `tallyRelation` from the release's own, empty, expert votes).

## 6. Deterministic Rebuild, Coupled Counts & Commit Order

1. **Immutability:** a release that has been pushed or deployed is never changed; changes go into a new `data/releases/<next>/` with its own builder that first checks the base release against its manifest. An unpublished release may be rebuilt by its own builder while rounds are added.
2. Keep earlier `round-*.json` files untouched as audit records. Add `round-<N>.json` and record `round<N>` in `review.json`, superseding re-reviewed entries in `review.statements` without duplicates.
3. Build packages, rebuild the release twice (same bytes), verify all citations, and validate schemas:
   ```sh
   npm run build:packages
   node data/reviews/release-<ver>/build.mjs --gii <gii-xml-folder> --xml-dir <ris-folder> [--xml-dir <other-ris-folder>]
   node scripts/statute-check.mjs --gii <gii-xml-folder> [--gii <later-folder>] --release data/releases/<ver>
   npm run validate
   ```
   Laws saved on another day (BEEG and VwVG: `gii/2026-12-22`) go in with a second `--gii`; their entry in `sources.json` carries its own `retrieved` date, and the citation parser must know the law (`normParser.ts`, `LAW_SLUG`, `DEFAULT_KNOWN_BOOK_MAX_SECTION`).
   The four RIS files of 0.3.0 lie in two folders (SGB II in `ris/2026-11-29`, SGG, SGB XII and GrusiGV in `ris/2026-12-11`); repeat `--xml-dir`.
4. **Builder traps:**
   - Never `import` another release's `build.mjs`: importing runs it. Copy constants such as the RIS source list.
   - Older norm keys do not always follow the pattern (`sgb10_37` = § 37 Abs. 2 SGB X); a whole-paragraph norm with a colliding key gets `_ges`.
   - In a fresh worktree `test/site-menu.test.mjs` needs `apps/demo/dist`: run `npm run build` once before the first `npm run check`.
5. **Coupled count files:** Update these together in the same `data:` commit as `data/releases/<ver>/*` so every commit passes `npm run check` on its own:
   - `apps/demo/src/StartPage.tsx` (German and English norm, relation, and ELI-marker counts)
   - `apps/demo/test/graphSource.test.tsx`
   - `apps/explorer/test/Explorer.test.tsx`
   - `test/site.test.mjs`
6. **Switching the site to a new version** (one `feat(site):` commit, pattern of `02b64f2` and `fd03a94`): `packages/release-data/index.js`, `apps/reference/src/release.ts`, `apps/demo/src/standards/releaseLinks.ts` (`earlierReleaseVersions`), `schemas/openapi/release.openapi.json` (paths of the new version), `apps/demo/test/StandardsPage.test.tsx`, `apps/reference/test/mitwirkung.test.ts`, `test/site.test.mjs`, plus the count files above.
7. Follow with a `docs:` commit updating `data/reviews/release-<ver>/README.md`, `README.md`, `README.en.md`, `data/README.md`, `docs/roadmap.md`, `docs/graph-ausprobieren.md`, `docs/graph-weiterentwickeln.md` and, for a new voter, `docs/model-method.md` (avoiding `scan-publish.mjs` trigger words in `docs/*.md`).
8. Run `npm run check`, `npm run votes:check` and `npm run scan -- --range future-main..HEAD` before merging `--no-ff` into `future-main`, then `npm run build:packages` in the main checkout.
9. **Consumers:** knowledge takes a release as a snapshot edition (`mtl-<ver>` with dashes, `scripts/mtl-release.mjs` there) and may hold its own layer on top (`EditionSettings.layer`, `checkLayer` in `packages/core/src/knowledge/graphSnapshot.ts`): only statements that touch a node the release lacks. Between two release nodes the release decides. A new relation type for a layer still needs `REVIEW_PROPAGATION`, `package-text`, `graph-viewer`, `graph-canvas`, the explorer's English words, the SHACL shapes and `apps/demo/test/predicates.test.ts`.
10. **Report** to Félix in plain words: counts before and after, what was adopted, declined or left open and why, the doubtful cases, and that no expert has reviewed anything.
