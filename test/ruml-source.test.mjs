// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('liefert alle Ziele des RUML-Index in der passenden lokalen Fassung aus', () => {
  const dir = new URL('../packages/ruml/data/', import.meta.url);
  const index = JSON.parse(readFileSync(new URL('sgb2-ruml.json', dir), 'utf8'));
  const html = readFileSync(new URL(`sgb2-${index.edition}.html`, dir), 'utf8');
  expect(html).toContain(`<time>${index.edition}</time>`);
  const anchors = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
  expect(new Set(anchors).size).toBe(anchors.length);
  for (const step of Object.values(index.steps)) {
    if (step.element) expect(anchors).toContain(step.element);
  }
  expect(html).toMatch(/id="hauptteil-n1_kapitel-n2">.*?Anspruchsvoraussetzungen</);
});
