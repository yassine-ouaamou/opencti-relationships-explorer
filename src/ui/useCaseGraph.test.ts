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
});
