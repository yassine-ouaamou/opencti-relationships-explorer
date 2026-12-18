import { describe, expect, it } from 'vitest';
import { createModel } from '../core/model';
import { schema } from '../data';
import { ANY_ID, buildGraph, NODE_H, NODE_W, STRIP_ID } from './graphModel';

const ids = (g: ReturnType<typeof buildGraph>) => g.nodes.filter((n) => n.kind === 'type').map((n) => n.id);
const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('buildGraph', () => {
  it('puts the selected type in the centre', () => {
    const g = buildGraph('Malware', { generic: false });
    const c = g.nodes.find((n) => n.id === 'Malware')!;
    expect(c.selected).toBe(true);
    expect(c.x + NODE_W / 2).toBeCloseTo(0);
    expect(c.y + NODE_H / 2).toBeCloseTo(0);
  });

  it('draws every neighbor of Malware, observables included', () => {
    const g = buildGraph('Malware', { generic: false });
    expect(ids(g)).toEqual(expect.arrayContaining(['Intrusion-Set', 'Domain-Name', 'Threat-Actor-Group', 'Threat-Actor-Individual', 'Country', 'City']));
  });

  it('never overlaps two nodes, for any type, with or without generic links', () => {
    for (const generic of [false, true]) {
      for (const t of ['Malware', 'Report', 'Narrative', 'IPv4-Addr', 'Language', 'Campaign', 'Case-Rfi']) {
        const nodes = buildGraph(t, { generic }).nodes.filter((n) => n.kind !== 'strip');
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) expect(overlaps(nodes[i]!, nodes[j]!), `${t} ${nodes[i]!.id}/${nodes[j]!.id}`).toBe(false);
      }
    }
  });

  it('draws a loop edge for a type linked to itself', () => {
    const g = buildGraph('Narrative', { generic: false });
    const loop = g.edges.find((e) => e.loop)!;
    expect(loop.source).toBe('Narrative');
    expect(loop.target).toBe('Narrative');
    expect(loop.label).toContain('subnarrative-of');
  });

  it('draws nested-only links dashed and labels them with the reference label', () => {
    const g = buildGraph('IPv4-Addr', { generic: false });
    const e = g.edges.find((x) => x.id === 'IPv4-Addr->Domain-Name')!;
    expect(e.label).toContain('Resolves to');
  });

  it('shows a strip of containers, hiding Note, Opinion, Observed-Data, Task and Feedback', () => {
    const g = buildGraph('Malware', { generic: false });
    expect(g.nodes.some((n) => n.id === STRIP_ID)).toBe(true);
    expect(ids(g)).toEqual(expect.arrayContaining(['Report', 'Grouping', 'Case-Incident', 'Case-Rfi', 'Case-Rft']));
    ['Note', 'Opinion', 'Observed-Data', 'Task', 'Feedback'].forEach((h) => expect(g.nodes.some((n) => n.id === h)).toBe(false));
    expect(g.hiddenContainers).toEqual(expect.arrayContaining(['Note', 'Opinion', 'Observed-Data', 'Task']));
    expect(g.edges.find((e) => e.source === STRIP_ID)!.dashed).toBe(true);
  });

  it('shows "Any type" for a container, so it never looks empty', () => {
    const g = buildGraph('Report', { generic: false });
    expect(g.nodes.some((n) => n.id === ANY_ID)).toBe(true);
    expect(g.edges.some((e) => e.target === ANY_ID && e.dashed)).toBe(true);
  });

  it('adds every other type when generic links are on, and counts what is hidden when off', () => {
    const off = buildGraph('Malware', { generic: false });
    const on = buildGraph('Malware', { generic: true });
    expect(on.nodes.filter((n) => n.kind === 'type').length).toBeGreaterThan(off.nodes.filter((n) => n.kind === 'type').length);
    expect(off.genericCount).toBeGreaterThan(0);
    expect(off.nodes.some((n) => n.id === 'Language')).toBe(false);
    expect(on.nodes.some((n) => n.id === 'Language')).toBe(true);
  });

  it('flags a type with no link at all so the UI can explain it', () => {
    const bare = createModel({ ...schema, relationships: [], refs: [] });
    expect(buildGraph('Language', { generic: false }, bare).empty).toBe(true);
    expect(buildGraph('Report', { generic: false }, bare).empty).toBe(false);
    expect(buildGraph('Malware', { generic: false }).empty).toBe(false);
  });
});
