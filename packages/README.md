# Packages

Small packages with one job each. Dependencies only go in one direction, and a cycle stops the build. All of them are Apache-2.0 and written for browsers as well as Node: [a test](../test/browser-packages.test.mjs) keeps Node-only code out of their source. Their version is `0.0.0`, so **the API can still change**. They are not on npm.

## Where to start

| You want to … | Use |
| --- | --- |
| work with a release, votes or German legal citations | [`core`](core/README.md) |
| show a release or graph package as a graph | [`package-view`](package-view/README.md), then `graph-layout` or [`graph-viewer`](graph-viewer/README.md) |
| export a release | [`open-data`](open-data/README.md), `schema-org` or [`release-rdf`](release-rdf/README.md) |
| export vote and trust provenance as PROV-O | [`prov`](prov/README.md) |
| describe checked FIM services as CPSV-AP 3.1.0 | [`cpsv`](cpsv/README.md) |
| describe reviewed requirements as CCCEV 2.1.0 | [`cccev`](cccev/README.md) |
| check or export your own concepts | [`skos`](skos/README.md): start with the great pancake dispute |
| write any RDF graph | [`rdf`](rdf/README.md) |
| read a federal law as XML and find a citation in it | [`legaldocml`](legaldocml/README.md), then [`eli`](eli/README.md) |
| check a citation or quote against the statute text of gesetze-im-internet.de | [`gii`](gii/README.md) |
| parse NeuRIS API payloads, article HTML, and court normenkette links | [`neuris`](neuris/README.md) |
| link FIM services to norms | [`fim`](fim/README.md) |
| record links to another vocabulary | [`term-links`](term-links/README.md) |

## All packages

"Needs" lists our own packages. Packages marked *Preact* also need Preact.

| Package | Job | Needs |
| --- | --- | --- |
| [`core`](core/README.md) | Rules for the graph, votes, trust records and citations. Contains no data. | – |
| `graph-model` | What a viewer works with: nodes, statements, filters and addresses | `core` |
| `graph-layout` | Fixed positions for the grouped view and the view around one node | `core`, `graph-model` |
| [`package-view`](package-view/README.md) | Turns a graph package into nodes and statements for a viewer | `core`, `graph-layout`, `graph-model` |
| `graph-canvas` | *Preact:* draws the graph with Cytoscape | `core`, `graph-layout`, `graph-model` |
| [`graph-viewer`](graph-viewer/README.md) | *Preact:* filters, legend, accessible list and details around the canvas | `fullscreen`, `graph-canvas`, `graph-layout`, `graph-model` |
| `fullscreen` | *Preact:* shows an element on the whole screen | – |
| `graph-loader` | *Preact:* opens an example, a release or a file that never leaves the browser | `core`, `package-text` |
| `graph-links` | Links between the list and the graph, in both directions | `core`, `graph-model`, `package-text` |
| `package-text` | German wording for relations, periods and model results | `core` |
| `relation-details` | *Preact:* everything known about one relation, each kind of information on its own | `core`, `package-text` |
| `vote-form` | *Preact:* builds and checks a vote file. Sends and stores nothing. | `core`, `package-text` |
| `release-data` | Loads the published release when it is needed | `core`, `graph-loader` |
| `theme` | Colours and basic controls, light and dark | – |
| [`open-data`](open-data/README.md) | Exports a release. Every statement keeps its status. | `core` |
| `schema-org` | Describes a release for search engines | `core` |
| [`rdf`](rdf/README.md) | A small RDF graph with Turtle and N-Triples writers | – |
| [`prov`](prov/README.md) | Pure PROV-O Turtle writer for votes and trust records | `core` |
| [`cpsv`](cpsv/README.md) | Exports checked public services as CPSV-AP 3.1.0 RDF | `rdf` |
| [`cccev`](cccev/README.md) | Exports reviewed requirements and evidence types as CCCEV 2.1.0 RDF | `rdf` |
| [`release-rdf`](release-rdf/README.md) | A release as RDF, with a vocabulary for its terms | `open-data`, `package-text`, `rdf` |
| [`skos`](skos/README.md) | Your own concepts as SKOS, with checked labels | `rdf` |
| [`legaldocml`](legaldocml/README.md) | Reads German LegalDocML.de 1.9 XML | – |
| [`gii`](gii/README.md) | Reads the statute XML of gesetze-im-internet.de: paragraphs, Absätze, sentences, quotes | – |
| [`eli`](eli/README.md) | Finds citations in a parsed law | `core`, `legaldocml` |
| [`neuris`](neuris/README.md) | Pure offline NeuRIS allowlist, Hydra, article HTML, and normenkette helpers | – |
| [`ruml`](ruml/README.md) | Resolves RUML statute paths against their embedded source edition | – |
| [`fim`](fim/README.md) | Links FIM services to norms | `core` |
| `fim-examples` | The three published FIM examples | – |
| [`term-links`](term-links/README.md) | Links to other vocabularies with their review status, as SSSOM | `core` |

## Use them in another project

We tried these three ways in empty projects on 1 December 2026 with Node 26. Building needs Node 24 or newer.

### Linked to a checkout: works

Use this for development. Your project uses the built files in the checkout.

```sh
git clone https://github.com/felixinberlin/MappingTheLaw.git
cd MappingTheLaw && npm ci --ignore-scripts && npm run build:packages
cd ../your-project && npm install --ignore-scripts ../MappingTheLaw/packages/skos ../MappingTheLaw/packages/rdf
```

After an update or a branch switch, run `npm ci --ignore-scripts` and `npm run build:packages` in the checkout again. Do not build while another project is reading those files: it can load a half-written one.

### Packed files: work for local tests

Use this to test what would be in a published package. Pack the package **and everything it needs**, then install all the files together. Otherwise, npm looks for the missing packages in its public registry, where they do not exist.

```sh
# In the checkout, after building:
mkdir -p /tmp/mtl-packed
npm pack --pack-destination /tmp/mtl-packed -w @mappingthelaw/rdf -w @mappingthelaw/skos
# In your project:
npm install --ignore-scripts --offline /tmp/mtl-packed/*.tgz
```

For the offline ELI resolver, run this from the checkout after building. The new directory keeps files from other builds out of the installation.

```sh
consumer=$(mktemp -d)
npm pack --pack-destination "$consumer" -w @mappingthelaw/core -w @mappingthelaw/legaldocml -w @mappingthelaw/eli
cd "$consumer"
echo '{"name":"eli-example","private":true,"type":"module"}' > package.json
npm install --ignore-scripts --offline --no-audit ./*.tgz
node --input-type=module -e 'import { resolveNormsFromLegalDocMl } from "@mappingthelaw/eli"; console.log(typeof resolveNormsFromLegalDocMl)'
```

The last command prints `function`. This checks Node's public ESM entry point and dependency resolution. Consumer TypeScript declarations and Bun installation need their own checks.

**Do not share these files yet.** They do not include the Apache-2.0 licence and `NOTICE`.

### `npm install` straight from GitHub: does not work

`npm install github:felixinberlin/MappingTheLaw` finishes without an error, but the packages cannot be imported. Git does not contain the built files, and npm does not set up the packages inside the repository. Path aliases and custom loaders only hide this, so link a checkout instead.
