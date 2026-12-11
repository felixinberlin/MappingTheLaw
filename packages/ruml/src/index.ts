// SPDX-License-Identifier: Apache-2.0
/** The structural, embedded-statute subset of RUML 1.0. */
interface Element {
  type: string;
  attrs?: { GUID?: string; eId?: string };
  content?: (string | Element)[];
}
interface Reference { id: string; type: string; element?: string }
interface Capability<T> { id: string; payload: T }
interface Document {
  $format: string;
  $specVersion: string;
  metadata: { version: string };
  capabilities: Capability<{ data?: Record<string, { source: { uri: string }; content: Element }> }>[];
  rulemap: { nodes: Record<string, {
    label: string; children?: string[]; capabilities?: Capability<{ refs?: Reference[] }>[];
  }> };
}
export interface PathStep { label: string; element: string }
export interface StatuteIndex {
  edition: string;
  source: string;
  steps: Record<string, PathStep>;
  articles: Record<string, string[][]>;
}

/** Follow child links from the book root. Index articles only after resolving their
 * represents reference to a numbered article in the embedded official text. */
export function indexStatute(doc: Document): StatuteIndex {
  if (doc.$format !== 'RUML' || doc.$specVersion !== '1.0') throw Error('RUML 1.0 erwartet');
  const texts = Object.entries(doc.capabilities.find(c => c.id === 'ruml:text-reference')?.payload.data ?? {});
  if (texts.length !== 1) throw Error('Genau ein eingebetteter Gesetzestext erforderlich');
  const [textId, text] = texts[0]!;
  const source = new URL(text.source.uri);
  if (source.protocol !== 'https:') throw Error('HTTPS-Quelle erforderlich');
  const elements = new Map<string, Element>();
  function collect(el: Element) {
    if (el.attrs?.GUID) elements.set(el.attrs.GUID, el);
    for (const child of el.content ?? []) if (typeof child !== 'string') collect(child);
  }
  collect(text.content);
  const index: StatuteIndex = { edition: doc.metadata.version, source: source.href, steps: {}, articles: {} };
  function visit(key: string, ancestors: string[]) {
    const node = doc.rulemap.nodes[key];
    if (!node || !/^\d+$/.test(key) || ancestors.includes(key)) throw Error('Ungültiger RUML-Pfad');
    const path = [...ancestors, key];
    const ref = node.capabilities?.find(c => c.id === 'ruml:text-reference')?.payload.refs
      ?.find(r => r.type === 'represents' && r.id === textId);
    const el = ref?.element ? elements.get(ref.element) : undefined;
    if (ref && (el?.attrs?.eId || (key === '1' && !ref.element))) {
      index.steps[key] = { label: node.label, element: el?.attrs?.eId ?? '' };
      if (el?.type === 'article' && path.every(id => Object.hasOwn(index.steps, id))) {
        const num = el.content?.find((c): c is Element => typeof c !== 'string' && c.type === 'num');
        const match = /^§\s*(\d+[a-z]*)$/.exec(num?.content?.join('').trim() ?? '');
        if (match) (index.articles[match[1]!] ??= []).push(path);
      }
    }
    for (const child of node.children ?? []) visit(child, path);
  }
  visit('1', []);
  const used = new Set(Object.values(index.articles).flat(2));
  for (const id of Object.keys(index.steps)) if (!used.has(id)) delete index.steps[id];
  return index;
}

/** Graph norm URLs identify the containing provision even for a narrower citation. */
export function pathsForProvision(index: StatuteIndex, statuteDirectory: string, url?: string | null) {
  const match = /^https:\/\/www\.gesetze-im-internet\.de\/([a-z0-9_]+)\/__(\d+[a-z]*)\.html$/.exec(url ?? '');
  return match && match[1] === statuteDirectory ? index.articles[match[2]!] ?? [] : [];
}
export * from './decision.js';
