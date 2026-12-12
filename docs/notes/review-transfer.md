# Which legal statements survive a change?

Independent research note · 12 December 2026 · public replay baseline `603bc55` · releases 0.1.0–0.3.0

**Research question.** When can a reviewed statement be reused after a change? Start with one reform boundary. The release already contains two statements with the same predicate, norm, evidence and edge period that require opposite choices of date for their subjects in a paired test. A consumer cannot recover that distinction from those shared fields.

[Executable replay](../../scripts/review-transfer.mjs) · [regression tests](../../test/review-transfer.test.mjs) · [propagation control](../../packages/core/test/trustPropagation.test.ts)

From the repository root with installed workspaces and Node 24 or newer, run

```sh
npm run build:packages
node scripts/review-transfer.mjs
npm run check
```

The replay emits JSON including the full IDs, the two bounds witnessing each incompatibility and the feasible assignments. It reads committed data offline. All added code is experimental. It changes no release, vote, status or production answer. The evidence below distinguishes a release observation, a synthetic mechanism test and a proposal. Hypotheses are original combinations for this project, formulated during exploration of these data. They have no claim to worldwide priority or preregistration.

## What the system actually establishes

The [vision](../vision.md) makes a statement the unit of review. [The data model](../data-model.md) deliberately grants no general transitivity. [The model method](../model-method.md) first describes a consensus round with 69 stale tasks and 88 quarantined answers, then a different weighted selection process with carried support, recency and provider weights. Proposers may vote. Independence, the size of the provider discount and the incremental value of recency remain unestablished. Scores on admitted edges cannot measure recall of omitted edges.

[Release 0.2.0](../../data/reviews/release-0.2.0/README.md) changed the evidence base. Its builder checks quoted text and uses counterchecks on proposals. An interrupted round left 470 of 500 further cases open. [0.3.0](../../data/reviews/release-0.3.0/README.md) adds 137 source markers, including 54 enclosing elements, to the same graph. It gives no independent replication of the previous review. Of 666 relations, 591 have a machine-matched quotation and [all 666 expert states](../../data/releases/0.3.0/expert-status.json) are open. A textual match locates evidence. Entailment, missing exceptions and the intended time variable remain separate questions.

[Expert voting](../../packages/core/src/voting/expertVoting.ts) uses a draft quorum of three and two roles for confirmation. An objection can block confirmation. [The abstention function](../../packages/core/src/voting/abstention.ts) tests the relation ID, digest and status. [The reference app](../../apps/reference/src/mitwirkung.ts) adds a newer-date check by URL for two fixed relations. Its [three-valued checklist](../../apps/reference/src/fictional.ts) is separately authored. Neither three-valued evaluation nor voting supplies a reviewed interpretation of a transition. The [S14 restrictions](s14-legalruleml-rules.md) already recognize this distinction. Preserve them.

## H1 · Can the dates be assigned once per predicate?

**Selected hypothesis.** For the 30 June / 1 July pair, edge-specific assignment of each dated concept to one of two dates restores compatibility for every empty intersection in 0.3.0. No fixed subject-date choice per predicate and target norm can do so while retaining the other mapping to the same transition norm. A single unrecoverable intersection or a successful fixed assignment would falsify the corresponding part.

This tests representation capacity. It makes no adjudication about whether any recorded interval, label or citation is legally correct.

### Experiment and proof

Take the edge period and each recorded concept period as closed date intervals. Treat null bounds as open ends and absent periods as missing. Norm publication and retrieval dates are excluded. At this stage the sole question is whether all stated bounds can hold on one day. The intersection exists exactly when the latest start is no later than the earliest end. Necessity follows from the inequalities on any common day. For sufficiency choose the latest start, or the earliest end if all starts are open, or any day if fully open. Missing bounds can leave a case unresolved but cannot rescue a disjoint pair. The two offending bounds form a minimal explanation. A scan takes constant work per triple. The tests compare this rule with enumeration for all 216 triples of closed intervals on three days.

