// Shortest paths between two types over the real links of the schema. Pure functions, no UI.
import type { Model } from './model';

export interface PathOptions {
  /** At most this many paths are returned. */
  max?: number;
}

/**
 * Every shortest path from one type to another, as lists of type names (both ends included).
 * Link direction is ignored (the UI shows it on each step). Types are visited in alphabetical order, so the result
 * is always the same. No path gives an empty list; the same type twice gives one path of one type; unknown types give none.
 */
export function shortestPaths(model: Model, from: string, to: string, { max = 8 }: PathOptions = {}): string[][] {
  if (!model.type(from) || !model.type(to)) return [];
  if (from === to) return [[from]];

  const next = (t: string) => model.neighbors(t).map((n) => n.type).filter((n) => n !== t).sort((a, b) => a.localeCompare(b));
  // Breadth-first from `from`: distance of each type, and every type one step closer that leads to it.
  const dist = new Map<string, number>([[from, 0]]);
  const back = new Map<string, string[]>();
  let layer = [from];
  while (layer.length && !dist.has(to)) {
    const upcoming: string[] = [];
    for (const t of layer) {
      for (const n of next(t)) {
        if (!dist.has(n)) { dist.set(n, dist.get(t)! + 1); upcoming.push(n); }
        if (dist.get(n) === dist.get(t)! + 1) back.set(n, [...(back.get(n) ?? []), t]);
      }
    }
    layer = upcoming;
  }
  if (!dist.has(to)) return [];

  // Walk back from `to` along the predecessor lists; the result is sorted alphabetically from the start.
  const out: string[][] = [];
  const walk = (t: string, tail: string[]) => {
    if (out.length >= max * 20) return; // enough to sort and cut below, without exploding on very wide graphs
    if (t === from) { out.push([from, ...tail]); return; }
    for (const p of [...new Set(back.get(t) ?? [])]) walk(p, [t, ...tail]);
  };
  walk(to, []);
  return out.sort((a, b) => a.join('\u0000').localeCompare(b.join('\u0000'))).slice(0, max);
}
