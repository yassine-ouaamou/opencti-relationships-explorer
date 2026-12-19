// Star layout: the selected node in the centre, the others on one or two ellipses around it.
export interface Point { x: number; y: number }

export interface RadialOptions {
  /** Node width, used to space nodes on the ring. */
  nodeWidth: number;
  /** Above this many nodes, a second outer ring is used. */
  singleRingMax?: number;
}

const ringShape = (i: number) => ({ rx: 420 + 280 * i, ry: 260 + 170 * i });
const ringCapacity = (i: number, nodeWidth: number) => {
  const { rx, ry } = ringShape(i);
  return Math.floor((2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2)) / (nodeWidth + 20));
};

/** Centre positions (centre node at 0,0) for each id. Nodes keep their order around the rings. */
export function radialLayout(center: string, ids: string[], opts: RadialOptions): Map<string, Point> {
  const out = new Map<string, Point>([[center, { x: 0, y: 0 }]]);
  const n = ids.length;
  // How many rings are needed: one for a few nodes, more when a ring is full.
  let rings = n <= (opts.singleRingMax ?? 10) ? 1 : 2;
  const caps = () => Array.from({ length: rings }, (_, i) => ringCapacity(i, opts.nodeWidth));
  while (caps().reduce((a, b) => a + b, 0) < n) rings++;
  const capacity = caps();
  const totalCap = capacity.reduce((a, b) => a + b, 0);
  // Share nodes between rings in proportion to their size.
  const counts = capacity.map((c) => Math.floor((n * c) / totalCap));
  for (let r = 0; counts.reduce((a, b) => a + b, 0) < n; r = (r + 1) % rings) counts[r]!++;
  const lists: string[][] = counts.map(() => []);
  const left = [...counts];
  ids.forEach((id) => {
    // Alternate between rings so neighbours of the same group end up side by side across rings.
    let best = 0;
    for (let r = 1; r < rings; r++) if (left[r]! / counts[r]! > left[best]! / counts[best]!) best = r;
    lists[best]!.push(id);
    left[best]!--;
  });
  // Rings are placed one after the other. Each ring is turned by the fraction of a step that keeps its nodes
  // furthest from the links already there (centre to each earlier node) and from the straight line down from the centre,
  // where the Containers strip is joined. So no node sits on a link it does not belong to.
  const placed: Point[] = [];
  lists.forEach((list, ri) => {
    const { rx, ry } = ringShape(ri);
    const at = (k: number, shift: number): Point => {
      const angle = -Math.PI / 2 + (2 * Math.PI * (k + shift)) / list.length;
      return { x: rx * Math.cos(angle), y: ry * Math.sin(angle) };
    };
    let best = 0, bestClear = -1;
    for (let o = 0; o < OFFSETS; o++) {
      const shift = o / OFFSETS;
      const pts = list.map((_, k) => at(k, shift));
      const clear = Math.min(...pts.map((p) => Math.min(
        p.y > 0 ? Math.abs(p.x) : Infinity, // the line down to the Containers strip
        ...placed.map((q) => distToSegment(q, ZERO, p)), // an earlier node on the link to this one
        ...placed.map((q) => distToSegment(p, ZERO, q)), // this node on the link to an earlier one
      )));
      if (clear > bestClear + 1e-6) { bestClear = clear; best = shift; }
    }
    // Then nudge each node a little along its ring (keeping the ring order) to get further from any link it is near.
    const step = (2 * Math.PI) / list.length;
    const angles = list.map((_, k) => -Math.PI / 2 + step * (k + best));
    const pos = (a: number): Point => ({ x: rx * Math.cos(a), y: ry * Math.sin(a) });
    const clearOf = (a: number, mine: Point[]): number => {
      const p = pos(a);
      return Math.min(
        p.y > 0 ? Math.abs(p.x) : Infinity,
        ...placed.map((q) => Math.min(distToSegment(q, ZERO, p), distToSegment(p, ZERO, q))),
        ...mine.map((q) => distToSegment(q, ZERO, p)),
      );
    };
    if (ri > 0) {
      for (let pass = 0; pass < 2; pass++) {
        angles.forEach((a0, k) => {
          const others = angles.filter((_, j) => j !== k).map(pos);
          let bestA = a0, bestC = clearOf(a0, others);
          for (let d = -NUDGE_STEPS; d <= NUDGE_STEPS; d++) {
            const a = a0 + (d / NUDGE_STEPS) * step * 0.35;
            const p = pos(a);
            // Never move into a neighbour's box (nodes stay NODE_H + gap apart in height or a node width apart across).
            if (others.some((q) => Math.abs(q.x - p.x) < opts.nodeWidth + 12 && Math.abs(q.y - p.y) < NODE_GAP_Y)) continue;
            const c = clearOf(a, others);
            if (c > bestC + 1e-6) { bestC = c; bestA = a; }
          }
          angles[k] = bestA;
        });
      }
    }
    list.forEach((id, k) => {
      const p = pos(angles[k]!);
      out.set(id, p);
      placed.push(p);
    });
  });
  return out;
}

const OFFSETS = 24;
const NUDGE_STEPS = 8;
const NODE_GAP_Y = 36 + 12;
const ZERO: Point = { x: 0, y: 0 };

/** Distance from a point to a straight segment. */
export function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
