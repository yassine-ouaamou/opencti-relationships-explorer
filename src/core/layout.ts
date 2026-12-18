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
  lists.forEach((list, ri) => {
    const { rx, ry } = ringShape(ri);
    list.forEach((id, k) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * (k + (ri % 2 ? 0.5 : 0))) / list.length;
      out.set(id, { x: rx * Math.cos(angle), y: ry * Math.sin(angle) });
    });
  });
  return out;
}
