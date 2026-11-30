// SPDX-License-Identifier: Apache-2.0
import { looksLikeCaseData, type ReleaseFiles } from "@mappingthelaw/core";

export interface DiscoveryOptions {
  /** Persistent public URL of the release's landing page. */
  releaseUrl: string;
  /** Public download URL of the qualified JSON-LD graph. */
  downloadUrl: string;
}

function httpsUrl(value: string): string {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Expected a public HTTPS URL without credentials.");
  }
  return url.href;
}

function publicText(value: string): string {
  if (looksLikeCaseData(value) || /\b(?:\d{5}BG\d{7}|\d{6}\/\d{7}|[A-Z]{2}\d{2}[A-Z0-9]{12,30})\b/i.test(value)) {
    throw new Error("Potential case data in public discovery metadata.");
  }
  return value;
}

/** Describe a public release and its vocabulary. Graph claims and statuses are in the distribution. */
export function releaseToSchemaOrg(
  release: Pick<ReleaseFiles, "manifest" | "concepts" | "norms">,
  options: DiscoveryOptions,
): object {
  const releaseUrl = httpsUrl(options.releaseUrl);
  const downloadUrl = httpsUrl(options.downloadUrl);
  const terms = new URL(releaseUrl);
  terms.hash = "begriffe";
  return {
    "@context": { "@vocab": "https://schema.org/" },
    "@graph": [
      {
        "@type": "Dataset",
        "@id": releaseUrl,
        name: `Mapping the Law, Release ${publicText(release.manifest.release)}`,
        version: release.manifest.release,
        license: "https://creativecommons.org/licenses/by/4.0/",
        inLanguage: "de",
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "application/ld+json",
          contentUrl: downloadUrl,
        },
        about: { "@id": terms.href },
      },
      {
        "@type": "DefinedTermSet",
        "@id": terms.href,
        name: "Begriffe im Graphen",
        hasDefinedTerm: release.concepts.map(concept => ({
          "@type": "DefinedTerm",
          name: publicText(concept.label),
          termCode: publicText(concept.id),
          ...(concept.definition ? { description: publicText(concept.definition) } : {}),
        })),
      },
      ...release.norms.flatMap(norm => {
        if (!norm.url || !norm.quellenstand) return [];
        const url = httpsUrl(norm.url);
        const node = new URL(releaseUrl);
        node.hash = `norm-${encodeURIComponent(publicText(norm.key))}`;
        return [{
          "@type": "Legislation",
          "@id": node.href,
          name: publicText(norm.fundstelle),
          legislationIdentifier: publicText(norm.fundstelle),
          url,
        }];
      }),
    ],
  };
}
