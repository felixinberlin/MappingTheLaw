// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// TRUST-03: the statute text of a fetched page. Entities the page uses, and text that is not HTML at all, must not
// change the text into something the law does not say, nor crash the drift check.
import { describe, expect, it } from 'vitest';
import { driftFindings, excerptFragments, publicTrustStatus, snapshotSource, statuteText, type DriftSnapshot } from '../src/index.js';

const page = (absatz: string) => `<html><body><div id="footer">Impressum</div>
<div class="jnheader"><span class="jnenbez">&#167; 32</span><span class="jnentitel">Meldevers&#228;umnisse</span></div>
<div class="jnhtml"><div><div class="jurAbsatz">(1) ${absatz}</div></div></div></body></html>`;

describe('entities in the statute text', () => {
  it('decodes the named entities the page uses and keeps an unknown name as written', () => {
    expect(statuteText(page('Ein &auml;rger &foo; &amp; &sect; 3'))).toContain('(1) Ein ärger &foo; & § 3');
  });

  it('decodes hexadecimal and decimal character references', () => {
    expect(statuteText(page('&#x00DF;&#228;&#8211;'))).toContain('(1) ßä–');
  });

  // Entity names are looked up on own keys only; a reference beyond U+10FFFF stays as written.
  it('keeps an entity named after an inherited property as written, not as a function or object text', () => {
    const text = statuteText(page('Zeile &constructor; Ende &toString; und &__proto__;'))!;
    expect(text).toContain('(1) Zeile &constructor; Ende &toString; und &__proto__;');
    expect(text).not.toContain('native code');
    expect(text).not.toContain('[object Object]');
  });

  // Entity names are looked up on own keys only; a reference beyond U+10FFFF stays as written.
  it('does not throw for a character reference above the Unicode range', () => {
    expect(() => statuteText(page('Zahl &#x110000; und &#99999999;'))).not.toThrow();
  });
});

describe('excerpt fragments at their edges', () => {
  it('leaves out pieces of eight characters or fewer, and keeps a nine-character piece', () => {
    expect(excerptFragments('Abcdefgh')).toEqual([]);
    expect(excerptFragments('Abcdefghi')).toEqual(['Abcdefghi']);
  });

  it('splits at omissions and insertions in both forms, and trims their punctuation', () => {
    expect(excerptFragments('Erster Teil […] zweiter Teil … [eingefügt] dritter Teil.')).toEqual(['Erster Teil', 'zweiter Teil', 'dritter Teil']);
  });

  it('gives no fragments for an empty quote, which the check reads as "no quote"', () => {
    expect(excerptFragments('')).toEqual([]);
    expect(excerptFragments('[…]')).toEqual([]);
  });
});

describe('snapshot of a page that is not a statute page', () => {
  it('reads an empty page as unreadable, never as an unchanged text', () => {
    expect(snapshotSource('SRC_NORM_SGB2_32', 'https://example.org/x', '', undefined)).toMatchObject({ retrieval: 'unreadable', textDigest: null });
  });

  it('reports no_quote, not a match, when the source has no recorded quote', () => {
    expect(snapshotSource('SRC_NORM_SGB2_32', 'https://example.org/x', page('Text'), '').excerpt).toBe('no_quote');
  });
});

describe('public trust status', () => {
  const latest: DriftSnapshot = {
    format: 'trust-drift-snapshot-v1', takenAt: '2026-11-04',
    sources: [
      { sourceId: 'A', url: 'https://example.org/a', retrieval: 'ok', excerpt: 'match', textDigest: 'a'.repeat(64), missing: [] },
      { sourceId: 'B', url: 'https://example.org/b', retrieval: 'unreachable', excerpt: 'not_checked', textDigest: null, missing: [] },
    ],
  };

  it('is empty before the first snapshot, with no comparison day', () => {
    expect(publicTrustStatus(undefined, [], () => undefined)).toEqual({ format: 'trust-status-v1', abgeglichenAm: null, gelesen: 0, quellen: 0, inPruefung: [] });
  });

  it('counts only the pages that were read, and shows each open page with its earliest observation day', () => {
    const status = publicTrustStatus(latest, [
      { sourceId: 'A', recordedAt: '2026-10-28' }, { sourceId: 'A', recordedAt: '2026-10-21' }, { sourceId: 'UNBEKANNT', recordedAt: '2026-10-01' },
    ], id => (id === 'A' ? 'https://example.org/a' : undefined));
    expect(status).toMatchObject({ abgeglichenAm: '2026-11-04', gelesen: 1, quellen: 2, inPruefung: [{ url: 'https://example.org/a', seit: '2026-10-21' }] });
  });
});

describe('a text changed back to an earlier one', () => {
  it('is no finding against the snapshot that read the same text, however many snapshots lie between', () => {
    const snap = (takenAt: string, absatz: string): DriftSnapshot => ({
      format: 'trust-drift-snapshot-v1', takenAt, sources: [snapshotSource('SRC_NORM_SGB2_32', 'https://example.org/x', page(absatz), undefined)],
    });
    const first = snap('2026-10-21', 'Eins');
    const changed = snap('2026-10-28', 'Zwei');
    const restored = snap('2026-11-04', 'Eins');
    expect(driftFindings(changed, first)).toHaveLength(1);
    expect(driftFindings(restored, changed)).toHaveLength(1);
    expect(driftFindings(restored, first)).toEqual([]);
  });
});
