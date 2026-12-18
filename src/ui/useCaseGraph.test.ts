import { describe, expect, it } from 'vitest';
import { FIMI } from '../data/usecases';
import { buildUseCaseGraph } from './useCaseGraph';

describe('buildUseCaseGraph', () => {
  const { graph, resolved } = buildUseCaseGraph(FIMI);
  it('has one node per type and one box per group, no mistakes', () => {
    expect(resolved.errors).toEqual([]);
    expect(graph.nodes.filter((n) => n.kind === 'type')).toHaveLength(FIMI.nodes.length);
    expect(graph.nodes.filter((n) => n.kind === 'strip').length).toBeGreaterThanOrEqual(5);
  });
  it('every edge joins two drawn nodes', () => {
    const ids = new Set(graph.nodes.map((n) => n.id));
    graph.edges.forEach((e) => { expect(ids.has(e.source), e.source).toBe(true); expect(ids.has(e.target), e.target).toBe(true); });
  });
  it('type nodes sit inside their box and nothing overlaps', () => {
    const t = graph.nodes.filter((n) => n.kind === 'type');
    t.forEach((a, i) => t.slice(i + 1).forEach((b) => expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.id}/${b.id}`).toBe(true)));
    t.forEach((n) => {
      const box = graph.nodes.find((x) => x.kind === 'strip' && x.group === n.group)!;
      expect(n.x >= box.x && n.x + n.w <= box.x + box.w && n.y >= box.y && n.y + n.h <= box.y + box.h, n.id).toBe(true);
    });
  });
  it('keeps room between types of one box: a gap wide enough for a label', () => {
    const t = graph.nodes.filter((n) => n.kind === 'type');
    t.forEach((a, i) => t.slice(i + 1).filter((b) => b.group === a.group).forEach((b) => {
      const dx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w)), dy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h));
      expect(Math.max(dx, dy), `${a.id}/${b.id}`).toBeGreaterThanOrEqual(40);
    }));
  });

  it('draws no link between two types of one box through a third type', () => {
    const t = graph.nodes.filter((n) => n.kind === 'type');
    const byId = new Map(t.map((n) => [n.id, n]));
    const hits = (p: { x: number; y: number }, q: { x: number; y: number }, n: (typeof t)[number]) => {
      // segment against rectangle, sampled: a node is crossed if a point strictly inside its rectangle lies on the segment
      for (let k = 1; k < 100; k++) {
        const x = p.x + ((q.x - p.x) * k) / 100, y = p.y + ((q.y - p.y) * k) / 100;
        if (x > n.x && x < n.x + n.w && y > n.y && y < n.y + n.h) return true;
      }
      return false;
    };
    const crossed: string[] = [];
    for (const e of graph.edges) {
      const a = byId.get(e.source), b = byId.get(e.target);
      if (!a || !b || a === b || a.group !== b.group) continue;
      const p = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, q = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      t.filter((n) => n !== a && n !== b).forEach((n) => { if (hits(p, q, n)) crossed.push(`${a.id}->${b.id} crosses ${n.id}`); });
    }
    expect(crossed).toEqual([]);
  });

  it('shows every link label in a use case', () => {
    expect(graph.labelsAlways).toBe(true);
  });
});
