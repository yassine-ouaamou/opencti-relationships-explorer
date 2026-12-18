import { describe, expect, it } from 'vitest';
import { clipToCircle, clipToRect, clipToShape, declutter, fanCurves, linkPath, loopPath, rectsOverlap } from './geometry';

describe('clipToRect', () => {
  const c = { x: 0, y: 0 }, s = { w: 100, h: 40 };
  it('leaves through the right side', () => expect(clipToRect(c, s, { x: 200, y: 0 })).toEqual({ x: 50, y: 0 }));
  it('leaves through the top', () => expect(clipToRect(c, s, { x: 0, y: -300 })).toEqual({ x: 0, y: -20 }));
  it('leaves through a corner side on a diagonal', () => expect(clipToRect(c, s, { x: 100, y: 100 })).toEqual({ x: 20, y: 20 }));
  it('returns the centre when target is the centre', () => expect(clipToRect(c, s, c)).toEqual(c));
});

describe('clipToCircle', () => {
  it('stops on the ring', () => expect(clipToCircle({ x: 0, y: 0 }, 17, { x: 100, y: 0 })).toEqual({ x: 17, y: 0 }));
  it('handles a target on the centre', () => expect(clipToCircle({ x: 5, y: 5 }, 17, { x: 5, y: 5 })).toEqual({ x: 5, y: 5 }));
});

describe('clipToShape', () => {
  it('adds the gap to a circle', () => expect(clipToShape({ x: 0, y: 0 }, { kind: 'circle', r: 17 }, { x: 0, y: 90 }, 3)).toEqual({ x: 0, y: 20 }));
  it('adds the gap to a rectangle', () => expect(clipToShape({ x: 0, y: 0 }, { kind: 'rect', w: 100, h: 40 }, { x: 200, y: 0 }, 2)).toEqual({ x: 52, y: 0 }));
});

describe('linkPath', () => {
  const c = { kind: 'circle', r: 17 } as const;
  it('straight link starts and ends on the rings, arrow points along the line', () => {
    const p = linkPath({ x: 0, y: 0 }, c, { x: 100, y: 0 }, c);
    expect(p.start).toEqual({ x: 17, y: 0 });
    expect(p.end).toEqual({ x: 83, y: 0 });
    expect(p.control).toBeUndefined();
    expect(p.endAngle).toBeCloseTo(0);
    expect(Math.abs(p.startAngle)).toBeCloseTo(Math.PI);
    expect(p.mid).toEqual({ x: 50, y: 0 });
  });
  it('curved link bows to one side and still ends on the rings', () => {
    const p = linkPath({ x: 0, y: 0 }, c, { x: 100, y: 0 }, c, 10);
    expect(p.control).toBeDefined();
    expect(p.mid.y).toBeLessThan(-5);
    expect(Math.hypot(p.start.x, p.start.y)).toBeCloseTo(17);
    expect(Math.hypot(p.end.x - 100, p.end.y)).toBeCloseTo(17);
  });
  it('opposite curves go to opposite sides', () => {
    const a = linkPath({ x: 0, y: 0 }, c, { x: 100, y: 0 }, c, 10);
    const b = linkPath({ x: 0, y: 0 }, c, { x: 100, y: 0 }, c, -10);
    expect(a.mid.y).toBeCloseTo(-b.mid.y);
  });
});

describe('fanCurves', () => {
  it('keeps a single link straight', () => expect(fanCurves([{ id: 'a', from: 'x', to: 'y' }], 14).get('a')).toBe(0));
  it('spreads parallel links symmetrically', () => {
    const m = fanCurves([{ id: 'a', from: 'x', to: 'y' }, { id: 'b', from: 'x', to: 'y' }, { id: 'c', from: 'x', to: 'y' }], 14);
    expect([m.get('a'), m.get('b'), m.get('c')]).toEqual([-14, 0, 14]);
  });
  it('puts links that go opposite ways on different sides in the plane', () => {
    const m = fanCurves([{ id: 'a', from: 'x', to: 'y' }, { id: 'b', from: 'y', to: 'x' }], 14);
    const c = { kind: 'circle', r: 17 } as const;
    const pa = linkPath({ x: 0, y: 0 }, c, { x: 100, y: 0 }, c, m.get('a')!);
    const pb = linkPath({ x: 100, y: 0 }, c, { x: 0, y: 0 }, c, m.get('b')!);
    expect(Math.sign(pa.mid.y)).toBe(-Math.sign(pb.mid.y));
  });
  it('ignores self-loops', () => expect(fanCurves([{ id: 'a', from: 'x', to: 'x' }], 14).has('a')).toBe(false));
});

describe('loopPath', () => {
  it('starts and ends on the ring and sits above the node', () => {
    const l = loopPath({ x: 0, y: 0 }, 17);
    expect(Math.hypot(l.start.x, l.start.y)).toBeCloseTo(17);
    expect(Math.hypot(l.end.x, l.end.y)).toBeCloseTo(17);
    expect(l.mid.y).toBeLessThan(-17);
  });
});

describe('declutter', () => {
  const r = (x: number, y = 0) => ({ x, y, w: 10, h: 10 });
  it('detects overlap, not touching', () => {
    expect(rectsOverlap(r(0), r(5))).toBe(true);
    expect(rectsOverlap(r(0), r(10))).toBe(false);
  });
  it('drops the lower priority label of an overlapping pair', () => {
    const out = declutter([{ rect: r(0), priority: 1 }, { rect: r(5), priority: 2 }, { rect: r(40), priority: 0 }]);
    expect(out.map((o) => o.rect.x)).toEqual([5, 40]);
  });
  it('never returns two overlapping labels', () => {
    const items = Array.from({ length: 60 }, (_, i) => ({ rect: r((i * 7) % 50, (i * 13) % 40), priority: i % 3 }));
    const out = declutter(items);
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) expect(rectsOverlap(out[i]!.rect, out[j]!.rect)).toBe(false);
  });
  it('avoids obstacles', () => expect(declutter([{ rect: r(0), priority: 1 }], [r(3)])).toEqual([]));
  it('is stable on equal priority', () => {
    const out = declutter([{ rect: r(0), priority: 1 }, { rect: r(5), priority: 1 }]);
    expect(out.map((o) => o.rect.x)).toEqual([0]);
  });
});
