# @mappingthelaw/legaldocml

Offline parser for official German LegalDocML.de 1.9 / RIS XML files (`http://rechtsinformationen.bund.de/schema/norm/0.1`).

| Function | What it does |
| --- | --- |
| `parseLegalDocMl` | Extracts Work/Expression/Manifestation ELIs, abbreviations, articles (`§`), headings, and paragraph (`Abs.`) element IDs |

## Limits and security

- Rejects empty input, files larger than 5 MiB (`MAX_LEGALDOCML_BYTES`), DTD/entity declarations (`<!DOCTYPE`, `<!ENTITY`), and non-RIS namespaces (including prototype 1.7 namespaces).
- Does **not** perform XSD/Schematron validation (the RIS schema extension is licensed separately under GPL-3.0).
- Pure library: no file access, network requests, or clock calls.
