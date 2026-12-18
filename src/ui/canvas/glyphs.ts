// Icons for the canvas. The React icon of a type is rendered once to SVG markup; its <path d> data is
// kept and drawn with Path2D, so the icon is a vector (sharp at any zoom) and is the very glyph used elsewhere.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { iconFor } from '../icons';

/** The `d` attribute of every <path> in an SVG string. */
export function pathsFromMarkup(markup: string): string[] {
  return [...markup.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((m) => m[1]!);
}

const cache = new Map<string, Path2D[]>();

/** Path2D objects of the icon of a type (empty when the type has no icon, or no Path2D, as in jsdom). */
export function glyphFor(type: string): Path2D[] {
  const hit = cache.get(type);
  if (hit) return hit;
  const Icon = iconFor(type);
  let list: Path2D[] = [];
  if (Icon && typeof Path2D !== 'undefined') {
    try {
      list = pathsFromMarkup(renderToStaticMarkup(createElement(Icon))).map((d) => new Path2D(d));
    } catch {
      list = [];
    }
  }
  cache.set(type, list);
  return list;
}
