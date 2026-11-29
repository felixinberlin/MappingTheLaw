# Graph viewer

Small packages that build on each other, in one direction only:

| Package | Does | Needs a browser |
| --- | --- | --- |
| `@mappingthelaw/graph-model` | fields a view reads, filters, links to a selection | no |
| `@mappingthelaw/graph-layout` | positions for the grouped view and the focus view | no |
| `@mappingthelaw/graph-canvas` | drawing, motion and selection with Cytoscape | yes |
| `@mappingthelaw/fullscreen` | hook for full screen, with a fallback | yes |
| `@mappingthelaw/graph-viewer` | filters, stepper, legend, accessible list, details frame | yes |

None of them contains graph data, stores anything or uses the network.

## Use

```tsx
import "@mappingthelaw/graph-viewer/viewer.css";
import { GraphAccessibleList, GraphFilters, GraphWorkspace, useGraphView } from "@mappingthelaw/graph-viewer";

function Screen({ edges, predicates }) {
  const state = useGraphView({ edges, predicates });
  return (
    <section class="mtl-graph">
      <GraphFilters state={state} />
      <GraphWorkspace state={state} nodeDetails={…} edgeDetails={…} hint="…" />
      <GraphAccessibleList state={state} />
    </section>
  );
}
```

- Keep `edges`, `allNodes` and `grouping` the same objects between renders. A new one updates the canvas.
- Always show `GraphAccessibleList`: the canvas works with a pointer only.
- **Preact:** exactly one copy may be loaded. If the package is linked from another folder, set
  `resolve.dedupe: ["preact"]` in Vite and Vitest.
- **Texts** are German. An application with other languages keeps its own translations and passes a function through
  `GraphTextContext`. `GRAPH_TEXT_KEYS` lists the keys, so a test can check that a translation is complete.
- **Tools** of an application, such as drawing in an editor, attach to the canvas through `onCanvas`. The packages
  themselves only read. A Cytoscape extension needs the viewer's copy of Cytoscape: also add `cytoscape` to `dedupe`.
- **Colours** come from CSS custom properties of the application, for its light and dark theme: `--ink`, `--ink-2`,
  `--surface`, `--line`, `--field-line`, `--accent`, `--accent-soft`, `--law`, `--info`, `--good`, `--warn`, `--crit`.
- **Lines:** solid where `validity` is `agreed`, otherwise dashed; change the legend texts where this means something
  else. A thicker line (`humanReviewed`) is a person's review, never a model result or curation.
