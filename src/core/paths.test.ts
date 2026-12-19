import { describe, expect, it } from 'vitest';
import { createModel } from './model';
import { shortestPaths } from './paths';
import type { Schema, TypeInfo } from './schema';
import { schema as real } from '../data';

const t = (name: string): TypeInfo => ({ name, kind: 'entity', parents: [], container: false });
const rel = (from: string, to: string) => ({ from, rel: 'uses', to, origin: 'built-in' as const });
const mk = (names: string[], links: [string, string][]): Schema => ({ source: { repo: 'x', commit: 'abc' }, types: names.map(t), relationships: links.map(([a, b]) => rel(a, b)), refs: [], containerRef: { ref: 'object', label: 'Contains', stixName: 'object_refs', containers: [] } });

// A - B - D, A - C - D (two shortest paths of two hops), D - E, F alone, G - G (self link).
const m = createModel(mk(['A', 'B', 'C', 'D', 'E', 'F', 'G'], [['A', 'B'], ['C', 'A'], ['B', 'D'], ['D', 'C'], ['D', 'E'], ['G', 'G']]));

describe('shortestPaths', () => {
  it('direct neighbours: one path of two types', () => expect(shortestPaths(m, 'A', 'B')).toEqual([['A', 'B']]));
  it('ignores the direction of links', () => expect(shortestPaths(m, 'B', 'A')).toEqual([['B', 'A']]));
  it('returns all shortest paths, in a fixed order', () => expect(shortestPaths(m, 'A', 'D')).toEqual([['A', 'B', 'D'], ['A', 'C', 'D']]));
  it('three hops', () => expect(shortestPaths(m, 'A', 'E')).toEqual([['A', 'B', 'D', 'E'], ['A', 'C', 'D', 'E']]));
  it('no path gives an empty list', () => expect(shortestPaths(m, 'A', 'F')).toEqual([]));
  it('unknown types give nothing', () => {
    expect(shortestPaths(m, 'A', 'Nope')).toEqual([]);
    expect(shortestPaths(m, 'Nope', 'A')).toEqual([]);
  });
  it('the same type is a path of one', () => expect(shortestPaths(m, 'A', 'A')).toEqual([['A']]));
  it('is not fooled by cycles or self links', () => {
    expect(shortestPaths(m, 'G', 'A')).toEqual([]);
    expect(shortestPaths(m, 'C', 'B')).toEqual([['C', 'A', 'B'], ['C', 'D', 'B']]);
  });
  it('cuts the list at max', () => expect(shortestPaths(m, 'A', 'D', { max: 1 })).toEqual([['A', 'B', 'D']]));
  it('is the same every time', () => expect(shortestPaths(m, 'A', 'E')).toEqual(shortestPaths(m, 'A', 'E')));
});

describe('shortestPaths on the real schema', () => {
  const model = createModel(real);
  it('Domain Name to Threat Actor Group is found, with every step a real link', () => {
    const paths = shortestPaths(model, 'Domain-Name', 'Threat-Actor-Group');
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) {
      expect(p[0]).toBe('Domain-Name');
      expect(p.at(-1)).toBe('Threat-Actor-Group');
      for (let i = 0; i < p.length - 1; i++) expect(model.neighbors(p[i]!).some((n) => n.type === p[i + 1])).toBe(true);
      expect(new Set(p).size).toBe(p.length);
    }
    expect(new Set(paths.map((p) => p.length)).size).toBe(1);
  });
  it('every path is as short as the others and none is shorter than a direct link when one exists', () => {
    expect(shortestPaths(model, 'Malware', 'Tool')).toEqual([['Malware', 'Tool']]);
  });
  it('never takes longer than a second for a far pair', () => {
    const t0 = performance.now();
    shortestPaths(model, 'Cryptocurrency-Wallet', 'Course-Of-Action');
    expect(performance.now() - t0).toBeLessThan(1000);
  });
});
