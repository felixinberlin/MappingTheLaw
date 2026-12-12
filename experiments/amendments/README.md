# When does a legal change break a calculation?

12 December 2026 · Mapping the Law 0.3.0 · local technical pilot · synthetic inputs only

**Finding.** The operation following a changed rule can mask an incorrect intermediate value. A February-only test of final dates passed every implementation despite ten incorrect presumed receipt dates. A September test exposed twelve late filing dates in one library. A separate calculator applied the new housing cap in its 2025 mode. The errors were present in pinned external code. No one has independently adjudicated these findings.

[Reproduce the study](reproduce.md) · [machine-readable observations](observations.json) · [date observations](deadline-observations.json) · [tests](../../test/amendment-audit.test.mjs) · [original hypotheses and H4](../../docs/notes/review-transfer.md)

## Study order and denominators

We searched public GitHub repositories by declared scope. The six selected projects are a convenience sample. They are separate from Mapping the Law. Shared ancestry and correlated errors remain possible. A calculator year, test input or second language implementation never adds an independent project. Each locally locked document records the selection stage. [Hashes](SHA256SUMS) detect editing relative to the record. They supply no external timestamp or independent preregistration.

| Stage | Fixed before | Result |
| --- | --- | --- |
| [A · earnings](protocol.md) | Source inspection and execution | 0 mismatches in 34 inputs × 4 paths in 3 projects. No historical 2023 mode tested. |
| [A · secondary](protocol.md) | Same | Base amounts agree. One conditional component gap, quantified below. |
| [B · housing](housing-protocol.md) | Execution, after inspecting code | 3 of 7 historical amounts too low, 0 of 7 July 2026 mismatches in one project. |
| [C · post](deadline-protocol.md) | Source inspection and execution in the second domain | 0 late or early dates over 98 February outputs. 10 intermediate errors. 6 separate state controls pass. |
| [C2 · September](deadline-extension.md) | Execution, after seeing source | 12 late dates among 30 in one library, 0 among 30 in each comparator. |
| [C3 · replication](replication-protocol.md) | Inspecting or running the Python port | All 58 ordinary pairs and 10 new August pairs agree across ports. |
| [Mechanism check](intervention-protocol.md) | Changing isolated copies after diagnosis | Only the predicted fields change. |

The primary earnings and deadline outcomes were both null. Both material effects arose in targeted extensions. Their proportions describe constructed panels only. There is no basis for a population error rate, a significance test over rows, or an estimate of actual missed claims. All findings concern code at the pinned revisions. We made no submissions, tested no live service and inferred no financial injury.

## A · A suspected earnings error did not reproduce

