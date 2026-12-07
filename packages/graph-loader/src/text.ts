// SPDX-License-Identifier: Apache-2.0
// The words of the loader. It ships German (decision E21); an application in
// another language passes its own table to setGraphLoaderText once, before it renders.
// Problems the core finds in a file stay in the core's words.

const GERMAN = {
  invalidJson: "Die Datei ist kein gültiges JSON.",
  moreProblems: "… und {n} weitere Probleme.",
  size: "{relations} Verbindungen, {normLinks} Zuordnungen zu Normen, {concepts} Begriffe, Datenstand {date}",
  example: "Beispiel „{name}“ ({scope}) · {size}",
  release: "Gesamter Graph, {name} · {size}",
  editionMissing: " · {n} Aussagen der Fassung fehlen im Graphen",
  edition: "Fassung aus {file} auf „{name}“ · {size}{missing}",
  file: "Eigener Graph „{name}“ aus {file} · {size}",
  releaseFailed: "Der Release konnte nicht geladen werden: {error}",
  region: "Angezeigter Graph",
  heading: "Eigenen Graphen laden",
  load: "Graph laden",
  loading: "Lädt …",
  loadRelease: "Gesamten Graphen laden (Release {version})",
  reset: "Beispiel wiederherstellen",
  explain: "Der gesamte Graph kommt aus dem veröffentlichten Release. Ein Graph-Paket (zum Beispiel ein Export aus dem eigenen Wissensstand) ersetzt das Beispiel; eine Fassung (Snapshot) wählt aus dem geladenen Graphen die Aussagen aus, die sie enthält. Die Datei bleibt in Ihrem Browser. Nichts wird hochgeladen.",
  notLoaded: "Die Datei wurde nicht geladen:",
} as const;

/** Every text of the loader, with the same keys in each language. */
export type GraphLoaderText = { readonly [K in keyof typeof GERMAN]: string };
export const germanGraphLoaderText: GraphLoaderText = GERMAN;

let text: GraphLoaderText = GERMAN;

/** Words for another language; call once before rendering. */
export function setGraphLoaderText(own: GraphLoaderText): void {
  text = own;
}

export function t(key: keyof GraphLoaderText, params: Readonly<Record<string, string | number>> = {}): string {
  return text[key].replace(/\{(\w+)\}/g, (all, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : all));
}
