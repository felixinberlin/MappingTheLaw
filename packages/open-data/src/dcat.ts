// SPDX-License-Identifier: Apache-2.0
// Catalogue entry after DCAT-AP 3.0.0 and DCAT-AP.de 3.0, the German profile for open data portals.
// Pure: no files, no network, no clock. No dcatde:contributorID (portals assign it) and no FIM data.
// Error messages never repeat input values.

export interface CatalogFile {
  readonly name: string;
  readonly title: string;
  readonly mediaType: string;
  readonly bytes: number;
  readonly sha256: string;
}

export interface CatalogInput {
  readonly release: string;
  readonly knownAt: string;
  /** Day the release was published (YYYY-MM-DD). */
  readonly issued: string;
  readonly description: string;
  /** Public folder of the release files, ending with "/". */
  readonly filesUrl: string;
  readonly homepage: string;
  readonly contactUrl: string;
  readonly files: readonly CatalogFile[];
}

const de = (text: string) => ({ "@language": "de", "@value": text });
const day = (text: string) => ({ "@type": "xsd:date", "@value": text });
const ref = (iri: string, type?: string) => (type ? { "@id": iri, "@type": type } : { "@id": iri });

const LICENSE = "http://dcat-ap.de/def/licenses/cc-by/4.0";
const EU = "http://publications.europa.eu/resource/authority/";
const RELATIVE_FILE = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;
const MEDIA_TYPE = /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/;
const HEX_64 = /^[0-9a-f]{64}$/;
const RELEASE_TAG = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function nonEmpty(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Expected non-empty ${label}.`);
  }
  return value.trim();
}

function isoDate(value: unknown, label: string): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Invalid ISO date for ${label}.`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`Invalid calendar date for ${label}.`);
  }
  return value;
}

