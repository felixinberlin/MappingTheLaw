// SPDX-License-Identifier: Apache-2.0
// WG-02: the measures the map is arranged by follow the statements' values, so a change of weights moves the nodes.
import { describe, expect, it } from 'vitest';
import { linkWeight, springFor, weightedBarycentre, weightedPageRank } from '../src/knowledge/graphMetrics.js';

describe('graph measures for drawing', () => {
  it('rank a node higher when stronger statements link it, and keep the total at 1', () => {
    const nodes = ['hub', 'a', 'b', 'lone'];
    const strong = weightedPageRank(nodes, [{ a: 'hub', b: 'a', weight: 0.9 }, { a: 'hub', b: 'b', weight: 0.9 }, { a: 'a', b: 'b', weight: 0.1 }]);
    expect([...strong.values()].reduce((s, v) => s + v, 0)).toBeCloseTo(1, 10);
    expect(strong.get('hub')!).toBeGreaterThan(strong.get('a')!);
    expect(strong.get('lone')!).toBeLessThan(strong.get('a')!);
    const weak = weightedPageRank(nodes, [{ a: 'hub', b: 'a', weight: 0.1 }, { a: 'hub', b: 'b', weight: 0.1 }, { a: 'a', b: 'b', weight: 0.9 }]);
    expect(weak.get('hub')!).toBeLessThan(strong.get('hub')!);
    expect(weightedPageRank([], [])).toEqual(new Map());
  });
  it('pull a node towards its strongly linked neighbours, and leave an unlinked one in place', () => {
    expect(weightedBarycentre({ x: 5, y: 5 }, [{ x: 0, y: 0, weight: 3 }, { x: 4, y: 8, weight: 1 }])).toEqual({ x: 1, y: 2 });
    expect(weightedBarycentre({ x: 5, y: 5 }, [])).toEqual({ x: 5, y: 5 });
  });
  it('make strong statements short and stiff springs, and give a statement without value a middle weight', () => {
    expect(springFor(0.6)).toEqual({ length: 130, elasticity: 0.33 });
    expect(springFor(0.9).length).toBeLessThan(springFor(0.3).length);
    expect(springFor(0.9).elasticity).toBeGreaterThan(springFor(0.3).elasticity);
    expect(linkWeight(null)).toBe(0.5);
  });
});
