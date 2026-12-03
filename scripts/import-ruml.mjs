// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { statutePage } from './ruml-source-page.mjs';
import { indexStatute } from '../packages/ruml/dist/index.js';

const bytes = readFileSync(process.argv[2]);
const document = JSON.parse(bytes);
const index = indexStatute(document);
if (process.argv[3] === '--html') {
  process.stdout.write(statutePage(document, index));
} else {
  console.log(JSON.stringify({ sha256: createHash('sha256').update(bytes).digest('hex'), ...index }, null, 2));
}
