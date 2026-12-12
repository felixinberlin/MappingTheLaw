# Amendment audit · pilot A

12 December 2026. Local prospective specification after reading the public descriptions and prior project research, before inspecting calculator implementations or running outcomes. No public preregistration. Lock this file by SHA-256. Report exclusions and all targets. Do not select a winner by discrepancy size. No human timing results can be inferred from this run.

## Scope

Test an observed calculation from independent software against dated primary sources. Exclude the entire SGB II § 65a family used in discovery. Use no user data. A discrepancy counts only in a supported period, on a documented output for the same quantity and identical assumptions. Distinguish an incorrect supported component, a missing component, an explicit simplification, lack of period support and a harness failure. An absent input, disputed interpretation, or incomplete comparison cannot become a pass or a confirmed error. Report downstream monthly differences separately from any actual injury. Require an absolute difference of at least EUR 1 per month or a different deadline day for materiality. Check upstream assumptions, date and code paths after unblinding. No extrapolation to public deployments.

## Fixed sample

Independent repositories selected by declared scope from GitHub search for buergergeld. First two document an earnings allowance or both years, third is an older municipal challenge project as an additional comparator. Use only these fixed revisions. Skip unexecutable or out-of-scope targets with reasons.

- smlfg/buergergeld-cli 11e5e527bb542308dbe95a1aaf1a2226a9443a10
- daneb255/Haushaltskassenrechner 38653bb1c2d8f2f74b696cb5e0e679fedf695da4
- zeekrey/buergergeldrechner-leipzig fab1e607bf06e4eb237bdd07f64d355072670409

## Tests and units

1. Primary. Monthly earnings disregard, ordinary employed adult over 25 with no special treatment or excess expenses. Vary gross earnings in EUR over 0, 100, 400, 519, 520, 521, 556, 603, 600, 900, 999, 1000, 1001, 1200, 1300, 1500, 1800. Use both no child and a minor child in the household. For monthly periods from July 2023, compute the standard EUR 100 plus marginal 20/30/10 percent using the exact bracket endpoints in the 0.3.0 graph for § 11b(2),(3). Cap disregard at gross. A yearly mini-job limit change must leave this ordinary worker calculation invariant. Against the pre-July 2023 standard formula, the difference at EUR 1000 must be EUR 48 and at EUR 520 zero. Do not treat net as gross. Test at the function boundary if the UI does not isolate a quantity.
2. Secondary. Ordinary single parent with one child aged 4 or 8, no work, adequate recognized rent including heating EUR 600, no other income except full child benefit. Positive entitlement for both. In 2025 and 2026 hold needs fixed at EUR 563 and 357 or 390. Single-parent additions are 36 or 12 percent. Deduct EUR 255 then 259. Isolate the additional child payment in § 72(1) SGB II, EUR 20 from July 2022 and EUR 25 from January 2025. Compare basic needs, basic benefit and total payment separately. No deduction of the supplement as income. Control with a single childless adult. Where supported test 2024 as pre-change. Separate the year effect on child benefit from the supplement. No claim for an unsupported household.
3. For each boundary construct before, on, after, missing-date and unaffected controls. Run only dates the upstream supports. A current-only calculator cannot validate historic behavior. Persist predeclared cases even when no adapter exists. A changed parameter with the right direction and a wrong base amount is still a mismatch in levels. Deliberately perturb the old rate as a positive detector control. Keep such results out of observed discrepancies.

## Interpretation

This is a technical feasibility study. Record primary sources, commit and blob identities, runnable adapters and comparison output. The three-target panel cannot establish the ten-independent-amendment human study in H4. Keep subsequent exploratory findings separate. Primary sources include the official consolidated SGB II §§ 11, 11b, 20, 21, 72, the BMAS notice on changes from July 2023 and BA notices on child benefit in 2025/26. Record the exact URLs in the accompanying materials.
