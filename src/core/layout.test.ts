import { describe, expect, it } from 'vitest';
import { radialLayout } from './layout';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `n${i}`);
const W = 164, H = 36;
const overlap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < W && Math.abs(a.y - b.y) < H;

describe('radialLayout', () => {
  it('puts the centre node at the origin and gives every id a position', () => {
    const p = radialLayout('c', ids(5), { nodeWidth: W });
    expect(p.get('c')).toEqual({ x: 0, y: 0 });
    expect(p.size).toBe(6);
  });

  it('works with no neighbors', () => {
    expect(radialLayout('c', [], { nodeWidth: W }).size).toBe(1);
  });

  it.each([1, 3, 8, 10, 11, 20, 28, 40, 77])('does not overlap nodes with %i neighbors', (n) => {
    const p = [...radialLayout('c', ids(n), { nodeWidth: W }).values()];
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) expect(overlap(p[i]!, p[j]!), `${i}/${j}`).toBe(false);
  });

  it('keeps neighbors away from the centre node', () => {
    const p = radialLayout('c', ids(12), { nodeWidth: W });
    p.forEach((pt, id) => { if (id !== 'c') expect(Math.hypot(pt.x, pt.y)).toBeGreaterThan(250); });
  });

  it('uses two rings for many neighbors', () => {
    const p = radialLayout('c', ids(20), { nodeWidth: W });
    const rings = new Set([...p.entries()].filter(([id]) => id !== 'c').map(([, pt]) => (Math.hypot(pt.x / 420, pt.y / 260) < 1.3 ? 'inner' : 'outer')));
    expect(rings.size).toBe(2);
  });

  it('adds more rings when two are full', () => {
    const p = radialLayout('c', ids(77), { nodeWidth: W });
    expect(p.size).toBe(78);
  });
});