The scan used no predicate or citation filter. Four of 666 edges have an empty intersection. All four involve the same old concept and all four cite § 65a(2) sentence 1 SGB II. There are 23 edges with that precise citation. This concentration is one connected example, not four independent reform tests.

Let E be an earlier event on 30 June and D an observation on 1 July 2026. Keep the relation on D. Enumerate E or D for each concept endpoint, retaining every assignment that satisfies its recorded period. Norms have no event role in this experiment. ID prefixes below follow `rel:sha256:` in [relations.json](../../data/releases/0.3.0/relations.json). The bounds come from [concepts.json](../../data/releases/0.3.0/concepts.json).

| ID | Predicate | Compatible subject, object dates | Single-day interpretation |
|---|---|---|---|
| `3325e063` | related_to | (E,E) or (D,E) | empty |
| `64833dfe` | governed_by | (E,–) | empty |
| `b3ea6b4e` | supersedes | (D,E) | empty |
| `c227ae97` | related_to | (E,D) | empty |
| `eda70fd6` | governed_by | (D,–) | control, overlap |

**Counterexample.** The two governed_by rows both start on 1 July, point to `norm:sgb2_65a2` and have identical evidence. The first subject ends on 30 June. The control subject begins on 1 July. A fixed subject role must choose E or D. Each choice excludes one row. Allowing either role without recording which one was reviewed preserves retrieval but leaves the interpretation unresolved. A role on the old concept alone would also fit these four observations. They give no evidence that every edge needs a new field.

Move only E to 1 July and all four previously disjoint rows lose their assignments. Omit E and the replay asks for the missing date on all four. Keep E on 30 June and one row still has two valid assignments. **Feasibility does not identify meaning.** For succession the earlier date might denote a predecessor version. The mathematical witness alone cannot tell us that it denotes an event.

