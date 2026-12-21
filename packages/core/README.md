# @mappingthelaw/core

Data-free, deterministic logic of Mapping the Law: no files, no network, no clock. Data comes in as parameters. See [roadmap M2](../../docs/roadmap.md#m2-kern).

Build the workspace with `npm run build:packages`. For use outside the checkout, follow the [package installation guide](../README.md#use-them-in-another-project).

Use `parseNormTitle` for an address list. Use `analyseNormTitle` when you also need chain boundaries or the original offsets of unsupported fragments. Both return at most 20 addresses per title.

```ts
import { analyseNormTitle } from "@mappingthelaw/core";

const title = "§ 59 SGB II i. V. m. § 309 Abs. 2 SGB III";
console.log(analyseNormTitle(title).chainStarts); // [1]
```

`relationsAt(release, date)` returns each relation in input order with a status of `applies`, `does_not_apply`, or `unknown`. Pass a calendar date as `YYYY-MM-DD`. The first and last days of a bounded interval both count. Missing or invalid applicability data yields `unknown`.

`checkCitationsAgainstRelease(text, release, options?)` reuses `findNormCitations`, `parseNormTitle`, and `relationsAt` to classify cited German provisions as `in_release`, `superseded_at_date`, `out_of_statutory_bounds`, or `external_unindexed`, without implying legal review. Narrower provisions (such as a `Satz` norm) never match a broader `Absatz` citation.

`diffRelationsBetweenDates(release, beforeDate, afterDate)` partitions relations between two calendar dates into `activated`, `expired`, `unchangedActive`, `unchangedInactive`, and `unspecifiedOrUnknown`. `inspectRelationPeriods(release, date?)` flags missing applicability or concept validity periods, disjoint edge-versus-endpoint bounds, and active edges whose concept endpoints lie outside `date` as advisory review leads.
