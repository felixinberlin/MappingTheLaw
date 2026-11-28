// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Trust ledger records: the kind lookup and the field checks must read only the kinds and fields the shapes name.
// A prototype name ("constructor", "toString", "__proto__") is neither a kind nor a field.
import { describe, expect, it } from 'vitest';
import { checkRecord, digestOf, sealRecord, validateRecord, type TrustRecordBody } from '../src/index.js';

const signoff = () => sealRecord({
  format: 'trust-record-v1', recordedAt: '2026-10-10', actor: { role: 'reviewer', ref: 'rev-a' },
  kind: 'fixture_signoff', fixtureId: 'frist-widerspruch-vierter-tag', fixtureDigest: 'a'.repeat(64), rationale: 'Nachgerechnet.', validUntil: null,
} as TrustRecordBody);

const PROTOTYPE_NAMES = ['constructor', 'toString', 'hasOwnProperty', 'valueOf', '__proto__', 'isPrototypeOf'];

describe('checkRecord', () => {
  it('returns a valid record typed, with the id it has by content', () => {
    const record = signoff();
    const check = checkRecord(record);
    expect(check).toEqual({ ok: true, record });
    expect(check.ok && check.record.id).toBe(record.id);
  });

  it('rejects a value that is not a plain object with "not an object"', () => {
    for (const bad of [null, undefined, 'fixture_signoff', 7, [signoff()]]) {
      expect(checkRecord(bad)).toEqual({ ok: false, problems: ['not an object'] });
    }
  });

  it('reports a missing or non-string kind by its text, never as a kind', () => {
    const { kind: _kind, ...withoutKind } = signoff();
    expect(checkRecord(withoutKind)).toEqual({ ok: false, problems: ['unknown kind undefined'] });
    expect(checkRecord({ ...signoff(), kind: 42 })).toEqual({ ok: false, problems: ['unknown kind 42'] });
  });

  it('refuses every prototype name as a kind, with the name in the problem', () => {
    for (const kind of PROTOTYPE_NAMES) {
      expect(checkRecord({ ...signoff(), kind }), kind).toEqual({ ok: false, problems: [`unknown kind ${kind}`] });
    }
  });

  it('refuses a record whose id is missing, wrong or a prototype name', () => {
    const record = signoff();
    expect(validateRecord({ ...record, id: undefined })).toEqual(['id does not match content']);
    expect(validateRecord({ ...record, id: 'b'.repeat(64) })).toEqual(['id does not match content']);
    expect(validateRecord({ ...record, id: 'constructor' })).toEqual(['id does not match content']);
  });

  it('reports the author problem by role and kind, and the checks after it still run', () => {
    expect(validateRecord({ ...signoff(), actor: { role: 'automation', ref: 'drift-monitor' } })).toEqual(['automation may not write fixture_signoff', 'id does not match content']);
  });
});

describe('validateRecord with prototype names', () => {
  it('names the kind as unknown for each prototype name, with no field problems', () => {
    for (const kind of PROTOTYPE_NAMES) {
      expect(validateRecord({ id: 'x', kind, format: 'trust-record-v1' })).toEqual([`unknown kind ${kind}`]);
    }
  });

  it('keeps a kind that is a real name but a mistyped one unknown', () => {
    expect(validateRecord({ ...signoff(), kind: 'fixture_signoffs' })).toEqual(['unknown kind fixture_signoffs']);
  });

  it('reports an unexpected field that is not a prototype name', () => {
    // Field problems are reported alone: the id is not compared while the body has the wrong fields.
    expect(validateRecord({ ...signoff(), note: 'x' })).toEqual(['unexpected field note']);
  });

  // Record fields are matched against the shape's own keys only, never inherited names.
  it('reports an extra field named after an inherited property as unexpected', () => {
    expect(validateRecord({ ...signoff(), constructor: 'x' })).toContain('unexpected field constructor');
  });

  it('reports an extra field named "toString" as unexpected', () => {
    expect(validateRecord({ ...signoff(), toString: 'x' })).toContain('unexpected field toString');
  });

  // Record fields are matched against the shape's own keys only, never inherited names.
  it('rejects an actor without a ref when the second field is named "constructor"', () => {
    // The body is sealed with its own id, so only the actor check can reject it.
    const { id: _id, ...body } = signoff();
    const actorBody = { ...body, actor: { role: 'reviewer', constructor: 'rev-a' } };
    expect(validateRecord({ ...actorBody, id: digestOf(actorBody) })).not.toEqual([]);
  });

  // Record fields are matched against the shape's own keys only, never inherited names.
  it('returns problems instead of throwing for an actor with an own "__proto__" field', () => {
    const actor = JSON.parse('{"role":"reviewer","__proto__":1}');
    expect(() => checkRecord({ ...signoff(), actor })).not.toThrow();
    expect(checkRecord({ ...signoff(), actor }).ok).toBe(false);
  });
});

describe('record rules named by kind', () => {
  const admission = (validFrom: string, validUntil: string | null) => ({
    format: 'trust-record-v1', recordedAt: '2026-10-01', actor: { role: 'maintainer', ref: 'maintainer' },
    kind: 'reviewer_admission', reviewerId: 'rev-a', qualification: 'Fachanwalt für Sozialrecht', scopes: ['fixtures'], validFrom, validUntil,
  });

  it('refuses an admission whose validUntil is before validFrom', () => {
    expect(validateRecord({ ...admission('2026-10-01', '2026-09-30'), id: 'x' })).toContain('validUntil before validFrom');
  });

  it('accepts an admission ending on its first day, and one with no end', () => {
    expect(validateRecord(sealRecord(admission('2026-10-01', '2026-10-01') as TrustRecordBody))).toEqual([]);
    expect(validateRecord(sealRecord(admission('2026-10-01', null) as TrustRecordBody))).toEqual([]);
  });

  it('refuses duplicate scopes of an admission', () => {
    expect(validateRecord({ ...admission('2026-10-01', null), scopes: ['fixtures', 'fixtures'], id: 'x' })).toContain('duplicate scope');
  });

  it('keeps a reading only as a number: a string, a negative number or a prototype name is refused', () => {
    const resolution = (kept: unknown, fixtures: string[] = ['frist-widerspruch-vierter-tag']) => ({
      format: 'trust-record-v1', recordedAt: '2026-10-10', actor: { role: 'reviewer', ref: 'rev-a' },
      kind: 'conflict_resolution', conflict: 'c'.repeat(64), kept, rationale: 'Entschieden.', fixtures, supersedes: [], id: 'x',
    });
    expect(validateRecord(resolution(0))).not.toContain('invalid kept');
    expect(validateRecord(resolution(null, []))).not.toContain('invalid kept');
    expect(validateRecord(resolution('0'))).toContain('invalid kept');
    expect(validateRecord(resolution(-1))).toContain('invalid kept');
    expect(validateRecord(resolution(1.5))).toContain('invalid kept');
    expect(validateRecord(resolution('constructor'))).toContain('invalid kept');
  });

  it('refuses a keeping of a reading without a regression case that computes it', () => {
    expect(validateRecord({ format: 'trust-record-v1', recordedAt: '2026-10-10', actor: { role: 'reviewer', ref: 'rev-a' }, kind: 'conflict_resolution', conflict: 'c'.repeat(64), kept: 0, rationale: 'Entschieden.', fixtures: [], supersedes: [], id: 'x' }))
      .toContain('keeping one reading needs a regression case that computes it');
  });
});
