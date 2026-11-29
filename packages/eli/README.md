# @mappingthelaw/eli

Offline ELI resolver matching release norm citations against official LegalDocML.de 1.9 documents parsed by `@mappingthelaw/legaldocml`.

| Function | What it does |
| --- | --- |
| `resolveNormsFromLegalDocMl` | Maps release norms to official Work/Expression/Manifestation ELIs and element IDs with explicit match granularity |

## Statuses and limits

- **`exact_paragraph` / `exact_absatz`:** citation resolves unambiguously to one paragraph (`art-z…`) or Absatz (`art-z…_abs-z…`) element in the document.
- **`coarser_match`:** citation names sub-units (`Satz`, `Nr.`, `Buchstabe`) or multiple Absätze of one paragraph; resolved to the enclosing Absatz or paragraph element and marked as coarser.
- **`ambiguous`:** citation links multiple statutes (`i. V. m.`), spans multiple paragraphs (`§§`), or uses `ff.`.
- **`unresolved`:** citation targets another statute or an element not found in the XML.
- **Temporal caveat:** matching a citation against a saved XML file proves structural identity in that expression only; whether that expression applied on a specific date must be checked separately.
