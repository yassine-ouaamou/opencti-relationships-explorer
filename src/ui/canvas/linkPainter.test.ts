import { describe, expect, it } from 'vitest';
import type { GraphEdge, GraphNode } from '../graphModel';
import { LINK_COLOR, LINK_GAP, LINK_HOT, labelRect, layoutLink, paintLabel, paintLink } from './linkPainter';
import { NODE_RADIUS } from './painter';

function recorder() {
  const log: string[] = [];
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get: (t, key: string) => (key === 'measureText' ? (s: string) => ({ width: s.length * 6 }) : key in t ? t[key] : (...a: unknown[]) => { log.push(`${key}(${a.map((x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : typeof x === 'string' ? x : '·')).join(',')})`); }),
    set: (t, key: string, value) => { t[key] = value; log.push(`${key}=${value}`); return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}

const node = (id: string): GraphNode => ({ id, label: id, title: id, group: 'arsenal', color: '#2fd07a', x: 0, y: 0, w: 212, h: 36, selected: false, kind: 'type' });
const edge = (over: Partial<GraphEdge> = {}): GraphEdge => ({ id: 'e', source: 'A', target: 'B', label: 'uses', title: 'A uses B', arrowEnd: true, arrowStart: false, dashed: false, ...over } as GraphEdge);
const A = { x: 0, y: 0, node: node('A') }, B = { x: 200, y: 0, node: node('B') };

describe('paintLink', () => {
  it('goes from ring to ring (with the small gap)', () => {
    const { ctx, log } = recorder();
    paintLink(ctx, layoutLink(edge(), A, B, 0), false, 1);
    const r = NODE_RADIUS + LINK_GAP;
    expect(log).toContain(`moveTo(${r},0)`);
    expect(log).toContain(`lineTo(${200 - r},0)`);
  });
  it('puts the arrowhead tip on the target ring', () => {
    const { ctx, log } = recorder();
    paintLink(ctx, layoutLink(edge(), A, B, 0), false, 1);
    expect(log).toContain(`translate(${200 - NODE_RADIUS - LINK_GAP},0)`);
  });
  it('draws an arrow at the source too when asked', () => {
    const { ctx, log } = recorder();
    paintLink(ctx, layoutLink(edge({ arrowStart: true }), A, B, 0), false, 1);
    expect(log.filter((l) => l.startsWith('closePath'))).toHaveLength(2);
  });
  it('draws no arrow when none is asked', () => {
    const { ctx, log } = recorder();
    paintLink(ctx, layoutLink(edge({ arrowEnd: false }), A, B, 0), false, 1);
    expect(log.filter((l) => l.startsWith('closePath'))).toHaveLength(0);
  });
  it('is straight by default and curved when fanned', () => {
    const s = recorder(); paintLink(s.ctx, layoutLink(edge(), A, B, 0), false, 1);
    const c = recorder(); paintLink(c.ctx, layoutLink(edge(), A, B, 16), false, 1);
    expect(s.log.some((l) => l.startsWith('quadraticCurveTo'))).toBe(false);
    expect(c.log.some((l) => l.startsWith('quadraticCurveTo'))).toBe(true);
  });
  it('draws a loop for a self link', () => {
    const { ctx, log } = recorder();
    paintLink(ctx, layoutLink(edge({ target: 'A' }), A, A, 0), false, 1);
    expect(log.some((l) => l.startsWith('bezierCurveTo'))).toBe(true);
  });
  it('dashes nested references only', () => {
    const d = recorder(); paintLink(d.ctx, layoutLink(edge({ dashed: true }), A, B, 0), false, 1);
    const n = recorder(); paintLink(n.ctx, layoutLink(edge(), A, B, 0), false, 1);
    expect(d.log).toContain('setLineDash(·)');
    expect(n.log.filter((l) => l === 'setLineDash(·)')).toHaveLength(1); // only the reset
  });
  it('uses the highlight colour when hot', () => {
    const h = recorder(); paintLink(h.ctx, layoutLink(edge(), A, B, 0), true, 1);
    const c = recorder(); paintLink(c.ctx, layoutLink(edge(), A, B, 0), false, 1);
    expect(h.log).toContain(`strokeStyle=${LINK_HOT}`);
    expect(c.log).toContain(`strokeStyle=${LINK_COLOR}`);
  });
});

describe('link ends follow a bigger node', () => {
  it('start and end on the bigger ring', () => {
    const { ctx, log } = recorder();
    paintLink(ctx, layoutLink(edge(), A, B, 0, 30), false, 1);
    expect(log).toContain(`moveTo(${30 + LINK_GAP},0)`);
    expect(log).toContain(`lineTo(${200 - 30 - LINK_GAP},0)`);
  });
});

describe('labels', () => {
  it('draws the halo before the text', () => {
    const { ctx, log } = recorder();
    paintLabel(ctx, 'uses', { x: 10, y: 20 }, 1, false);
    expect(log.indexOf('strokeText(uses,10,20)')).toBeGreaterThan(-1);
    expect(log.indexOf('strokeText(uses,10,20)')).toBeLessThan(log.indexOf('fillText(uses,10,20)'));
  });
  it('box is centred on the anchor and grows with the text', () => {
    const { ctx } = recorder();
    const a = labelRect(ctx, 'uses', { x: 100, y: 50 }, 1), b = labelRect(ctx, 'attributed to', { x: 100, y: 50 }, 1);
    expect(a.x + a.w / 2).toBeCloseTo(100);
    expect(a.y + a.h / 2).toBeCloseTo(50);
    expect(b.w).toBeGreaterThan(a.w);
  });
});
