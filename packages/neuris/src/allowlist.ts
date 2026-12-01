// SPDX-License-Identifier: Apache-2.0
// Pure SSRF allowlist and search URL builders for official federal NeuRIS endpoints.
// Builds URLs without performing any network requests.

export const NEURIS_TESTPHASE_ORIGIN = "https://testphase.rechtsinformationen.bund.de";
export const NEURIS_PROD_ORIGIN = "https://rechtsinformationen.bund.de";

export const NEURIS_ALLOWED_HOSTS: ReadonlySet<string> = new Set([
  "testphase.rechtsinformationen.bund.de",
  "rechtsinformationen.bund.de",
]);

function checkAllowedUrl(url: URL): void {
  if (url.protocol !== "https:") {
    throw new Error("NeuRIS origin must use HTTPS.");
  }
  if (url.username !== "" || url.password !== "") {
    throw new Error("NeuRIS URL must not contain credentials.");
  }
  if (url.port !== "") {
    throw new Error("NeuRIS URL must not specify a custom port.");
  }
  if (!NEURIS_ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error("Host is not in NeuRIS allowlist.");
  }
}

/** Validates that a portal origin uses HTTPS on an official federal NeuRIS host. */
export function assertAllowedNeurisOrigin(origin: string = NEURIS_TESTPHASE_ORIGIN): URL {
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new Error("Invalid NeuRIS origin URL.");
  }
  checkAllowedUrl(parsed);
  return parsed;
}

/** Resolves a relative or absolute content URL only if it stays within the strict NeuRIS HTTPS allowlist. */
export function resolveAllowedNeurisUrl(
  rawPath: string | null | undefined,
  origin: string = NEURIS_TESTPHASE_ORIGIN,
): string | null {
  if (!rawPath || typeof rawPath !== "string") return null;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.startsWith("//")) return null;
  const base = assertAllowedNeurisOrigin(origin);
  try {
    const resolved = new URL(trimmed, base.origin);
    checkAllowedUrl(resolved);
    return resolved.toString();
  } catch {
    return null;
  }
}

export interface NeurisLegislationSearchOptions {
  readonly origin?: string;
  readonly size?: number;
  readonly pageIndex?: number;
  readonly temporalCoverageFrom?: string;
  readonly temporalCoverageTo?: string;
}

/** Builds an allowlisted `/v1/legislation` search URL (does not send a request). */
export function buildNeurisLegislationSearchUrl(
  searchTerm: string,
  options?: NeurisLegislationSearchOptions,
): string {
  const base = assertAllowedNeurisOrigin(options?.origin);
  const url = new URL("/v1/legislation", base.origin);
  if (searchTerm.trim()) {
    url.searchParams.set("searchTerm", searchTerm.trim());
  }
  if (options?.size !== undefined) {
    url.searchParams.set("size", String(Math.max(1, Math.min(100, Math.trunc(options.size)))));
  }
  if (options?.pageIndex !== undefined) {
    url.searchParams.set("pageIndex", String(Math.max(0, Math.trunc(options.pageIndex))));
  }
  if (options?.temporalCoverageFrom) {
    url.searchParams.set("temporalCoverageFrom", options.temporalCoverageFrom);
  }
  if (options?.temporalCoverageTo) {
    url.searchParams.set("temporalCoverageTo", options.temporalCoverageTo);
  }
  return url.toString();
}

export interface NeurisRechtsprechungSearchOptions {
  readonly origin?: string;
  readonly court?: string;
  readonly size?: number;
  readonly pageIndex?: number;
}

/**
 * Builds an allowlisted `/v1/rechtsprechung` search URL (does not send a request).
 * Legacy `/v1/case-law` was retired by BMJ/DigitalService (HTTP 410 Gone) and must not be used.
 */
export function buildNeurisRechtsprechungSearchUrl(
  searchTerm: string,
  options?: NeurisRechtsprechungSearchOptions,
): string {
  const base = assertAllowedNeurisOrigin(options?.origin);
  const url = new URL("/v1/rechtsprechung", base.origin);
  if (searchTerm.trim()) {
    url.searchParams.set("searchTerm", searchTerm.trim());
  }
  if (options?.court?.trim()) {
    url.searchParams.set("court", options.court.trim());
  }
  if (options?.size !== undefined) {
    url.searchParams.set("size", String(Math.max(1, Math.min(100, Math.trunc(options.size)))));
  }
  if (options?.pageIndex !== undefined) {
    url.searchParams.set("pageIndex", String(Math.max(0, Math.trunc(options.pageIndex))));
  }
  return url.toString();
}
