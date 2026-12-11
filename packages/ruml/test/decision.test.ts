import { describe, expect, it } from 'vitest';
import { combine, evaluate, leafWeight, nextQuestions, openLeaves, type DecisionMap } from '../src/index.js';

// Synthetic: 1 = 2 AND 3 AND 4; 3 = 5 OR 6.
const map: DecisionMap = { nodes: {
  '1': { label: 'Antrag vollständig', operator: 'AND', children: ['2', '3', '4'] },
  '2': { label: 'Zuständigkeit' },
  '3': { label: 'Nachweis', operator: 'OR', children: ['5', '6'] },
  '4': { label: 'Betrag' },
  '5': { label: 'Rechnung' },
  '6': { label: 'Angebot' },
} };

describe('RUML-Entscheidung', () => {
  it('combines values by strong Kleene logic', () => {
    expect(combine('AND', ['true', 'unknown'])).toBe('unknown');
    expect(combine('AND', ['false', 'unknown'])).toBe('false');
    expect(combine('OR', ['true', 'unknown'])).toBe('true');
    expect(combine('OR', ['false', 'false'])).toBe('false');
    expect(combine('NOT_AND', ['true', 'true'])).toBe('false');
    expect(combine('NOT_OR', ['unknown', 'false'])).toBe('unknown');
    expect(combine('XOR', ['true', 'false'])).toBe('unknown');
    expect(combine('AND', [])).toBe('unknown');
  });

  it('evaluates the tree and leaves unanswered leaves open', () => {
    expect(evaluate(map, {})['1']).toBe('unknown');
    expect(evaluate(map, { '2': 'true', '6': 'true', '4': 'true' })).toMatchObject({ '1': 'true', '3': 'true', '5': 'unknown' });
    expect(evaluate(map, { '2': 'false' })['1']).toBe('false');
  });

  it('drops leaves below a decided node from the open questions', () => {
    expect(openLeaves(map, {})).toEqual(['2', '5', '6', '4']);
    expect(openLeaves(map, { '5': 'true' })).toEqual(['2', '4']);
    expect(openLeaves(map, { '2': 'false' })).toEqual([]);
  });

  it('ranks leaves that can decide the root before leaves that decide a branch', () => {
    expect(leafWeight(map, {}, '2')).toBe(2);
    expect(leafWeight(map, {}, '5')).toBe(1);
    expect(leafWeight(map, { '2': 'true' }, '2')).toBe(0);
    expect(nextQuestions(map, {}).map(q => q.leaf)).toEqual(['2', '4', '5', '6']);
    expect(nextQuestions(map, { '2': 'true', '4': 'true' })).toEqual([{ leaf: '5', weight: 2 }, { leaf: '6', weight: 2 }]);
  });

  it('rejects missing nodes and cycles', () => {
    expect(() => evaluate({ nodes: { '1': { operator: 'AND', children: ['9'] } } }, {})).toThrow('fehlt');
    expect(() => evaluate({ nodes: { '1': { operator: 'AND', children: ['1'] } } }, {})).toThrow('Zyklus');
  });
});
