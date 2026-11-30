# @mappingthelaw/rdf

A small RDF graph and two writers: Turtle, which is easy to read, and N-Triples, with one triple per line. It has no dependencies and does not read files, use the network or check the clock.

```ts
import { toTurtle, type RdfGraph } from "@mappingthelaw/rdf";

const graph: RdfGraph = {
  prefixes: { ex: "https://example.invalid/" },
  triples: [{
    subject: { kind: "iri", value: "https://example.invalid/pancake" },
    predicate: "https://example.invalid/shape",
    object: { kind: "literal", value: "flach", language: "de" },
  }],
};
console.log(toTurtle(graph));
```

| Function | What it does |
| --- | --- |
| `toTurtle`, `toNTriples` | Write a graph. The same graph object always gives the same text. |
| `jsonLdToGraph` | Reads the JSON-LD forms our exports use. It is **not** a general JSON-LD reader. |
| `checkIri`, `checkLanguage` | Throw an error for text that is not safe to write as an address or language tag |

## Good to know

- **Nothing can break out of its place.** The writers check addresses, language tags, blank node names and prefixes, and escape texts.
- **Unknown JSON-LD stops the export.** Leaving something out could lose a review status without anyone noticing.
- **Order:** triples stay in the order you give them. To compare two graphs, use an RDF tool. Blank nodes can have different names in each file.

Related packages: [`release-rdf`](../release-rdf/README.md) for our releases and [`skos`](../skos/README.md) for your own concepts.
