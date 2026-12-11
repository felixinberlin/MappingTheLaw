# @mappingthelaw/neuris

Pure offline helpers for working with federal NeuRIS (`rechtsinformationen.bund.de`) API payloads and HTML responses in browsers and Node. Makes zero network requests, reads no files, and uses no clock.

| Export | What it does |
| --- | --- |
| `assertAllowedNeurisOrigin`, `resolveAllowedNeurisUrl`, `buildNeurisLegislationSearchUrl`, `buildNeurisRechtsprechungSearchUrl` | Strict HTTPS allowlist (`testphase.rechtsinformationen.bund.de`, `rechtsinformationen.bund.de`) and URL builders for `/v1/legislation` and `/v1/rechtsprechung` |
| `extractNeurisLegislationHits`, `extractNeurisDecisionHits` | Extracts structured hits and allowlisted encoding links from NeuRIS Hydra Collection JSON-LD payloads |
| `parseNeurisArticleHtml` | XSS-safe single-article HTML parser stripping `<script>`/`<style>` blocks and tags into plain text blocks |
| `parseNeurisNormenketteEntry`, `linkNeurisDecisionsToNormKeys` | Normalizes Roman/Arabic book numbers (`SGB 2` ↔ `sgb2`, `SGB 10` ↔ `sgb10`) and links court `normenkette` citations to known norm keys |

## Example

```ts
import {
  buildNeurisRechtsprechungSearchUrl,
  linkNeurisDecisionsToNormKeys,
  parseNeurisNormenketteEntry,
} from "@mappingthelaw/neuris";

const url = buildNeurisRechtsprechungSearchUrl("Unterkunft", { court: "BSG", size: 5 });
const parsed = parseNeurisNormenketteEntry("SGB 2 § 22 Abs 1 S 4");
const links = linkNeurisDecisionsToNormKeys(
  [
    {
      dokumentNummer: "KORE0001",
      ecli: "ECLI:DE:BSG:2025:EXAMPLE",
      aktenzeichen: "B 14 AS 1/25 R",
      datum: "2025-03-12",
      gericht: "BSG",
      spruchkoerper: "14. Senat",
      leitsatz: null,
      normenkette: ["SGB 2 § 22 Abs 1 S 4", "SGG § 86b Abs 2"],
    },
  ],
  new Set(["sgb2_22_1", "sgg_86b"]),
);
console.log({ url, candidateKeys: parsed?.candidateKeys, matchedNormKeys: links[0]?.matchedNormKeys });
```

## Boundaries & governance

- **No network calls inside the package:** it stays 100% offline. Scripts that fetch from the documented API follow the access rule in [ELI und LegalDocML.de](../../docs/integrations/eli-legaldocml.md#rechte-und-abruf) (decision E27).
- **No status authority:** court decision links are informational context only and never alter `expertStatus`, human votes, or `shouldAbstain`.
- **Retirements:** uses `/v1/rechtsprechung` exclusively (`/v1/case-law` was retired by BMJ/DigitalService).
