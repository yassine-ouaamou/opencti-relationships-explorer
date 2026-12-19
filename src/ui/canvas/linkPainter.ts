// Pure painting for links: lines that stop at the node ring, arrowheads, loops, labels with a halo.
// Geometry comes from `core/geometry`; here we only talk to a 2D context.
import { linkPath, loopPath, type LinkPath, type Point, type Rect, type Shape } from '../../core/geometry';
import type { GraphEdge, GraphNode } from '../graphModel';
import { NODE_RADIUS } from './painter';

export const LINK_COLOR = '#8aa4d6';
export const LINK_HOT = '#0fbcff';
export const LINK_GAP = 3;
export const FAN_STEP = 16;
const ARROW = 8;
const HALO = '#070d18';

export const shapeOf = (n: GraphNode, radius = NODE_RADIUS): Shape => (n.kind === 'strip' ? { kind: 'rect', w: n.w, h: n.h } : { kind: 'circle', r: radius });

/** Everything needed to draw one link: its path (or loop) and the label's anchor. */
export interface DrawnLink { edge: GraphEdge; path: LinkPath | null; loop: ReturnType<typeof loopPath> | null; mid: Point }

export function layoutLink(edge: GraphEdge, from: { x: number; y: number; node: GraphNode }, to: { x: number; y: number; node: GraphNode }, curve: number, radius = NODE_RADIUS): DrawnLink {
  if (edge.source === edge.target) {
    const loop = loopPath(from, radius, LINK_GAP);
    return { edge, path: null, loop, mid: loop.mid };
  }
  const path = linkPath(from, shapeOf(from.node, radius), to, shapeOf(to.node, radius), curve, LINK_GAP);
  return { edge, path, loop: null, mid: path.mid };
}

export function paintArrowhead(ctx: CanvasRenderingContext2D, tip: Point, angle: number, color: string, size = ARROW): void {
  ctx.save();
  ctx.translate(tip.x, tip.y); ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size, -size * 0.45); ctx.lineTo(-size, size * 0.45); ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}

/** Line (dashed for nested references) and arrowheads. The line stops short of the arrowhead so the tip sits on the ring. */
export function paintLink(ctx: CanvasRenderingContext2D, link: DrawnLink, hot: boolean, scale: number, fade = 1): void {
  const { edge, path, loop } = link;
  const color = hot ? LINK_HOT : LINK_COLOR;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.strokeStyle = color; ctx.lineWidth = (hot ? 2.2 : 1.4) / Math.max(1, Math.min(scale, 1.5));
  if (edge.dashed) ctx.setLineDash([6, 4]);
  ctx.beginPath();
  if (loop) {
    ctx.moveTo(loop.start.x, loop.start.y);
    ctx.bezierCurveTo(loop.c1.x, loop.c1.y, loop.c2.x, loop.c2.y, loop.end.x, loop.end.y);
  } else if (path) {
    ctx.moveTo(path.start.x, path.start.y);
    if (path.control) ctx.quadraticCurveTo(path.control.x, path.control.y, path.end.x, path.end.y);
    else ctx.lineTo(path.end.x, path.end.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const size = Math.min(14, Math.max(ARROW, 9 / scale)); // stays visible when zoomed out
  ctx.save(); ctx.globalAlpha = fade;
  if (loop && edge.arrowEnd) paintArrowhead(ctx, loop.end, loop.endAngle, color, size);
  if (path) {
    if (edge.arrowEnd) paintArrowhead(ctx, path.end, path.endAngle, color, size);
    if (edge.arrowStart) paintArrowhead(ctx, path.start, path.startAngle, color, size);
  }
  ctx.restore();
}

const LABEL_PAD = 3;
export const linkFont = (scale: number) => `500 ${Math.max(10, 11 / scale)}px 'IBM Plex Sans', system-ui, sans-serif`;

/** The box a label takes in graph units, centred on `mid`. Used both to draw and to declutter. */
export function labelRect(ctx: CanvasRenderingContext2D, text: string, mid: Point, scale: number): Rect {
  ctx.save(); ctx.font = linkFont(scale);
  const w = ctx.measureText(text).width + LABEL_PAD * 2, h = Math.max(10, 11 / scale) + LABEL_PAD * 2;
  ctx.restore();
  return { x: mid.x - w / 2, y: mid.y - h / 2, w, h };
}

/** Text with a halo in the background colour, so it stays readable over lines. */
export function paintLabel(ctx: CanvasRenderingContext2D, text: string, mid: Point, scale: number, hot: boolean): void {
  ctx.save();
  ctx.font = linkFont(scale); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 4 / scale; ctx.strokeStyle = HALO;
  ctx.strokeText(text, mid.x, mid.y);
  ctx.fillStyle = hot ? LINK_HOT : '#b8c4dc';
  ctx.fillText(text, mid.x, mid.y);
  ctx.restore();
}

/** A wide invisible stroke along the link, for hover. */
export function paintLinkHit(ctx: CanvasRenderingContext2D, link: DrawnLink, color: string): void {
  const { path, loop } = link;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 10; ctx.beginPath();
  if (loop) { ctx.moveTo(loop.start.x, loop.start.y); ctx.bezierCurveTo(loop.c1.x, loop.c1.y, loop.c2.x, loop.c2.y, loop.end.x, loop.end.y); }
  else if (path) { ctx.moveTo(path.start.x, path.start.y); if (path.control) ctx.quadraticCurveTo(path.control.x, path.control.y, path.end.x, path.end.y); else ctx.lineTo(path.end.x, path.end.y); }
  ctx.stroke(); ctx.restore();
}
