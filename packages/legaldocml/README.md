# @mappingthelaw/legaldocml

Offline parser and version comparator for official German LegalDocML.de 1.9 / RIS XML files (`http://rechtsinformationen.bund.de/schema/norm/0.1`).

| Function | What it does |
| --- | --- |
| `parseLegalDocMl` | Extracts Work/Expression/Manifestation ELIs, abbreviations (including `<akn:inline refersTo="amtliche-abkuerzung">`), articles (`§`, `Art.`, `Artikel`) and paragraphs (`Abs.`) with their element IDs, headings and wording (`text`) |
| `hasRisNamespace` | Says whether `parseLegalDocMl` accepts the file's size, declarations and namespace, without throwing. Use it to choose between this parser and one for other Akoma Ntoso files. |
| `diffLegalDocMlVersions` | Compares two parsed Expression ELIs to report `sameWork`, added/removed articles, newly repealed articles, heading changes, and `Absatz` count shifts |

All functions work in Node and in browsers.

## Limits and security

- Rejects empty input, files larger than 5 MiB (`MAX_LEGALDOCML_BYTES`), DTD/entity declarations (`<!DOCTYPE`, `<!ENTITY`), and non-RIS namespaces (including prototype 1.7 namespaces).
- Does **not** perform XSD/Schematron validation (the RIS schema extension is licensed separately under GPL-3.0).
- **A matching namespace is not proof.** Anyone can write it. `hasRisNamespace` does not show that a file is official, valid, complete or in force, and `parseLegalDocMl` can still reject the file.
- `text` is the wording without markup. Every tag becomes a space, so list items never run together. Use it to find quotes. It does not show which version applies.
- **Check `skipped`.** It counts articles and paragraphs left out because they have no `eId`. Above 0, the result is incomplete. Paragraphs in a skipped article are not counted, and 0 does not prove that the file is complete.
- Event dates are not read. In the one real file we checked, they were all the placeholder `1001-01-01`.
- Pure library: no file access, network requests, or clock calls.
