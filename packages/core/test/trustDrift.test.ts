// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
import { describe, expect, it } from 'vitest';
import { driftFindings, driftObservationDrafts, excerptFragments, missingFragments, sealRecord, sha256Hex, snapshotSource, statuteText, type DriftSnapshot } from '../src/index.js';

/** A gesetze-im-internet.de single-norm page in miniature: furniture, heading, paragraphs, a nested numbered list. */
const page = (absatz1: string, extra = '') => `<html><body><div id="level2">zurück weiter Impressum</div>
<div class="jnheader"><span class="jnenbez">&#167; 32</span>&nbsp;<span class="jntitel"></span><span class="jnentitel">Meldevers&#228;umnisse</span></div>
<div class="jnhtml"><div><div class="jurAbsatz">(1) ${absatz1}</div><div class="jurAbsatz">(2) Der Minderungszeitraum betr&#228;gt einen Monat.<div><dl><dt>1.</dt><dd>bei Erstversto&#223;</dd></dl></div> Ende.</div>${extra}</div></div>
<div id="footer">Datenschutz Barrierefreiheitserkl&auml;rung</div></body></html>`;
const ABSATZ = 'Kommen Leistungsberechtigte einer Aufforderung wiederholt nicht nach, mindert sich das Grundsicherungsgeld jeweils um 30 Prozent.';
const QUOTE = 'Kommen Leistungsberechtigte […] wiederholt nicht nach, mindert sich das Grundsicherungsgeld jeweils um 30 Prozent. […] Der Minderungszeitraum beträgt einen Monat.';

describe('statute text', () => {
  it('reads heading and every paragraph, nested lists included, and leaves out page furniture', () => {
    const text = statuteText(page(ABSATZ))!;
    expect(text).toBe(`§ 32\nMeldeversäumnisse\n(1) ${ABSATZ}\n(2) Der Minderungszeitraum beträgt einen Monat. 1. bei Erstverstoß Ende.`);
    expect(text).not.toMatch(/Impressum|Datenschutz|zurück/);
    // A changed footer or navigation is not a change of law.
    expect(sha256Hex(statuteText(page(ABSATZ).replace('Datenschutz', 'Privacy'))!)).toBe(sha256Hex(text));
    expect(statuteText('<html><body>Die Seite ist nicht verfügbar.</body></html>')).toBeUndefined();
  });

  it('checks a quote piece by piece, as check:zitate does', () => {
    expect(excerptFragments(QUOTE)).toEqual(['Kommen Leistungsberechtigte', 'wiederholt nicht nach, mindert sich das Grundsicherungsgeld jeweils um 30 Prozent', 'Der Minderungszeitraum beträgt einen Monat']);
    expect(missingFragments(QUOTE, statuteText(page(ABSATZ))!)).toEqual([]);
    expect(missingFragments(QUOTE, statuteText(page(ABSATZ.replace('30', '10')))!)).toEqual(['wiederholt nicht nach, mindert sich das Grundsicherungsgeld jeweils um 30 Prozent']);
  });
});

describe('drift between snapshots', () => {
  const snap = (takenAt: string, html: string | undefined, quote = QUOTE): DriftSnapshot => ({ format: 'trust-drift-snapshot-v1', takenAt, sources: [snapshotSource('SRC_NORM_SGB2_32', 'https://www.gesetze-im-internet.de/sgb_2/__32.html', html, quote)] });

  it('reports a quote that is no longer verbatim, and a change elsewhere in the norm against the last snapshot', () => {
    const first = snap('2026-10-21', page(ABSATZ));
    expect(first.sources[0]).toMatchObject({ retrieval: 'ok', excerpt: 'match', missing: [] });
    expect(driftFindings(first)).toEqual([]);
    const amended = snap('2026-10-28', page(ABSATZ.replace('30', '10')));
    expect(driftFindings(amended, first)).toMatchObject([{ observation: 'excerpt_mismatch', previousTextDigest: first.sources[0].textDigest }]);
    const added = snap('2026-10-28', page(ABSATZ, '<div class="jurAbsatz">(3) Neuer Absatz.</div>'));
    expect(added.sources[0].excerpt).toBe('match');
    expect(driftFindings(added, first)).toMatchObject([{ observation: 'text_changed', missing: [] }]);
  });

  it('never takes an unreachable or unreadable page for an unchanged one, or for a change', () => {
    const first = snap('2026-10-21', page(ABSATZ));
    for (const later of [snap('2026-10-28', undefined), snap('2026-10-28', '<html>Wartungsarbeiten</html>')]) {
      expect(later.sources[0]).toMatchObject({ textDigest: null, excerpt: 'not_checked' });
      expect(driftFindings(later, first)).toEqual([]);
    }
    expect(snap('2026-10-21', undefined).sources[0].retrieval).toBe('unreachable');
    expect(snap('2026-10-21', '<html>Wartungsarbeiten</html>').sources[0].retrieval).toBe('unreadable');
    // The week after an outage is compared with the last snapshot that read the page, not with the gap.
    const back = snap('2026-11-04', page(ABSATZ, '<div class="jurAbsatz">(3) Neu.</div>'));
    expect(driftFindings(back, first)).toHaveLength(1);
    expect(snap('2026-10-21', page(ABSATZ), '').sources[0].excerpt).toBe('no_quote');
  });

  it('drafts each observation once, as automation, for the source digest recorded now', () => {
    const findings = driftFindings(snap('2026-10-28', page(ABSATZ.replace('30', '10'))));
    const drafts = driftObservationDrafts(findings, () => 'a'.repeat(64), [], '2026-10-28');
    expect(drafts).toHaveLength(1);
    const sealed = sealRecord(drafts[0]);
    expect(sealed).toMatchObject({ actor: { role: 'automation', ref: 'drift-monitor' }, snapshot: 'drift/2026-10-28.json', recordedDigest: 'a'.repeat(64) });
    expect(driftObservationDrafts(findings, () => 'a'.repeat(64), [sealed], '2026-11-04')).toEqual([]);
    expect(driftObservationDrafts(findings, () => undefined, [], '2026-10-28')).toEqual([]);
  });
});
