// Pure painting functions for the canvas graph: they only talk to a 2D context, so they are tested
// against a recording context. No React here.
import type { GraphNode } from '../graphModel';

export const NODE_RADIUS = 19.55; // 15% bigger than the first version (17)
export const ICON_BOX = 20.7; // 15% bigger than the first version (18)
/** On a large graph the view is zoomed out. A node never looks smaller than this radius on screen (in px). */
export const MIN_SCREEN_RADIUS = 12;

/** Radius in graph units at this zoom: the normal one, or bigger when zoomed out so the node keeps a readable size on screen. */
export const nodeRadius = (scale: number): number => Math.max(NODE_RADIUS, MIN_SCREEN_RADIUS / Math.max(scale, 0.05));
const LABEL_COLOR = '#d7dce2';
const HALO = '#ffffff';

/** A node as the canvas sees it: where it is (centre) and what to draw. */
export interface CanvasNode { x: number; y: number; node: GraphNode }

export function labelFont(scale: number): string {
  // Readable at any zoom: never smaller than 12.65px on screen (11px + 15%).
  return `500 ${Math.max(12.65, 13.8 / scale)}px 'IBM Plex Sans', system-ui, sans-serif`;
}

/** Tinted disc, ring in the group colour, icon, label under the node. Selected nodes get a white halo. */
export function paintNode(ctx: CanvasRenderingContext2D, { x, y, node }: CanvasNode, scale: number, glyph: Path2D[], fade = 1): void {
  if (node.kind === 'strip') return paintStrip(ctx, { x, y, node }, scale);
  const r = nodeRadius(scale), icon = ICON_BOX * (r / NODE_RADIUS);
  ctx.save();
  if (node.selected) {
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = HALO; ctx.globalAlpha = 0.35 * fade; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = fade;
  }
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.globalAlpha = 0.2 * fade; ctx.fillStyle = node.color; ctx.fill(); ctx.globalAlpha = fade;
  ctx.strokeStyle = node.selected ? HALO : node.color; ctx.lineWidth = node.selected ? 2.5 : 1.5;
  if (node.kind === 'any') ctx.setLineDash([4, 3]);
  ctx.stroke(); ctx.setLineDash([]);
  if (glyph.length) {
    ctx.translate(x - icon / 2, y - icon / 2); ctx.scale(icon / 24, icon / 24);
    ctx.fillStyle = node.color;
    glyph.forEach((p) => ctx.fill(p));
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = labelFont(scale); ctx.fillStyle = LABEL_COLOR; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(node.label, x, y + r + 5);
  ctx.restore();
}

/** The frame that holds the containers: a rounded box with a label tab. Not interactive. */
export function paintStrip(ctx: CanvasRenderingContext2D, { x, y, node }: CanvasNode, scale: number): void {
  const left = x - node.w / 2, top = y - node.h / 2;
  ctx.save();
  ctx.fillStyle = `${node.color}1a`; ctx.strokeStyle = `${node.color}99`; ctx.lineWidth = 1 / scale;
  ctx.beginPath(); ctx.roundRect(left, top, node.w, node.h, 12); ctx.fill(); ctx.stroke();
  ctx.font = `600 12px 'IBM Plex Sans', system-ui, sans-serif`; ctx.textBaseline = 'middle';
  const tab = ctx.measureText(node.label).width + 20;
  ctx.fillStyle = node.color; ctx.fillRect(left + 12, top - 11, tab, 22);
  ctx.fillStyle = '#04101e'; ctx.fillText(node.label, left + 22, top);
  ctx.restore();
}

/** Where a click or hover counts: the disc, a margin around it, and the label. The strip is not clickable. */
export function paintHitArea(ctx: CanvasRenderingContext2D, { x, y, node }: CanvasNode, color: string, scale = 1): void {
  if (node.kind === 'strip') return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, nodeRadius(scale) + 6, 0, Math.PI * 2); ctx.fill();
  const w = Math.max(60, node.label.length * 8), top = y + nodeRadius(scale);
  ctx.fillRect(x - w / 2, top, w, 25);
  ctx.restore();
}
