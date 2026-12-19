import { describe, expect, it } from 'vitest';
import type { GraphNode } from '../graphModel';
import { ICON_BOX, MIN_SCREEN_RADIUS, NODE_RADIUS, nodeRadius, paintHitArea, paintNode } from './painter';

/** A context that records every call and property set, in order. */
function recorder() {
  const log: string[] = [];
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get: (t, key: string) => (key === 'measureText' ? (s: string) => ({ width: s.length * 6 }) : key in t ? t[key] : (...a: unknown[]) => { log.push(`${key}(${a.map((x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : typeof x === 'string' ? x : '·')).join(',')})`); }),
    set: (t, key: string, value) => { t[key] = value; log.push(`${key}=${value}`); return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}

const base: GraphNode = { id: 'Malware', label: 'Malware', title: 'Malware', group: 'arsenal', color: '#2fd07a', x: 0, y: 0, w: 212, h: 36, selected: false, kind: 'type' };
const glyph = [{} as Path2D];

describe('paintNode', () => {
  it('draws a disc of the node radius at the node centre', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 100, y: 50, node: base }, 1, glyph);
    expect(log).toContain(`arc(100,50,${NODE_RADIUS},0,${Math.round(Math.PI * 2 * 100) / 100})`);
  });
  it('tints the disc with the group colour, then rings it in that colour', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 0, y: 0, node: base }, 1, glyph);
    expect(log).toContain('globalAlpha=0.2');
    expect(log).toContain(`fillStyle=${base.color}`);
    expect(log).toContain(`strokeStyle=${base.color}`);
  });
  it('fills each icon path once, inside the icon box', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 10, y: 10, node: base }, 1, [{} as Path2D, {} as Path2D]);
    expect(log.filter((l) => l.startsWith('fill(·)'))).toHaveLength(2);
    expect(log).toContain(`translate(${Math.round((10 - ICON_BOX / 2) * 100) / 100},${Math.round((10 - ICON_BOX / 2) * 100) / 100})`);
  });
  it('writes the label under the node, centred', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 40, y: 20, node: base }, 1, glyph);
    expect(log).toContain(`fillText(Malware,40,${20 + NODE_RADIUS + 5})`);
    expect(log).toContain('textAlign=center');
  });
  it('keeps the label readable when zoomed out', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 0, y: 0, node: base }, 0.2, glyph);
    expect(log.find((l) => l.startsWith('font='))).toContain('69px');
  });
  it('adds a white halo for the selected node, and only for it', () => {
    const plain = recorder(), sel = recorder();
    paintNode(plain.ctx, { x: 0, y: 0, node: base }, 1, glyph);
    paintNode(sel.ctx, { x: 0, y: 0, node: { ...base, selected: true } }, 1, glyph);
    expect(plain.log.some((l) => l === 'strokeStyle=#ffffff')).toBe(false);
    expect(sel.log.some((l) => l === 'strokeStyle=#ffffff')).toBe(true);
    expect(sel.log.filter((l) => l.startsWith('arc(')).length).toBe(plain.log.filter((l) => l.startsWith('arc(')).length + 1);
  });
  it('draws the "any type" node with a dashed ring and no icon', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 0, y: 0, node: { ...base, kind: 'any', label: 'Any type' } }, 1, []);
    expect(log).toContain('setLineDash(·)');
    expect(log.some((l) => l.startsWith('translate('))).toBe(false);
  });
  it('draws a strip as a rounded box with its label tab', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 200, y: 300, node: { ...base, kind: 'strip', label: 'Containers', w: 400, h: 70 } }, 1, []);
    expect(log.some((l) => l.startsWith('roundRect(0,265,400,70'))).toBe(true);
    expect(log).toContain('fillText(Containers,22,265)');
  });
});

describe('paintHitArea', () => {
  it('covers the disc and the label with the given colour', () => {
    const { ctx, log } = recorder();
    paintHitArea(ctx, { x: 0, y: 0, node: base }, '#123456');
    expect(log).toContain('fillStyle=#123456');
    expect(log.some((l) => l.startsWith('arc(0,0,'))).toBe(true);
    expect(log.some((l) => l.startsWith('fillRect('))).toBe(true);
  });
  it('makes the strip unclickable', () => {
    const { ctx, log } = recorder();
    paintHitArea(ctx, { x: 0, y: 0, node: { ...base, kind: 'strip' } }, '#123456');
    expect(log).toEqual([]);
  });
});

describe('paintNode fade', () => {
  it('draws a faded node at a fifth of the strength', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 0, y: 0, node: base }, 1, glyph, 0.2);
    expect(log.some((l) => /^globalAlpha=0\.04/.test(l))).toBe(true);
    expect(log).toContain('globalAlpha=0.2');
    expect(log).not.toContain('globalAlpha=1');
  });
});

describe('nodeRadius', () => {
  it('is the normal radius at full size and when zoomed in', () => {
    expect(nodeRadius(1)).toBe(NODE_RADIUS);
    expect(nodeRadius(2.5)).toBe(NODE_RADIUS);
  });
  it('grows when zoomed out so the node keeps its size on screen', () => {
    expect(nodeRadius(0.4) * 0.4).toBeCloseTo(MIN_SCREEN_RADIUS);
    expect(nodeRadius(0.2) * 0.2).toBeCloseTo(MIN_SCREEN_RADIUS);
  });
  it('draws the ring and the icon bigger together', () => {
    const { ctx, log } = recorder();
    paintNode(ctx, { x: 0, y: 0, node: base }, 0.4, glyph);
    const r = nodeRadius(0.4), icon = ICON_BOX * (r / NODE_RADIUS);
    expect(log.some((l) => l.startsWith(`arc(0,0,${Math.round(r * 100) / 100},`))).toBe(true);
    expect(log).toContain(`translate(${Math.round((-icon / 2) * 100) / 100},${Math.round((-icon / 2) * 100) / 100})`);
  });
  it('the hit area follows the bigger node', () => {
    const { ctx, log } = recorder();
    paintHitArea(ctx, { x: 0, y: 0, node: base }, '#123456', 0.4);
    expect(log.some((l) => l.startsWith(`arc(0,0,${Math.round((nodeRadius(0.4) + 6) * 100) / 100},`))).toBe(true);
  });
});
