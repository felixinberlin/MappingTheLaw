// SPDX-License-Identifier: Apache-2.0

export function standardsPageFromHash(hash: string): string | undefined {
  if (hash === "#standards") return "";
  if (hash === "#standards/projekte") return "projekte";
  if (hash === "#standards/json") return "json";
  if (hash === "#standards/durchlauf") return "durchlauf";
  return /^#standards\/(s(?:1[0-4]|[1-9]))$/.exec(hash)?.[1];
}
