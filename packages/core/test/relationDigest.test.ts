// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { jcsJson, relationDigest, type VoteRelation } from '../src/index.js';

const citation = { fundstelle: '§ 66 Abs. 3 SGB I', quellenstand: '2026-11-23' };
const relation: VoteRelation = {
  id: 'rel:example',
  s: 'concept:versagung',
  p: 'requires',
  o: 'concept:hinweis',
  applicability: { mode: 'open_ended', from: '2026-11-23' },
  evidence: [citation],
};

describe('expert vote relation digest', () => {
  it('hashes the canonical projection with SHA-256', () => {
    expect(relationDigest(relation)).toBe(
      'sha256:ee911bf167e20744584f3cf1abe9d53d3c58d938beafebfcf842762535140ad1',
    );
  });

  it('pins the relation, time period, scope, cited location and source date', () => {
    const digest = relationDigest(relation);
    for (const change of [
      { s: 'concept:andere-versagung' },
      { p: 'limited_by' },
      { o: 'concept:frist' },
      { applicability: { mode: 'open_ended', from: '2027-01-01' } },
      { scope: 'Nach Ablauf einer angemessenen Frist.' },
      { evidence: [{ ...citation, fundstelle: '§ 66 Abs. 1 SGB I' }] },
      { evidence: [{ ...citation, quellenstand: '2027-01-01' }] },
      { evidence: [citation, { fundstelle: '§ 65 SGB I', quellenstand: '2026-11-23' }] },
    ]) {
      expect(relationDigest({ ...relation, ...change })).not.toBe(digest);
    }
  });

  it('omits display and model metadata from the fingerprint', () => {
    const displayed = {
      ...relation, id: 'rel:other', modelAssessment: { agree: 4 },
      evidence: [{ ...citation, normKey: 'sgb1_66', note: 'Erläuterung für die Darstellung' }],
    };
    expect(relationDigest(displayed)).toBe(relationDigest(relation));
  });
});

describe('RFC 8785 canonical JSON', () => {
  it('orders object keys lexically and leaves array order intact', () => {
    expect(jcsJson({ b: [{ c: 1, a: 2 }, 0], 2: 0, 10: 1 })).toBe('{"10":1,"2":0,"b":[{"a":2,"c":1},0]}');
  });

  it('preserves Unicode sequences and rejects unpaired surrogates', () => {
    expect(jcsJson({ text: 'ä' })).not.toBe(jcsJson({ text: 'ä'.normalize('NFD') }));
    expect(jcsJson({ text: '😀' })).toBe('{"text":"😀"}');
    expect(() => jcsJson({ text: '\ud800' })).toThrow('Lone surrogate');
    expect(() => jcsJson({ ['\udc00']: 0 })).toThrow('Lone surrogate');
  });
});

describe('release relation id', () => {
  it('is SHA-256 over the canonical subject, type and object, the same as in release 0.1.0', async () => {
    const { readFileSync } = await import('node:fs');
    const [first] = JSON.parse(readFileSync(new URL('../../../data/releases/0.1.0/relations.json', import.meta.url), 'utf8'));
    const { releaseRelationId } = await import('../src/index.js');
    expect(releaseRelationId(first.s, first.p, first.o)).toBe(first.id);
  });
});