The distinction has textual support. [§ 65a SGB II](https://www.gesetze-im-internet.de/sgb_2/__65a.html) uses the start of a benefit period in paragraph 1, the occurrence of an event in paragraph 2 and a prior warning in paragraph 3. This is a reason to test named roles. It gives no general warrant to interpret old concepts as event conditions. Changing the release's knowledge date cannot distinguish two events evaluated using the same snapshot.

### Why two obvious fixes fail

[relationsAt](../../packages/core/src/knowledge/relationsAt.ts) evaluates only the edge. [releaseToPackage](../../packages/core/src/graphPackage/index.ts) drops concept validity. [appliesAt](../../packages/package-view/src/index.ts) delegates to the edge classifier. The replay compares both sets of returned IDs exactly.

| Date | Edge applies | At least one concept outside its period | At least one missing concept period | Both |
|---|---:|---:|---:|---:|
| 2026-06-30 | 544 | 54 | 341 | 20 |
| 2026-07-01 | 587 | 23 | 343 | 7 |
| 2026-12-11 | 587 | 12 | 343 | 3 |

The middle columns overlap. The 12 are review leads, not 12 established errors. Edge filtering cannot certify simultaneous applicability. Intersecting every interval deletes all four transition examples forever, including the explicit succession link. The [advisory propagation engine](../../packages/core/src/trust/propagation.ts) already intersects spans in `reach`. The new synthetic test gives it two reviewed mappings with the same start and norm. It selects the later concept, reports `TARGET_NOT_IN_FORCE` for the older one and returns `complete: true`. That flag describes completion under its traversal rules. Using it to certify transition coverage would be unsound. A directly pinned edge can still be selected separately.

**Prior work and delta.** [Temporal graph queries](https://documentserver.uhasselt.be/handle/1942/34583) already handle simultaneous validity. [LegalRuleML](https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/os/legalruleml-core-spec-v1.0-os.html) distinguishes the temporal characteristics of rules. [Catala](https://arxiv.org/abs/2103.03198) supports explicitly programmed statutory computations. The contribution here is a cheap test that produces a minimal conflicting pair and candidate date assignments before anyone writes an executable rule. The result supports a review tool. It refutes automatic conversion from predicate and target alone.

## H2 · Do expert decisions bind all material inputs?

**Hypothesis.** A separate fingerprint of the two concept records and reviewed date roles will flag at least one change hidden by a stable vote digest in 0.1.0 → 0.2.0, with zero new flags on the marker-only control. Fail if either condition is violated.

[Agent consensus](../../packages/core/src/knowledge/agentConsensus.ts) already fingerprints endpoint snapshots. [relationDigest](../../packages/core/src/voting/relationDigest.ts) for human votes binds endpoint IDs, predicate, period, scope and normalized citation locations and dates. It cannot see definitions, concept periods, quotation content or source bytes. This asymmetry matters before collecting real votes. [The roadmap](../roadmap.md) already acknowledges dependence on manually advancing source dates.

The replay recomputes and checks every released assessment digest, then compares common IDs with equal digests. The extra stamp includes the old digest, the ordered concept IDs, labels, definitions, validity and a role map. Historic releases supply an empty role map.

| Release pair | Same ID and digest | Changed extra stamp | Cause |
|---|---:|---:|---|
| 0.1.0 → 0.2.0 | 68 | 42 | concept validity added, zero label or definition changes in this subset |
| 0.2.0 → 0.3.0 | 666 | 0 | markers only |

In a separate synthetic test three verified profiles approve a statement. Changing a concept definition from blue to red leaves the production tally confirmed and `shouldAbstain` false. The stamp changes. There was **no real vote reuse**. Adding metadata may clarify a claim without changing its truth. All 42 warrant a dependency check, automatic revocation has no demonstrated benefit.

[Doyle's truth maintenance](https://www.sciencedirect.com/science/article/pii/0004370279900080) records justifications. [Mokhov et al., §5.2](https://doi.org/10.1017/S0956796820000088) use verifying traces for incremental builds. Apply their dependency discipline to review reuse. The prototype covers only direct concept context. A deployable record would pin reviewed source fragments, roles, policy version and explicit exception dependencies too. Changed or missing dependencies should route a proposed reuse to review. A matching stamp cannot detect omitted dependencies or authorize an answer. Keep original votes immutable and compare against a whole-release hash baseline, which would invalidate even the marker-only control.

## H3 · Does better triage survive a change of objective?

**Hypothesis.** At the roadmap's 68 explicit model disagreements, taking sharper parallel pairs first and filling the remaining slots uniformly from dissenters increases both removed IDs and removed IDs excluding editorial redundancy. Require improvement on both measures. This retrospective hypothesis fails.

The predictors use only 0.1.0. The outcome is absence of the old triple ID in 0.2.0. Of 668 old IDs, 127 disappeared, including 22 classified as redundant in [the review file](../../data/reviews/release-0.2.0/relations.json). Two old IDs lack a matching review and are counted in ID churn. Replacing a type or norm changes the ID. A changed definition can leave it intact. This is a measure of editorial work, with no expert labels. The later model review cannot be assumed blind to earlier signals.

| Selection of 68 | Removed IDs |
|---|---:|
| Uniform, expectation | 12.93 |
| Uniform within the dissent set's predicate quotas, expectation | 13.72 |
| [Centrality queue](../../packages/core/src/knowledge/relationTriage.ts) including related_to | 8 |
| Any reject or counterproposal | 26 |
| Lowest model score, uniform cutoff ties | 27 |
| Sharper parallel pair first, then dissent, expectation | 34.31 |

The centrality algorithm targets reach. Churn is a different task. The [roadmap's full 89](../roadmap.md) includes 21 additional validity disputes. The public release collapses them into 24 non-dissenting edges of unspecified period. Ten of those 24 disappear. With the recorded 21-of-24 membership constraint the public bound is 33–36 removals. The 580 unanimous rows with at least three responses still contain 98 removals, including 13 redundant ones.

**Ablation.** Existing triage finds 26 sharper parallel pairs. All 22 removals there are redundant. The [builder](../../data/reviews/release-0.2.0/build.mjs) explicitly requires a sharper surviving edge for redundancy. The apparent win largely reproduces that selection rule. Among 58 remaining dissenters, 17 disappear. The combined expectation is 22 + 42 × 17/58. Excluding redundant removals, the combined policy gets **12.31 versus 17** for dissent alone. The ordering reverses. This rejects the joint hypothesis on this transition. It does not show that model disagreement predicts legal mistakes or that removing redundancy has zero value.

[Query by committee](https://aclanthology.org/D08-1112/) uses disagreement to acquire labels. [Active testing](https://arxiv.org/abs/2103.05331) addresses efficient evaluation under costly labels. Separate the work queue from the evaluation sample. Put mechanical redundancy in an editorial queue. Blindly sample all predicate and support strata with recorded inclusion probabilities, retaining a uniform control. Count independently adjudicated material corrections per expert hour, including time spent abstaining. Cluster uncertainty estimates by reform or shared provision. The roadmap's proposed blind sample of unanimous edges estimates only that subgroup.

## Architectural assumptions to test

1. **Keep one release projection for dates.** Preserve concept periods through the read path. Return edge status, endpoint conflicts, missing inputs and historical references separately. Reuse the current classifier. Do not silently drop old nodes, infer a time role from a citation, or convert an open review into a decision. A separate temporal database or general solver would add no power to this bounded test.
2. **Make reuse explicit before accepting live votes.** Trial a small companion record keyed by relation ID and digest, with reviewed roles and dependencies. Derive the consumer view and change queue from it. Retain the source ledger for provenance. Defer changing the public vote schema until an external reviewer can distinguish a meaningful edit from metadata enrichment.
3. **Stop tuning the wrong objective.** Freeze new score weights, centrality bonuses and connector work for this experiment. The [existing connectors](../integrations.md) can remain consumers. No evidence here justifies removing them. The 15/10/5 bonuses in the centrality queue and the model weighting profile have no demonstrated marginal benefit for the proposed endpoint. Test those against cheap baselines before spending on more rounds.

## H4 · Can graph assistance improve verification at reform boundaries?

**H4, prospective.** For previously unseen reforms, showing minimal conflicting intervals, paired date examples and changed review dependencies will reduce median expert minutes per correctly localized material change by at least 25% relative to the strongest of a conventional provision diff, the existing drift queue and dated fixtures, without losing any adjudicated critical change detected by any baseline. The 25% threshold is a proposed research criterion. The [amendment pilot](../../experiments/amendments/README.md) did not measure reviewer performance.

Freeze the code and exclude the entire § 65a family used in discovery. Use implementations from two independent open-source projects and hold the source material and adapters constant across arms. Start with ten unrelated amendments, each with a before/on/after example, a missing-date variant and an unchanged control. Include at least one transition governed by a date other than the event. Have two external specialists independently label the relevant date, affected statement and downstream artifact from primary sources, with disagreements recorded and a third adjudicator. Blind them to the algorithms. Randomize comparable packets across reviewers and arms, with no reviewer seeing the same amendment twice. Log time, misses, false alarms, unanswered cases and mistaken carryovers. Report paired per-amendment differences and uncertainty. Ten clusters are a feasibility pilot. Size a confirmatory study from its variance. Stop on a critical miss, or if abstention alone explains the speedup.

This is one application within the [open research agenda](../roadmap.md#offene-forschungsfragen). Evaluate review reuse, provenance and temporal representation independently. A positive H4 result alone could not justify changing the graph schema. Keep negative outcomes, counterexamples and the simpler baselines available for replication.
