declare module "virtual:synthetic-standards" {
  const exports: { provenance: string; mappingsTsv: string };
  export default exports;
}

declare module "virtual:synthetic-walkthrough" {
  interface WalkthroughDownload {
    readonly fileName: string;
    readonly path: string;
    readonly label: string;
    readonly bytes: number;
  }

  type WalkthroughDownloadKey =
    | "votes"
    | "prov"
    | "graphJson"
    | "graphTtl"
    | "graphNt"
    | "skos"
    | "cypher"
    | "csv"
    | "sssom"
    | "cpsv"
    | "cccev"
    | "dcat"
    | "schemaOrg"
    | "eliDiff"
    | "legalRuleMl";

  interface WalkthroughPersonaView {
    readonly id: string;
    readonly label: string;
    readonly role: string;
    readonly roleLabel: string;
    readonly statusLabel: string;
  }

  interface WalkthroughVoteView {
    readonly id: string;
    readonly personaLabel: string;
    readonly roleLabel: string;
    readonly choice: string;
    readonly choiceLabel: string;
    readonly state: "gezählt" | "veraltet (alter Digest)" | "Hinweis (Gast)";
    readonly fundstelle: string | null;
    readonly quellenstand: string | null;
    readonly scopeNote: string | null;
    readonly alternativePredicateLabel: string | null;
    readonly comment: string;
    readonly confidence: string | null;
  }

  interface WalkthroughRelationView {
    readonly id: string;
    readonly subjectLabel: string;
    readonly predicate: string;
    readonly predicateLabel: string;
    readonly objectLabel: string;
    readonly isNormLink: boolean;
    readonly status: "offen" | "fachlich_bestaetigt" | "fachlich_abgelehnt" | "korrektur_vorgeschlagen" | "strittig";
    readonly statusLabel: string;
    readonly abstain: boolean;
    readonly abstainMessage: string;
    readonly applicabilityLabel: string;
    readonly evidenceStatus: "geprueft" | "ausstehend";
    readonly evidence: readonly { readonly kind: string; readonly fundstelle: string; readonly quellenstand: string | null }[];
    readonly modelsSummary: string;
    readonly modelsDisagree: boolean;
    readonly hasDriftAlert: boolean;
    readonly legalRuleMlBlockers: readonly string[];
    readonly votes: readonly WalkthroughVoteView[];
    readonly sampleVoteJson: string | null;
  }

  interface WalkthroughUiData {
    readonly release: string;
    readonly knownAt: string;
    readonly personas: readonly WalkthroughPersonaView[];
    readonly statusCounts: Readonly<Record<"offen" | "fachlich_bestaetigt" | "fachlich_abgelehnt" | "korrektur_vorgeschlagen" | "strittig", number>>;
    readonly totalVotes: number;
    readonly staleVotesCount: number;
    readonly hintVotesCount: number;
    readonly relations: readonly WalkthroughRelationView[];
    readonly eli: {
      readonly resolved: number;
      readonly total: number;
      readonly exactParagraph: number;
      readonly exactAbsatz: number;
      readonly coarserMatch: number;
      readonly unresolved: number;
      readonly sampleResolved: readonly {
        readonly key: string;
        readonly fundstelle: string;
        readonly status: string;
        readonly elementId: string;
        readonly paragraphHtml: string | null;
      }[];
      readonly unresolvedFundstellen: readonly string[];
    };
    readonly sgb2Diff: {
      readonly olderDate: string | null;
      readonly newerDate: string | null;
      readonly addedArticles: readonly string[];
      readonly headingChanges: readonly { readonly number: string; readonly before: string; readonly after: string }[];
      readonly absatzCountChanges: readonly { readonly number: string; readonly beforeCount: number; readonly afterCount: number }[];
      readonly affectedCount: number;
    };
    readonly bsgLinks: readonly {
      readonly dokumentNummer: string;
      readonly ecli: string | null;
      readonly aktenzeichen: string | null;
      readonly datum: string | null;
      readonly leitsatz: string | null;
      readonly matchedNormKeys: readonly string[];
    }[];
    readonly statusSummaryRows: readonly {
      readonly expertStatus: string;
      readonly evidenceStatus: string;
      readonly count: number;
    }[];
    readonly gates: {
      readonly rdfTriples: number;
      readonly skosFindings: number;
      readonly sssomLinks: number;
      readonly provVotes: number;
      readonly cpsvEmitted: number;
      readonly cccevEmitted: number;
      readonly cccevSkipped: number;
      readonly cccevBlockedCode: string;
      readonly legalRuleMlEligible: number;
      readonly legalRuleMlTotal: number;
    };
    readonly excerpts: {
      readonly prov: string;
      readonly cccev: string;
      readonly cypher: string;
      readonly dcat: string;
    };
    readonly downloads: Readonly<Record<WalkthroughDownloadKey, WalkthroughDownload>>;
    readonly downloadList: readonly WalkthroughDownload[];
  }

  const data: WalkthroughUiData;
  export default data;
}
