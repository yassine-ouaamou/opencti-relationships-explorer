import { describe, expect, it } from 'vitest';
import { clipToRect } from './geometry';

describe('clipToRect', () => {
  const c = { x: 0, y: 0 }, s = { w: 100, h: 40 };
  it('leaves through the right side', () => expect(clipToRect(c, s, { x: 200, y: 0 })).toEqual({ x: 50, y: 0 }));
  it('leaves through the top', () => expect(clipToRect(c, s, { x: 0, y: -300 })).toEqual({ x: 0, y: -20 }));
  it('leaves through a corner side on a diagonal', () => expect(clipToRect(c, s, { x: 100, y: 100 })).toEqual({ x: 20, y: 20 }));
  it('returns the centre when target is the centre', () => expect(clipToRect(c, s, c)).toEqual(c));
});
