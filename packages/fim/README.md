# @mappingthelaw/fim

Connects the graph with FIM (Föderales Informationsmanagement), the German catalogue of public services and their forms. The package reads no files and makes no network requests.

| Function | What it does |
| --- | --- |
| `linkFimServices` | Finds the norms with the same law and paragraph as the legal basis FIM names for a service |
| `readFimCatalogue` | Reads a saved catalogue answer and keeps its address, date, SHA-256, version and publication status |
| `readLeikaCodeList` | Reads the official list of service keys and names (XRepository, JSON form). It has no legal bases, so it can confirm a service but not link it to a norm. |
| `checkFimReference` | Confirms an identifier only if its name matches too. `not_in_file` does not mean that FIM has no such entry. |
| `proposeFieldBinding` | Proposes a confirmed form field for a concept. It never accepts the proposal or submits anything. |

- **What it adds:** the way from a paragraph to the services based on it and, after human review, to the form fields that ask for it.
- **What it does not say:** whether a service exists for a norm without a link, or whether anyone is entitled to it. Nothing here changes a relation, its evidence or its expert status.
- **What is lost:** a line with more than one possible reading is left out and counted as unread. Only law and paragraph are compared, not subsections. A paragraph inside a range has `inRange: true`.
- **Status:** the catalogue can include drafts. Code 6 is "gold"; other codes are kept but not interpreted, and a missing or unknown code becomes `null`.
- **Not yet:** processes (XProzess), and original XZuFi and XDatenfelder files. The reader uses the JSON form of the FIM Portal API.
- **Rights:** the code is Apache-2.0. This does not cover FIM data (decision E25 in the [roadmap](../../docs/roadmap.md#offene-entscheidungen)).

**Command line:** `npm run fim` lists the commands; the [guide](../../docs/integrations/fim.md#auf-dem-eigenen-rechner-arbeiten) explains them (German). Downloads happen in `scripts/fim-sources.mjs`, not in this package. Do not add the full results to this repository.

Next steps: [FIM](../../docs/integrations/fim.md#wie-es-weitergehen-kann) (German).
