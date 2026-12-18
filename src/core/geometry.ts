export interface Size { w: number; h: number }
export interface Point { x: number; y: number }

/** Point where the line from a rectangle's centre towards (tx, ty) leaves the rectangle. */
export function clipToRect(center: Point, size: Size, target: Point): Point {
  const dx = target.x - center.x, dy = target.y - center.y;
  if (!dx && !dy) return { ...center };
  const t = Math.min(dx ? size.w / 2 / Math.abs(dx) : Infinity, dy ? size.h / 2 / Math.abs(dy) : Infinity);
  return { x: center.x + dx * t, y: center.y + dy * t };
}
