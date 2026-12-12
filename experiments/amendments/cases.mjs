// SPDX-License-Identifier: Apache-2.0
export const earnings = [false, true].flatMap(child =>
  [0, 100, 400, 519, 520, 521, 556, 603, 600, 900, 999, 1000, 1001, 1200, 1300, 1500, 1800]
    .map(gross => ({ gross, child })));
export const families = [2025, 2026].flatMap(year => [null, 4, 8].map(age => ({ year, age })));
export const housing = [2025, 2026].flatMap(year => [
  ...[550, 600, 899, 900, 901, 1100].map(cold => ({ year, cold, heat: 100, limit: 600 })),
  { year, cold: 1100, heat: 80, limit: 600 },
]);
