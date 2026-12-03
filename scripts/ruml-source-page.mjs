// SPDX-License-Identifier: Apache-2.0
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function statutePage(document, index) {
  const text = Object.values(document.capabilities.find(c => c.id === 'ruml:text-reference').payload.data)[0];
  const body = text.content.content.find(el => el.type === 'act')?.content.find(el => el.type === 'body');
  if (!body) throw Error('Gesetzeskörper fehlt');
  const anchors = new Set();
  const levels = { chapter: 'h2', section: 'h3', subsection: 'h4', article: 'h5' };
  const tags = { paragraph: 'div', p: 'div', num: 'span', item: 'div', blockList: 'div', table: 'table', tr: 'tr', th: 'th', td: 'td' };
  function render(el) {
    if (typeof el === 'string') return escape(el);
    if (el.type === 'br') return '<br>';
    const children = el.content ?? [];
    if (Object.hasOwn(levels, el.type)) {
      const id = el.attrs.eId;
      if (!id || anchors.has(id)) throw Error('Fehlender oder doppelter Quellenanker');
      anchors.add(id);
      const heading = c => c.type === 'num' || c.type === 'heading';
      const tag = levels[el.type];
      return `<section><${tag} id="${escape(id)}">${children.filter(heading).map(render).join(' ')}</${tag}>\n${children.filter(c => !heading(c)).map(render).join('\n')}</section>`;
    }
    const content = children.map(render).join('');
    const tag = tags[el.type];
    return tag ? `<${tag}>${content}</${tag}>` : content;
  }
  const content = render(body);
  for (const { element } of Object.values(index.steps)) {
    if (element && !anchors.has(element)) throw Error('Pfadschritt ohne Quellenanker: ' + element);
  }
  return `<!doctype html>
<html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(text.title)} · ${escape(index.edition)}</title>
<style>html{color-scheme:light dark}body{max-width:76ch;margin:auto;padding:0 1rem 5rem;font:1rem/1.6 system-ui}header{position:sticky;top:0;background:Canvas;border-bottom:1px solid;padding:.4rem 0}h2,h3,h4,h5{font-size:1.25rem;scroll-margin-top:4rem}div{margin:.35rem 0}td,th{border:1px solid;padding:.3rem}:target{outline:2px solid;padding:.3rem}</style>
<header>SGB II · RUML-Fassung vom <time>${escape(index.edition)}</time></header>
<main><h1>${escape(text.title)}</h1>${content}</main></html>\n`;
}