For an ordinary worker over 25 with no excess expenses, [§ 11b(2)–(3) SGB II](https://www.gesetze-im-internet.de/sgb_2/__11b.html) fixes the lower transition at €520. The [July 2023 amendment](https://www.buzer.de/gesetz/2602/al0-177765.htm) raised the marginal allowance in the next bracket to 30% ([BMAS](https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2022/das-aendert-sich-2023.html)). At €1,000 gross the ordinary allowance increased from €280 to €328. That €48 is a reference contrast. All tested paths implement the newer schedule across the panel, including €556 and €603. The earlier formula was injected into one *observation copy* as a sensitivity check. The audit isolated exactly that €48 discrepancy.

We invoked the [Leipzig pure export](https://github.com/zeekrey/buergergeldrechner-leipzig/blob/fab1e607bf06e4eb237bdd07f64d355072670409/packages/calculation/src/calculation.ts#L434), [Python CLI](https://github.com/smlfg/buergergeld-cli/blob/11e5e527bb542308dbe95a1aaf1a2226a9443a10/src/buergergeld/rechnen.py#L58) and [household module](https://github.com/daneb255/Haushaltskassenrechner/blob/38653bb1c2d8f2f74b696cb5e0e679fedf695da4/src/calc/grundsicherung.ts) in both year modes. Only the Leipzig allowance export was isolated. Its year is unverified, so it contributes a formula comparison only. The CLI has a 2026 calculation. No tested year selector covered 2024. The [boundary arrays](audit.mjs) are synthetic reference checks, including days before, on and after a change, unaffected inputs and missing dates.

**Secondary result.** A single parent with one eligible child, €600 recognized housing including heating and only child benefit as income has the following 2026 components under the stipulated conditions.

| Age | Base payment after child benefit | Separate supplement | Combined payment | CLI amount | Household calculation |
| --- | ---: | ---: | ---: | ---: | ---: |
| 4 | €1,463.68 | €25 | €1,488.68 | €1,463.68 | €1,488.68 |
| 8 | €1,361.56 | €25 | €1,386.56 | €1,361.56 | €1,386.56 |
| No child | €1,163 | €0 | €1,163 | €1,163 | €1,163 |

We used [standard amounts](https://www.gesetze-im-internet.de/sgb_12/anlage.html), [§ 20](https://www.gesetze-im-internet.de/sgb_2/__20.html), [§ 21(3)](https://www.gesetze-im-internet.de/sgb_2/__21.html), [§ 11](https://www.gesetze-im-internet.de/sgb_2/__11.html) and BA benefit notices for [2025](https://www.arbeitsagentur.de/news/kindergeld-kinderzuschlag-2025) and [2026](https://www.arbeitsagentur.de/news/kindergeld-steigt-2026). For age four, €563 + €357 + 36% × €563 + €600 − €259 yields the base. [§ 72](https://www.gesetze-im-internet.de/sgb_2/__72.html) adds the supplement for these children. It started at [€20 in July 2022](https://www.arbeitsagentur.de/datei/einlegeblatt-zum-merkblatt_ba147514.pdf#page=1) and [rose by €5 in January 2025](https://www.buzer.de/gesetz/2602/al0-210211.htm). Hence the full €25 gap cannot be attributed to the 2025 amendment. The [CLI calculation](https://github.com/smlfg/buergergeld-cli/blob/11e5e527bb542308dbe95a1aaf1a2226a9443a10/src/buergergeld/rechnen.py#L436) matches the base. The supplement is absent from the [listed exclusions](https://github.com/smlfg/buergergeld-cli/blob/11e5e527bb542308dbe95a1aaf1a2226a9443a10/src/buergergeld/werte.py#L147-L157). Classify this as a coverage question if the amount is used as a total. A confirmed scope error would require that output contract.

## B · The same rent cap appears on both sides of the amendment

[Old and new § 22(1)](https://www.buzer.de/gesetz/2602/al241482-0.htm) and [the consolidated text](https://www.gesetze-im-internet.de/sgb_2/__22.html) distinguish ordinary first-year accommodation costs before July 2026 from the new limit of 1.5 times the locally appropriate amount. Use **two fresh claims**, each a single adult without income, move, special exception or other change. [The full assumptions](housing-protocol.md) matter. Reasonable heating is separate.

The [year control](https://github.com/daneb255/Haushaltskassenrechner/blob/38653bb1c2d8f2f74b696cb5e0e679fedf695da4/src/components/Inputs.tsx#L250-L256) offers 2025 and 2026. [The handler](https://github.com/daneb255/Haushaltskassenrechner/blob/38653bb1c2d8f2f74b696cb5e0e679fedf695da4/src/App.tsx#L58-L66) carries the year, yet [the call](https://github.com/daneb255/Haushaltskassenrechner/blob/38653bb1c2d8f2f74b696cb5e0e679fedf695da4/src/calc/haushalt.ts#L152) omits it and [the function](https://github.com/daneb255/Haushaltskassenrechner/blob/38653bb1c2d8f2f74b696cb5e0e679fedf695da4/src/calc/grundsicherung.ts#L63-L69) caps both years. We ran the complete calculation function. The annual input cannot distinguish January from July 2026. We scored the 2026 setting only for July.

| Same €600 local limit and €100 heating | 2025 expected | 2025 observed | July 2026 expected and observed |
| --- | ---: | ---: | ---: |
| €900 gross cold rent | €1,563 | €1,563 | €1,563 |
| €901 | €1,564 | €1,563 | €1,563 |
| €1,100 | €1,763 | €1,563 | €1,563 |

At €1,100 the calculated residual after housing falls from €563 to €363. With €80 heating the discrepancy remains €200. Setting the local limit to zero, the documented off switch, restores each historical value. Subtract the off result from the on result in each year, then subtract 2025 from 2026. This removes any flat annual change. Expected differences are €0 below and at the cap, −€1 at €901 and −€200 at €1,100. Observed differences are all zero.

[The graph](../../data/releases/0.3.0/relations.json) supplies the dated maximum-limit relation `ffc94520…` and [the core](../../packages/core/src/knowledge/relationsAt.ts) selects its interval. The adjacent grace relation `ba30e37d…` points to the same norm with unspecified time. Using that edge would require abstention on timing. The [marker](../../data/releases/0.3.0/eli-markers.json) matches the enclosing paragraph. Neither the ELI expression date nor the source retrieval date establishes applicability. The review remains open and the core requires abstention. An analyst supplied the interpretation, exceptions, prior rule and binding to application inputs. The result establishes a historical-mode inconsistency in this revision. It cannot date the introduction of the defect. This reform shares the enactment used in § 65a discovery and is excluded from independent H4 replication.

## C · A correct four-day constant can still produce a late deadline

The held-out domain was domestic ordinary post under German social law. Assume known posting date equal to document date, proper instructions, no disputed or later delivery and no formal service. The [amendment to § 37 SGB X under Article 33 PostModG](https://www.buzer.de/gesetz/3086/al210341-0.htm) changed the ordinary lag from three to four calendar days in January 2025. [Current § 37(2)](https://www.gesetze-im-internet.de/sgb_10/__37.html) and [DRV guidance](https://rvrecht.deutsche-rentenversicherung.de/SharedDocs/rvRecht/01_GRA_SGB/10_SGB_X/pp_0026_50/gra_sgb010_p_0037.html) support retaining a weekend receipt date. [BSG B 14 AS 12/09 R](https://www.anwalt24.de/urteile/bsg/2010-05-06/b-14-as-12_09-r) concerned the predecessor three-day rule. The objection period is [one month](https://www.gesetze-im-internet.de/sgg/__84.html). [§ 64(2)–(3) SGG](https://www.gesetze-im-internet.de/sgg/__64.html) supplies the corresponding date and moves the **end** forward from a weekend or public holiday. These assumptions exclude tax proceedings and general administrative law.

**One witness.** Post on Tuesday 2 September 2025. Four days later is Saturday 6 September. The corresponding date is Monday 6 October. The [JavaScript function](https://github.com/moersberger-cmd/fristen-rechner-de/blob/0f945c657eaeee6302ebb58a1b769a8ed2ea79c6/fristen-de.mjs#L45-L58) first moves service to Monday 8 September, then returns Wednesday 8 October. Its [declared domains](https://github.com/moersberger-cmd/fristen-rechner-de/blob/0f945c657eaeee6302ebb58a1b769a8ed2ea79c6/README.md) include social law. Neither a regional holiday nor an end-of-month truncation intervenes. The [two](https://github.com/quietuseful/fristenrechner/blob/dbb11d3833a0279f3f35fcf9e79447b550285b58/frist.js#L230-L254) [comparators](https://github.com/its-philipp/deutschland-bescheid/blob/d1bc9c4e9ea91fd1bea2a650b1e44f01dfd517bf/src/lib/frist.ts#L113-L140) return 6 October. Agreement is a control. The legal reference determines the expected result.

| Library | February 2024 | February 2025 + 2026 | September 2025 + 2026 |
| --- | ---: | ---: | ---: |
| fristenrechner | 0 / 14 | 0 / 28 | 0 / 30 |
| deutschland-bescheid | unscored | 0 / 28 | 0 / 30 |
| fristen-rechner-de | unscored | 0 / 28 (10 wrong service dates) | 12 / 30 (6 × +1, 6 × +2 days) |

Numerators count late final dates. No final dates were early. Only the first implementation explicitly supports the historical period and state choice. For it, the three paired Berlin and Hamburg controls returned 7, 9, 9 May and 7, 8, 9 May respectively. See [Berlin gazette, p. 460](https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2024/ausgabe-nr-28-vom-2072024-s-457-484.pdf?ts=1721309946#page=4). The other two received neither 2024 inputs nor regional probes. No inference about letters posted across New Year.

### Why checking only the final date failed

Let W move weekend dates to Monday and M advance one calendar month. In this panel, no relevant holiday, clipping or month-crossing shift intervenes. The reference gives W(M(d)) for presumed receipt d. The observed library gives W(M(W(d))). If the starting month has 28 days, M adds exactly four weeks. Weekdays are unchanged, so M commutes with W. Since W is idempotent, the results coincide for every tested d. For a 30-day month, Saturday and Sunday become Monday and Tuesday. Applying W prematurely maps both to Wednesday in the following month. The error is two days for a Saturday and one for a Sunday. In a 31-day month the same argument gives Tuesday and Wednesday versus Thursday. These statements have no general force at month end or around holidays.

For the Tuesday witness, **three** days would end on Friday for presumed service, making this particular error disappear. Four days put receipt on Saturday. Changing the lag changes which posting dates expose the defect. We cannot infer that the amendment introduced the faulty operation. A hypothetical three-day lag would expose it on other weekdays.

The [Python port](https://github.com/moersberger-cmd/fristen-rechner-de/blob/0f945c657eaeee6302ebb58a1b769a8ed2ea79c6/fristen_de.py#L45-L62) reproduced all 58 ordinary observations plus the [ten additional cases](august-observations.json). The predicted Monday–Friday vector of final-date errors in August was **0, +2, +1, 0, 0** days in both years. Both languages returned exactly this. A [separate Python calendar](replicate.py) also reproduced all 78 frozen references, including the 2024 and state controls. This checks arithmetic under the same interpretation. Independent expert adjudication remains outstanding.

### Interventions

[Paired replay](intervention.mjs) checks the original outputs first. In a temporary copy it bypasses the cap solely in the 2025 first-year case. In memory it separately removes the first weekend shift for the social-law calls. It then compares the full observations against the record with only predicted fields corrected. Three housing rows changed in recognized costs, benefit and residual. Exactly 22 service dates and 12 deadlines changed. All other measured fields were identical. These are isolated diagnostic edits. An actual repair would need month-level applicability, jurisdiction-specific handling and regression tests in the owning projects. The general-purpose library also serves other laws.

## What did Mapping the Law add?

| Information withheld | What can still be established? |
| --- | --- |
| Application adapters | The graph locates statements. Neither downstream error can be measured. |
| Manually supplied dates and operations | The cap edge still gives its start. The earlier treatment, assumptions and executable comparison are incomplete. The § 37 edge is atemporal. § 64 SGG and § 72 SGB II have no dedicated norm entries in this release. |
| Graph, retaining the manually checked legal sources and bindings | The same numerical witnesses are reconstructible. The graph supplies a stable relation, interval, digest and review state for the cap. No unique detection advantage has been shown. |
| Intermediate service dates | Every February result looks correct. September still exposes the defect. |

Only the last row is a direct output ablation. The first three describe information dependencies in [the money reference](audit.mjs) and [calendar reference](deadlines.mjs). No learned rule extraction, baseline timing trial or reviewer study took place. [Existing project work](../../docs/notes/s14-legalruleml-rules.md) already limits automated inference. The [heating review](../../data/reviews/brennholz/README.md) separates narrowly different situations. The pilot extends this discipline to paired observations of application behavior.

[Catala's French family-benefit comparison with OpenFisca](https://dl.acm.org/doi/10.1145/3473582) already demonstrates discrepancies through executable legal specifications. [Metamorphic testing](https://www.cs.hku.hk/data/techreps/document/TR-2017-04.pdf) already checks how outputs should relate under input changes. The small contribution here is a reproducible test selection rule for this project. For a changed interval, vary the next threshold or calendar operation, predict both a case where its effect disappears and one where it survives, then replay both through the consumer. One interaction in two languages is insufficient evidence of general superiority.

## Open research questions

This experiment tests one application of the graph within the [open research agenda](../../docs/roadmap.md#offene-forschungsfragen). It establishes no general architectural requirement.

**Fault masking.** Separate reaching a faulty operation, producing an incorrect state, propagating it and observing a failure. Compare this example with research on fault propagation, mutation testing and test oracles. On unseen cases, predict which wrong intermediate dates will survive to the final result. Compare intermediate checks and final-only checks under the same test budget. Preserve counterexamples and null results.

**Incremental value.** The [H4 study](../../docs/notes/review-transfer.md) remains prospective. Exclude all pilot families and implementations from the unseen sample. Use the same adapters and dated sources for graph-assisted review, dated fixtures, provision comparison and the drift queue. Include setup and maintenance time in each arm. Freeze packet assignment and expert labels independently. Report critical misses before speed. If a plain fixture yields equivalent decisions with less work, prefer it for that task. Keep the fixtures usable independently of the graph.
