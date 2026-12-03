import { describe, expect, it } from 'vitest';
import { indexStatute, pathsForProvision } from '../src/index.js';

const document = () => ({
  $format: 'RUML', $specVersion: '1.0', metadata: { version: '2026-07-01' },
  capabilities: [{ id: 'ruml:text-reference', payload: { data: { law: {
    source: { uri: 'https://example.invalid/edition.xml' },
    content: { type: 'article', attrs: { GUID: 'article', eId: 'art-z22' }, content: [{ type: 'num', content: ['§ 22'] }] },
  } } } }],
  rulemap: { nodes: {
    '1': { label: 'Buch', children: ['2'], capabilities: [{ id: 'ruml:text-reference', payload: { refs: [{ id: 'law', type: 'represents' }] } }] },
    '2': { label: 'Paragraf', capabilities: [{ id: 'ruml:text-reference', payload: { refs: [{ id: 'law', type: 'represents', element: 'article' }] } }] },
  } },
});

describe('RUML-Gesetzespfade', () => {
  it('resolves the embedded article number and preserves its edition-specific XML anchor', () => {
    const index = indexStatute(document());
    expect(index.steps['2']?.element).toBe('art-z22');
    expect(pathsForProvision(index, 'sgb_2', 'https://www.gesetze-im-internet.de/sgb_2/__22.html')).toEqual([['1', '2']]);
    expect(pathsForProvision(index, 'sgb_2', 'https://www.gesetze-im-internet.de/sgb_1/__22.html')).toEqual([]);
  });
  it('omits dangling source references and rejects cycles', () => {
    const doc = document();
    doc.rulemap.nodes['2'].capabilities[0]!.payload.refs[0]!.element = 'missing';
    expect(indexStatute(doc).articles).toEqual({});
    doc.rulemap.nodes['1'].children.push('1');
    expect(() => indexStatute(doc)).toThrow('RUML-Pfad');
  });
});
