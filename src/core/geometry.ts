export interface Size { w: number; h: number }
export interface Point { x: number; y: number }

/** Point where the line from a rectangle's centre towards (tx, ty) leaves the rectangle. */
export function clipToRect(center: Point, size: Size, target: Point): Point {
  const dx = target.x - center.x, dy = target.y - center.y;
  if (!dx && !dy) return { ...center };
  const t = Math.min(dx ? size.w / 2 / Math.abs(dx) : Infinity, dy ? size.h / 2 / Math.abs(dy) : Infinity);
  return { x: center.x + dx * t, y: center.y + dy * t };
}

export interface Rect { x: number; y: number; w: number; h: number }
export type Shape = { kind: 'circle'; r: number } | { kind: 'rect'; w: number; h: number };

const angleOf = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);

/** Point where the line from a circle's centre towards `target` leaves the circle. */
export function clipToCircle(center: Point, r: number, target: Point): Point {
  const dx = target.x - center.x, dy = target.y - center.y, d = Math.hypot(dx, dy);
  if (!d) return { ...center };
  return { x: center.x + (dx / d) * r, y: center.y + (dy / d) * r };
}

/** Where a line from the centre of a node towards `target` leaves the node's shape, plus a small gap outside it. */
export function clipToShape(center: Point, shape: Shape, target: Point, gap = 0): Point {
  if (shape.kind === 'circle') return clipToCircle(center, shape.r + gap, target);
  return clipToRect(center, { w: shape.w + 2 * gap, h: shape.h + 2 * gap }, target);
}

/** A drawn link: where it starts and ends (outside the nodes), its control point if curved, a middle point for the label, and the direction of travel at each end (for arrowheads). */
export interface LinkPath {
  start: Point;
  end: Point;
  /** Quadratic control point. Absent for a straight link. */
  control?: Point;
  mid: Point;
  /** Direction (radians) an arrowhead at `end` points to. */
  endAngle: number;
  /** Direction (radians) an arrowhead at `start` points to (away from the link). */
  startAngle: number;
}

/**
 * The path between two nodes. `curve` is how far, in pixels, the middle of the link is pushed to the side of
 * the direction of travel; 0 gives a straight line. The line stops `gap` outside each node's shape, so an arrowhead
 * at the end touches the ring, not the centre.
 */
export function linkPath(from: Point, fromShape: Shape, to: Point, toShape: Shape, curve = 0, gap = 0): LinkPath {
  if (!curve) {
    const start = clipToShape(from, fromShape, to, gap), end = clipToShape(to, toShape, from, gap);
    return { start, end, mid: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }, endAngle: angleOf(start, end), startAngle: angleOf(end, start) };
  }
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
  // A quadratic curve's middle sits halfway between its chord and its control point, hence 2 * curve.
  const control = { x: (from.x + to.x) / 2 + (dy / d) * 2 * curve, y: (from.y + to.y) / 2 - (dx / d) * 2 * curve };
  const start = clipToShape(from, fromShape, control, gap), end = clipToShape(to, toShape, control, gap);
  return {
    start, end, control,
    mid: { x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x, y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y },
    endAngle: angleOf(control, end), startAngle: angleOf(control, start),
  };
}

/** Curve offsets that keep several links between the same two nodes apart. A single link stays straight. */
export function fanCurves(edges: { id: string; from: string; to: string }[], step: number): Map<string, number> {
  const groups = new Map<string, { id: string; from: string; to: string }[]>();
  for (const e of edges) {
    if (e.from === e.to) continue;
    const key = e.from < e.to ? `${e.from}\u0000${e.to}` : `${e.to}\u0000${e.from}`;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const out = new Map<string, number>();
  for (const list of groups.values()) {
    if (list.length === 1) { out.set(list[0]!.id, 0); continue; }
    list.sort((a, b) => a.id.localeCompare(b.id)).forEach((e, i) => {
      // The side of a curve depends on the direction of travel, so reverse the sign for links that go the other way.
      out.set(e.id, (i - (list.length - 1) / 2) * step * (e.from < e.to ? 1 : -1));
    });
  }
  return out;
}

/** A link from a node to itself: a loop above the node, with the arrowhead coming back to the ring. */
export interface LoopPath { start: Point; end: Point; c1: Point; c2: Point; mid: Point; endAngle: number }

export function loopPath(center: Point, r: number, gap = 0): LoopPath {
  const rr = r + gap, a1 = -Math.PI / 2 + 0.6, a2 = -Math.PI / 2 - 0.6;
  const on = (a: number, k: number): Point => ({ x: center.x + Math.cos(a) * rr * k, y: center.y + Math.sin(a) * rr * k });
  const start = on(a1, 1), end = on(a2, 1), c1 = on(-Math.PI / 2 + 1.0, 3.6), c2 = on(-Math.PI / 2 - 1.0, 3.6);
  return { start, end, c1, c2, mid: { x: center.x, y: center.y - rr * 2.7 }, endAngle: angleOf(c2, end) };
}

export const rectsOverlap = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Keeps the labels that can be drawn without covering each other or an obstacle (such as a node's own label).
 * Higher priority first; equal priority keeps the input order, so the result is the same every time.
 */
export function declutter<T extends { rect: Rect; priority: number }>(candidates: T[], obstacles: Rect[] = []): T[] {
  const placed: T[] = [];
  const order = candidates.map((c, i) => ({ c, i })).sort((a, b) => b.c.priority - a.c.priority || a.i - b.i);
  for (const { c } of order) {
    if (obstacles.some((o) => rectsOverlap(c.rect, o))) continue;
    if (placed.some((p) => rectsOverlap(c.rect, p.rect))) continue;
    placed.push(c);
  }
  return candidates.filter((c) => placed.includes(c));
}
