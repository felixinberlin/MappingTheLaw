# @mappingthelaw/core

Data-free, deterministic logic of Mapping the Law: no files, no network, no clock. Data comes in as parameters. See [roadmap M2](../../docs/roadmap.md#m2-kern).

The M2 core runs from TypeScript sources inside this workspace. M2b covers the parity check and consumer migration. Package build and npm release follow after M2b (decision E16).

`relationsAt(release, date)` returns each relation in input order with a status of `applies`, `does_not_apply`, or `unknown`. Pass a calendar date as `YYYY-MM-DD`. The first and last days of a bounded interval both count. Missing or invalid applicability data yields `unknown`.
