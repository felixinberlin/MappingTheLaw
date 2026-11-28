// SPDX-License-Identifier: Apache-2.0
// Originally written for Jobcenter-Hilfe; released under Apache-2.0 by the rights holder (decision E15).
// SHA-256 (FIPS 180-4) and canonical JSON for content-addressed trust records. Pure: the core may not use Node's
// crypto or the browser's SubtleCrypto (ADR-001), and record ids must be the same in every runtime.

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** UTF-8 bytes of a string; lone surrogates are rejected rather than silently replaced. */
function utf8(text: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const low = text.charCodeAt(i + 1);
      if (!(low >= 0xdc00 && low <= 0xdfff)) throw new Error('Lone surrogate in text');
      code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) throw new Error('Lone surrogate in text');
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
  }
  return Uint8Array.from(bytes);
}

/** Lowercase hex SHA-256 of the UTF-8 encoding of `text`. */
export function sha256Hex(text: string): string {
  const message = utf8(text);
  const length = message.length;
  const blocks = Math.ceil((length + 9) / 64);
  const padded = new Uint8Array(blocks * 64);
  padded.set(message);
  padded[length] = 0x80;
  const bits = length * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bits / 0x100000000));
  view.setUint32(padded.length - 4, bits >>> 0);

  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let block = 0; block < blocks; block++) {
    for (let t = 0; t < 16; t++) w[t] = view.getUint32(block * 64 + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }
  return [...h].map(word => word.toString(16).padStart(8, '0')).join('');
}

/**
 * Canonical JSON: object keys sorted by code unit, no whitespace, strings NFC-normalized. Only plain JSON values are
 * accepted (no undefined, functions, NaN, Infinity, dates or class instances), so equal content always gives equal
 * text and a digest cannot depend on how a record happened to be written.
 */
export function canonicalJson(value: unknown): string {
  return serializeCanonicalJson(value, text => JSON.stringify(text.normalize('NFC')));
}

/** RFC 8785 canonical JSON for parsed I-JSON values. Preserves Unicode code points. */
export function jcsJson(value: unknown): string {
  return serializeCanonicalJson(value, text => {
    if (/[\uD800-\uDFFF]/u.test(text)) throw new Error('Lone surrogate in JSON string');
    return JSON.stringify(text);
  });
}

function serializeCanonicalJson(value: unknown, serializeString: (text: string) => string): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'boolean': return value ? 'true' : 'false';
    case 'number':
      if (!Number.isFinite(value)) throw new Error('Non-finite number in canonical JSON');
      return JSON.stringify(value);
    case 'string': return serializeString(value);
    case 'object': {
      // A hole is no JSON value: map() would skip it and join() write it as '', the same text as an empty array.
      if (Array.isArray(value)) {
        const items = Array.from(value, (item: unknown, i) =>
          serializeCanonicalJson(i in value ? item : undefined, serializeString));
        return `[${items.join(',')}]`;
      }
      // Object.getPrototypeOf and Object.entries are typed any in the lib; the values are read as unknown instead.
      const prototype: unknown = Object.getPrototypeOf(value);
      if (prototype !== Object.prototype && prototype !== null) throw new Error('Only plain objects in canonical JSON');
      const felder = new Map<string, unknown>(Object.entries(value));
      const entries = Object.keys(value).sort().map(key => {
        const inner = felder.get(key);
        if (inner === undefined) throw new Error(`Undefined value at key ${key}`);
        return `${serializeString(key)}:${serializeCanonicalJson(inner, serializeString)}`;
      });
      return `{${entries.join(',')}}`;
    }
    // Listed so the switch covers every type; each of them is refused like any other unsupported value.
    case 'bigint':
    case 'function':
    case 'symbol':
    case 'undefined':
    default: throw new Error(`Unsupported value in canonical JSON: ${typeof value}`);
  }
}

export const digestOf = (value: unknown) => sha256Hex(canonicalJson(value));