function safeHttpsUrl(value: unknown, label: string, { trailingSlash = false } = {}): string {
  if (typeof value !== "string" || /[\u0000-\u0020<>"{}|^`\\]/.test(value)) {
    throw new Error(`Invalid HTTPS URL for ${label}.`);
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid HTTPS URL for ${label}.`);
  }
  if (parsed.protocol !== "https:" || !parsed.hostname) {
    throw new Error(`Expected HTTPS URL for ${label}.`);
  }
  if (trailingSlash && !value.endsWith("/")) {
    throw new Error(`Expected trailing slash for ${label}.`);
  }
  return value;
}

function safeRelativeFile(value: unknown): string {
  if (typeof value !== "string" || value.startsWith("/") || value.includes("..") || !RELATIVE_FILE.test(value)) {
    throw new Error("Invalid relative distribution file name.");
  }
  const segments = value.split("/");
  if (segments.some((seg) => seg === "." || seg === ".." || seg === "")) {
    throw new Error("Invalid relative distribution file name.");
  }
  return value;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Build a deterministic DCAT-AP.de 3.0 / DCAT-AP 3.0.0 JSON-LD catalogue for a checked release. */
export function dcatCatalog(input: CatalogInput): object {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Expected a catalogue input object.");
  }
  const release = nonEmpty(input.release, "release version");
  if (!RELEASE_TAG.test(release)) throw new Error("Invalid release version format.");
  isoDate(input.knownAt, "knownAt");
  const issued = isoDate(input.issued, "issued");
  const description = nonEmpty(input.description, "description");
  const filesUrl = safeHttpsUrl(input.filesUrl, "filesUrl", { trailingSlash: true });
  const homepage = safeHttpsUrl(input.homepage, "homepage");
  const contactUrl = safeHttpsUrl(input.contactUrl, "contactUrl");

  if (!Array.isArray(input.files) || input.files.length === 0) {
    throw new Error("Expected at least one distribution file.");
  }

  const seenNames = new Set<string>();
  const files = input.files.map((file) => {
    if (file === null || typeof file !== "object" || Array.isArray(file)) {
      throw new Error("Expected a distribution file object.");
    }
    const name = safeRelativeFile(file.name);
    if (seenNames.has(name)) throw new Error("Duplicate distribution file name.");
    seenNames.add(name);
    const title = nonEmpty(file.title, "distribution title");
    if (typeof file.mediaType !== "string" || !MEDIA_TYPE.test(file.mediaType)) {
      throw new Error("Invalid IANA media type.");
    }
    if (typeof file.bytes !== "number" || !Number.isSafeInteger(file.bytes) || file.bytes < 0) {
      throw new Error("Expected non-negative integer byte size.");
    }
    if (typeof file.sha256 !== "string" || !HEX_64.test(file.sha256)) {
      throw new Error("Expected 64-character lowercase hex SHA-256.");
    }
    return { name, title, mediaType: file.mediaType, bytes: file.bytes, sha256: file.sha256 };
  }).sort((a, b) => compareText(a.name, b.name));

  const homepageBase = homepage.includes("#") ? homepage.slice(0, homepage.indexOf("#")) : homepage;
  const datasetId = `${homepageBase}#datensatz-${release}`;
  const publisherId = `${homepageBase}#projekt`;
  const langDeu = `${EU}language/DEU`;
  const accessPublic = `${EU}access-right/PUBLIC`;
  const themeJust = `${EU}data-theme/JUST`;
  const themeSoci = `${EU}data-theme/SOCI`;
  const availableIri = `${EU}planned-availability/AVAILABLE`;

  return {
    "@context": {
      dcat: "http://www.w3.org/ns/dcat#",
      dcatap: "http://data.europa.eu/r5r/",
      dcatde: "http://dcat-ap.de/def/dcatde/",
      dcterms: "http://purl.org/dc/terms/",
      foaf: "http://xmlns.com/foaf/0.1/",
      rdfs: "http://www.w3.org/2000/01/rdf-schema#",
      skos: "http://www.w3.org/2004/02/skos/core#",
      spdx: "http://spdx.org/rdf/terms#",
      vcard: "http://www.w3.org/2006/vcard/ns#",
      xsd: "http://www.w3.org/2001/XMLSchema#",
    },
    "@graph": [
      {
        "@id": publisherId,
        "@type": "foaf:Agent",
        "foaf:name": de("Mapping the Law"),
        "foaf:homepage": ref(homepage, "foaf:Document"),
      },
      {
        "@id": `${homepageBase}#katalog`,
        "@type": "dcat:Catalog",
        "dcterms:title": de("Mapping the Law: Daten"),
        "dcterms:description": de("Versionierte Releases eines offenen Wissensgraphen zum deutschen Sozialrecht."),
        "dcterms:publisher": ref(publisherId),
        "dcterms:language": ref(langDeu, "dcterms:LinguisticSystem"),
        "foaf:homepage": ref(homepage, "foaf:Document"),
        "dcat:dataset": ref(datasetId),
      },
      {
        "@id": datasetId,
        "@type": "dcat:Dataset",
        "dcterms:title": de(`Wissensgraph Sozialrecht, Release ${release}`),
        "dcterms:description": de(description),
        "dcterms:publisher": ref(publisherId),
        "dcterms:identifier": `mapping-the-law-${release}`,
        "dcterms:issued": day(issued),
        "dcterms:language": ref(langDeu, "dcterms:LinguisticSystem"),
        "dcterms:accessRights": ref(accessPublic, "dcterms:RightsStatement"),
        "dcat:version": release,
        "dcat:landingPage": ref(homepage, "foaf:Document"),
        "dcat:contactPoint": {
          "@type": "vcard:Kind",
          "vcard:fn": "Mapping the Law",
          "vcard:hasURL": ref(contactUrl),
        },
        "dcat:keyword": ["Sozialrecht", "SGB II", "Wissensgraph", "Rechtsinformation"].map(de),
        "dcat:theme": [
          {
            "@id": themeJust,
            "@type": "skos:Concept",
            "skos:prefLabel": de("Justiz, Rechtssystem und öffentliche Sicherheit"),
          },
          {
            "@id": themeSoci,
            "@type": "skos:Concept",
            "skos:prefLabel": de("Bevölkerung und Gesellschaft"),
          },
        ],
        "dcat:distribution": files.map((f) => ref(`${datasetId}-${f.name}`)),
      },
      ...files.map((f) => ({
        "@id": `${datasetId}-${f.name}`,
        "@type": "dcat:Distribution",
        "dcterms:title": de(f.title),
        "dcat:accessURL": ref(`${filesUrl}${f.name}`, "rdfs:Resource"),
        "dcat:downloadURL": ref(`${filesUrl}${f.name}`, "rdfs:Resource"),
        "dcterms:license": ref(LICENSE, "dcterms:LicenseDocument"),
        "dcatde:licenseAttributionByText": de("Mapping the Law"),
        "dcatap:availability": {
          "@id": availableIri,
          "@type": "skos:Concept",
          "skos:prefLabel": de("verfügbar"),
        },
        "dcat:mediaType": ref(`http://www.iana.org/assignments/media-types/${f.mediaType}`, "dcterms:MediaType"),
        "dcat:byteSize": { "@type": "xsd:nonNegativeInteger", "@value": String(f.bytes) },
        "spdx:checksum": {
          "@type": "spdx:Checksum",
          "spdx:algorithm": ref("http://spdx.org/rdf/terms#checksumAlgorithm_sha256", "spdx:ChecksumAlgorithm"),
          "spdx:checksumValue": { "@type": "xsd:hexBinary", "@value": f.sha256 },
        },
      })),
    ],
  };
}
