import { describe, expect, it } from 'vitest';
import { schema } from '../data';
import { distToSegment } from '../core/layout';
import { buildGraph, STRIP_ID } from './graphModel';

/** A node must stay at least this far (centre to line) from a link it is not an end of: node radius 19.55 plus a small gap. */
const MARGIN = 24;

describe('star layout keeps links clear of other nodes', () => {
  it.each(schema.types.map((t) => t.name))('%s', (name) => {
    const g = buildGraph(name);
    const c = new Map(g.nodes.map((n) => [n.id, { x: n.x + n.w / 2, y: n.y + n.h / 2, kind: n.kind }]));
    const strip = c.get(STRIP_ID);
    const bad: string[] = [];
    for (const e of g.edges) {
      const a = c.get(e.source), b = c.get(e.target);
      if (!a || !b || e.source === e.target) continue;
      for (const [id, p] of c) {
        if (id === e.source || id === e.target || p.kind === 'strip') continue;
        // The Containers strip is drawn at its end of the link: whatever sits inside its box belongs to it.
        if (strip && (e.source === STRIP_ID || e.target === STRIP_ID) && Math.hypot(p.x - strip.x, p.y - strip.y) < 60) continue;
        const d = distToSegment(p, a, b);
        if (d < MARGIN) bad.push(`${id} is ${Math.round(d)} from ${e.source} -> ${e.target}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
