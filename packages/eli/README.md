# @mappingthelaw/eli

Offline ELI resolver matching release norm citations against official LegalDocML.de 1.9 documents parsed by `@mappingthelaw/legaldocml`.

| Function | What it does |
| --- | --- |
| `resolveNormsFromLegalDocMl` | Maps release norms to official Work/Expression/Manifestation ELIs and element IDs with explicit match granularity for one statute |
| `resolveNormsAcrossCorpus` | Resolves release norms across multiple parsed LegalDocML statutes, keeping the highest-precision match per norm (`exact_absatz > exact_paragraph > coarser_match > ambiguous > unresolved`) |
| `buildEliMarkers` | Markers for a release (`schemas/eli-markers.schema.json`): per norm the matched element, the SHA-256 of the file it came from and whether the norm's quote is in exactly that element (`checkQuote`). Refuses two files of the same law, so one release never mixes versions |

## Statuses and limits

- **`exact_paragraph` / `exact_absatz`:** citation resolves unambiguously to one paragraph (`art-z…`) or Absatz (`art-z…_abs-z…`) element in the document.
- **`coarser_match`:** citation names sub-units (`Satz`, `Nr.`, `Buchstabe`) or multiple Absätze of one paragraph; resolved to the enclosing Absatz or paragraph element and marked as coarser.
- **`ambiguous`:** citation links multiple statutes (`i. V. m.`), spans multiple paragraphs (`§§`), or uses `ff.`.
- **`unresolved`:** citation targets another statute or an element not found in the XML.
- **Temporal caveat:** matching a citation against a saved XML file proves structural identity in that expression only; whether that expression applied on a specific date must be checked separately.

When supplying `portalBase`, use the returned `paragraphHtml` to open the matched provision. For an Absatz the URL points to an anchor on the article page, for example `art-z16c.html#art-z16c_abs-z1`. Read `matchedGranularity` to tell how precisely the link matches the citation.

## ELI markers

`buildEliMarkers(release, norms, [{ document, sha256 }])` is pure: the caller reads the files and computes their
SHA-256. `npm run eli:markers -- --release <dir> --xml-dir <dir> --out <file>` does that offline and validates the
result against the schema. A marker is an address with a check, not a review, and does not fill `eli` in `norms.json`.

- **Quote check:** `found` means every verbatim piece of the quote longer than eight characters is in the matched
  element (`excerptFragments` / `missingFragments` from `@mappingthelaw/core`); `not_found` means a person should look;
  `not_checked` means there is no usable quote or no match.
- **Not stored:** GUIDs (they differ between two RIS documents with the same wording), portal links and law text.
- **Not yet:** list items (`Nr.`, `Buchstabe`) as their own elements; such citations stay `coarser_match`.
