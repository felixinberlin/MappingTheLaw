# @mappingthelaw/skos

Turns your own concepts and labels into [SKOS](https://www.w3.org/TR/skos-reference/). It contains no concepts or default address, so **you choose every address**. You do not need a Mapping the Law release.

## Try it: the great pancake dispute

In Berlin, a *Pfannkuchen* is a filled doughnut. In much of Germany, it is a flat pancake.

```sh
npm ci --ignore-scripts
npm run build:packages
npm run --silent example:skos
```

You get two separate concepts and one warning:

```text
warning: shared_preferred_label (concepts 0, 1)
```

**The same word does not always mean the same thing.** This is even more important in law than at the bakery. The package warns you but never merges or links the concepts. The [example data](../../fixtures/pfannkuchen/vocabulary.ts) is invented.

## Use it

```ts
import { toTurtle } from "@mappingthelaw/rdf";
import { checkSkos, skosToGraph, type SkosVocabulary } from "@mappingthelaw/skos";

const vocabulary: SkosVocabulary = {
  scheme: { iri: "urn:example:bakery", titles: [{ text: "Backwaren", language: "de" }] }, // optional
  concepts: [{
    iri: "urn:example:bakery:round",
    preferred: [{ text: "Krapfen", language: "de-AT" }],
    alternative: [{ text: "Berliner", language: "de" }],
    hidden: [{ text: "Balliner", language: "de" }],
  }],
};

for (const finding of checkSkos(vocabulary)) console.log(finding.level, finding.code, finding.concepts);
console.log(toTurtle(skosToGraph(vocabulary))); // throws an error if checkSkos finds one
```

`concepts` in a finding lists positions in your array, starting at 0. An empty list means the problem is in the scheme. Findings and the resulting error never repeat labels or addresses, so your private texts stay out of your logs.

## What it checks

| Code | Level | Why |
| --- | --- | --- |
| `label_in_two_roles` | error | SKOS S13: in one concept, the same text in the same language has only one role |
| `several_preferred_labels` | error | SKOS S14: one concept has at most one preferred label per language |
| `repeated_address` | error | Our rule: each address is used once. SKOS S9 also says a scheme cannot be a concept. |
| `invalid_address`, `invalid_language`, `empty_text`, `invalid_text` | error | Our rule: these values are unsafe, broken or empty. Addresses start with `https:`, `http:` or `urn:`. |
| `no_preferred_label` | warning | SKOS allows it, but many applications need one to show |
| `shared_preferred_label` | warning | SKOS does not forbid it. A person should check what the word means. |
| `shared_notation` | warning | By convention, a code is used once in a scheme (section 6.5.3) |

`de` and `de-AT` are different languages. Upper and lower case make no difference in a language tag, so the export writes `de-at`. They do make a difference in labels. A label without a language is in its own group.

## Sort your words first

A list of words that help to **recognise** a topic is not a list of **names** for it. `checkSkos` cannot judge meaning, so it accepts all of these:

| Word | What it is | What to do |
| --- | --- | --- |
| "Eierkuchen" | another name for the flat pancake | `alternative` |
| "Pfankuchen" | a typing mistake | `hidden`, as in the W3C example |
| "Pfannkuchens" | another form of the same word | Your decision. SKOS does not say that hidden labels are for word forms. |
| "in Fett gebacken" | only a clue | Leave it out. It is not a name. |

**A person should sort the words before any export.** Otherwise, other programs will read your clues as names.

## Limits

- **Hidden does not mean secret.** Hidden labels are in the file, so never put private data in them.
- **No links between concepts:** the export adds no `broader`, `narrower`, `related` or match links. Graph relations can mean something else, and people must review matches. [`term-links`](../term-links/README.md) records matches with their review status.
- **Replaced IDs are not supported.** Leave an old ID that only redirects out of the export. Do not turn a redirect into `exactMatch`: an ID may redirect because it was split, corrected or merged. Keep the redirect and its reason in your own data.
- **No source or review per label:** plain SKOS labels cannot carry one. SKOS-XL can, but it is not supported here.
- **Your labels, your rights:** add a licence only if you are allowed to license the labels.

The rules come from the original W3C text, sections 4 to 6, read on 30 November 2026. The tests include its examples 10, 12–15 and 17–19. `uv run packages/skos/test/verify-skos.py` reads the pancake example with RDFLib and checks S13 and S14 separately from our code.
