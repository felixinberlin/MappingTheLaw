# @mappingthelaw/gii

Offline reader for the federal statute XML that [gesetze-im-internet.de](https://www.gesetze-im-internet.de/) publishes for every law (`xml.zip`, [gii-norm.dtd 1.01](https://www.gesetze-im-internet.de/dtd/1.01/gii-norm.dtd)). Statutes are official works and free of copyright (§ 5 Abs. 1 UrhG). The site's `robots.txt` (checked 2 December 2026) allows all clients.

| Function | What it does |
| --- | --- |
| `parseGiiLaw` | Reads one law: abbreviation, official abbreviation, title, build date, status lines, and every paragraph or article with title, wording, Absätze and sentences |
| `findNorm`, `findAbsatz` | Look up `§ 22` and its `Abs. 1` |
| `splitSentences` | Counts sentences ("Satz") with a cautious rule; see the limits. A sentence may start with "§"; `{ provisionStarts: false }` gives the count used before 22.12.2026 |
| `containsQuote`, `normalizeWording` | Check that a quoted passage occurs in the wording; `[…]` marks an omission |

All functions work in Node and in browsers. They read no files and make no network requests: download the archive yourself and pass the XML text.

## Limits

- **Sentences are counted by a rule, not marked in the source.** A full stop followed by a capital letter ends a sentence, unless it ends an ordinal (`15. Lebensjahr`) or an abbreviation (`Abs.`, `Nr.`, `S.`). A cited number (`nach Abs. 2 Nr. 1.`) does end one. Lists belong to the sentence that introduces them. Check a sentence number against the text before relying on it.
- An unnumbered paragraph after a numbered Absatz is counted as part of that Absatz.
- Tables and footnotes are reduced to their text; footnotes are not read.
- The build date says when the file was generated, not which version applies on a given day. The status lines (`Stand`, `Hinweis`) name the last amendment that was included.
- Only the official DOCTYPE line is accepted; any other declaration is rejected.
- `containsQuote` compares letters and case exactly. Parts shorter than 12 characters never match on their own.
