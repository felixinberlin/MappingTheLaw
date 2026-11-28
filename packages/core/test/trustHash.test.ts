// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// Canonical JSON behind every record id: only plain JSON values are accepted, and equal content gives equal text.
import { describe, expect, it } from 'vitest';
import { canonicalJson, digestOf } from '../src/index.js';

describe('canonicalJson refuses values that JSON cannot hold', () => {
  it('refuses a bigint, function, symbol and undefined, at the top and nested in objects and arrays', () => {
    const bad: unknown[] = [10n, () => 1, Symbol('x'), undefined];
    for (const value of bad) {
      expect(() => canonicalJson(value), String(typeof value)).toThrow(`Unsupported value in canonical JSON: ${typeof value}`);
      expect(() => canonicalJson({ a: value }), `in object ${String(typeof value)}`).toThrow();
      expect(() => canonicalJson([value]), `in array ${String(typeof value)}`).toThrow();
    }
  });

  it('names an undefined object field by its key, so the problem can be found', () => {
    expect(() => canonicalJson({ fehlt: undefined })).toThrow('Undefined value at key fehlt');
  });

  it('refuses non-finite numbers and class instances, and accepts a plain object without a prototype', () => {
    expect(() => canonicalJson(Number.NaN)).toThrow('Non-finite number in canonical JSON');
    expect(() => canonicalJson(new Map([['a', 1]]))).toThrow('Only plain objects in canonical JSON');
    expect(canonicalJson(Object.assign(Object.create(null), { a: 1 }))).toBe('{"a":1}');
  });

  it('sorts keys by code unit, so an uppercase key comes before a lowercase one', () => {
    expect(canonicalJson({ b: 1, a: 3, B: 2 })).toBe('{"B":2,"a":3,"b":1}');
  });

  it('writes a prototype name that is an own field as data, not as a method', () => {
    const body = JSON.parse('{"__proto__":{"x":1},"constructor":"c","toString":2}');
    expect(canonicalJson(body)).toBe('{"__proto__":{"x":1},"constructor":"c","toString":2}');
    expect(digestOf(body)).toBe(digestOf(JSON.parse('{"toString":2,"constructor":"c","__proto__":{"x":1}}')));
  });

  it('gives the same digest for NFC and NFD spellings of the same text', () => {
    // "é" as e + combining acute accent (NFD) and as the single code point (NFC) is one word.
    const nfd = 'Café';
    expect(canonicalJson({ text: nfd })).toBe(canonicalJson({ text: nfd.normalize('NFC') }));
    expect(digestOf({ text: nfd })).toBe(digestOf({ text: 'Café' }));
  });

  // Holes in arrays are refused like undefined.
  it('refuses a sparse array instead of writing it as the same text as an empty array', () => {
    expect(() => canonicalJson(new Array(1))).toThrow();
  });
});
