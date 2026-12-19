import { describe, expect, it } from 'vitest';
import { buildPathGraph } from './pathGraph';

describe('buildPathGraph', () => {
  const { graph, paths, steps } = buildPathGraph('Domain-Name', 'Threat-Actor-Group');
  it('draws every type of every shortest path once, ends selected', () => {
    const ids = new Set(paths.flat());
    expect(graph.nodes.map((n) => n.id).sort()).toEqual([...ids].sort());
    expect(graph.nodes.filter((n) => n.selected).map((n) => n.id).sort()).toEqual(['Domain-Name', 'Threat-Actor-Group']);
  });
  it('puts each step in its own column, left to right', () => {
    const x = (id: string) => graph.nodes.find((n) => n.id === id)!.x;
    for (const p of paths) for (let i = 0; i < p.length - 1; i++) expect(x(p[i]!)).toBeLessThan(x(p[i + 1]!));
  });
  it('has one link per hop, and every link joins two drawn types', () => {
    const ids = new Set(graph.nodes.map((n) => n.id));
    expect(graph.edges).toHaveLength(steps.length);
    for (const e of graph.edges) { expect(ids.has(e.source)).toBe(true); expect(ids.has(e.target)).toBe(true); expect(e.label).not.toBe(''); }
  });
  it('no two nodes overlap', () => {
    for (const a of graph.nodes) for (const b of graph.nodes) if (a !== b) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
  });
  it('says empty when nothing connects them, and still draws no node', () => {
    const none = buildPathGraph('Domain-Name', 'Nope');
    expect(none.graph.empty).toBe(true);
    expect(none.graph.nodes).toEqual([]);
  });
  it('steps tell the direction of the links', () => {
    const d = buildPathGraph('Malware', 'Tool').steps[0]!;
    expect(d.from).toBe('Malware');
    expect(d.out.length + d.in.length).toBeGreaterThan(0);
  });
});
