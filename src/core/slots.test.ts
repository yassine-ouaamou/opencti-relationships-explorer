import { describe, expect, it } from 'vitest';
import { slotLayout, type SlotGroup } from './slots';

const o = { nodeW: 100, nodeH: 30, hGap: 10, vGap: 10, pad: 10, colGap: 40, rowGap: 40, margin: 20 };
const groups: SlotGroup[] = [
  { id: 'left', col: 0, row: 1, items: [{ id: 'a', c: 0, r: 0 }, { id: 'b', c: 0, r: 1 }] },
  { id: 'top', col: 1, row: 0, items: [{ id: 'c', c: 0, r: 0 }, { id: 'd', c: 1, r: 0 }] },
  { id: 'mid', col: 1, row: 1, items: [{ id: 'e', c: 0, r: 0 }] },
];
const lay = slotLayout(groups, o);
const box = (id: string) => lay.boxes.find((b) => b.id === id)!;

describe('slotLayout', () => {
  it('sizes a box from its items', () => {
    expect(box('left')).toMatchObject({ w: 120, h: 30 * 2 + 10 + 20 });
    expect(box('top').w).toBe(2 * 100 + 10 + 20);
  });

  it('places groups on their fixed columns and rows', () => {
    expect(box('left').x).toBeLessThan(box('mid').x);
    expect(box('top').y).toBeLessThan(box('mid').y);
  });

  it('never overlaps two boxes', () => {
    for (let i = 0; i < lay.boxes.length; i++) for (let j = i + 1; j < lay.boxes.length; j++) {
      const a = lay.boxes[i]!, b = lay.boxes[j]!;
      expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${a.id}/${b.id}`).toBe(false);
    }
  });

  it('keeps every item inside its box and inside the canvas', () => {
    for (const g of groups) for (const it of g.items) {
      const p = lay.items.get(it.id)!, b = box(g.id);
      expect(p.x).toBeGreaterThanOrEqual(b.x);
      expect(p.x + o.nodeW).toBeLessThanOrEqual(b.x + b.w);
      expect(p.y + o.nodeH).toBeLessThanOrEqual(lay.height);
    }
    expect(lay.width).toBeGreaterThan(box('top').x + box('top').w);
  });

  it('allows half positions to centre an item', () => {
    const l = slotLayout([{ id: 'g', col: 0, row: 0, items: [{ id: 'x', c: 0, r: 0 }, { id: 'y', c: 1, r: 0 }, { id: 'z', c: 0.5, r: 1 }] }], o);
    const x = l.items.get('x')!, y = l.items.get('y')!, z = l.items.get('z')!;
    expect(z.x).toBeCloseTo((x.x + y.x) / 2);
  });
});
