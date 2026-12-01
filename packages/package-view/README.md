# @mappingthelaw/package-view

Turns a graph package into what a viewer needs: nodes, statements, relation types and groups. It does not need Preact, and it works with any viewer. **Use it instead of writing your own converter**, so that every viewer shows the same statements.

```ts
import { readFileSync } from "node:fs";
import { releaseToPackage } from "@mappingthelaw/core";
import { focusLayout, groupedLayout } from "@mappingthelaw/graph-layout";
import { nodeKey } from "@mappingthelaw/graph-model";
import { appliesAt, packageView, unknownAt } from "@mappingthelaw/package-view";

// In a browser, load the five files with fetch instead.
const read = (name: string) => JSON.parse(readFileSync(`data/releases/0.1.0/${name}.json`, "utf8"));
const graph = releaseToPackage({
  manifest: read("manifest"),
  concepts: read("concepts"),
  norms: read("norms"),
  relations: read("relations"),
  modelAssessments: read("model-assessments"),
});

const { nodes, edges, grouping } = packageView(graph);
console.log(`${nodes.length} nodes, ${edges.length} statements`);

// All nodes, in boxes by law:
console.log(`${groupedLayout(nodes, edges, grouping).positions.size} positions`);

// One node and its direct connections:
const key = nodeKey(edges[0]!.subject);
const around = edges.filter((edge) => [edge.subject, edge.object].some((node) => nodeKey(node) === key));
console.log(`${focusLayout(key, around).positions.size} nodes around ${edges[0]!.subject.label}`);

// Only what certainly applies on a day. Say how many are unknown.
const day = "2026-11-23";
console.log(`${edges.filter((edge) => appliesAt(edge, day)).length} apply, ${unknownAt(edges, day)} unknown`);
```

| Function | What it does |
| --- | --- |
| `packageView` | Turns every relation and every norm link into exactly one statement. Each one keeps its source in `relation` or `normLink`. |
| `appliesAt` | Says whether a statement certainly applies on a day. An unknown period never counts. |
| `unknownAt` | Counts the statements with an unknown period on that day, so your viewer can say what it leaves out |
| `lawOf` | Finds the law in a citation such as "§ 41a Abs. 3 SGB II" |

## Good to know

- **Pass `grouping` to `groupedLayout`.** Releases have no concept categories, so the default grouping would put every concept in one box. `packageView` groups concepts by the law of their first norm. **That is only for arranging the view. It says nothing about what a concept means.** Do not guess categories from IDs.
- **Nothing gets lost.** If a statement points to something that is missing, that node appears under its ID.
- **`truth` is a model result and `humanReviewed` is always `false`.** Never show either as an expert review. The expert status is separate, in the release's `expert-status.json`.
- **`validity: "agreed"` only means that a period is recorded.** Nobody has agreed on its content. Explain this in your viewer.
