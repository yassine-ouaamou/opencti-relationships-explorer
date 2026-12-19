// Turns shortest paths between two types into a `Graph` the canvas can draw: one column per step, the two ends selected. No React.
import type { Model } from '../core/model';
import { shortestPaths } from '../core/paths';
import { groupFor, labelFor } from '../data/display';
import { NODE_H, NODE_W, type Graph, type GraphEdge, type GraphNode } from './graphModel';
import { defaultModel } from './graphModel';

const COL_GAP = 150;
const ROW_GAP = 64;

/** One hop of a path, for the side panel: the two types and the links between them, with direction. */
export interface PathStep {
  from: string;
  to: string;
  out: { name: string; label: string; kind: 'relationship' | 'ref' }[];
  in: { name: string; label: string; kind: 'relationship' | 'ref' }[];
}

const uniq = <T extends { name: string; label: string }>(links: T[]) => [...new Map(links.map((l) => [`${l.name}|${l.label}`, l])).values()];

export function stepOf(model: Model, from: string, to: string): PathStep {
  const n = model.neighbors(from).find((x) => x.type === to);
  const pick = (links: NonNullable<typeof n>['out']) => uniq(links.map((l) => ({ name: l.name, label: l.label, kind: l.kind })));
  return { from, to, out: n ? pick(n.out) : [], in: n ? pick(n.in) : [] };
}

export interface PathGraph { graph: Graph; paths: string[][]; steps: PathStep[] }

export function buildPathGraph(from: string, to: string, model: Model = defaultModel()): PathGraph {
  const paths = shortestPaths(model, from, to);
  const columns: string[][] = [];
  for (const p of paths) p.forEach((t, i) => { (columns[i] ??= []); if (!columns[i]!.includes(t)) columns[i]!.push(t); });
  columns.forEach((c) => c.sort((a, b) => labelFor(a).localeCompare(labelFor(b))));

  const nodes: GraphNode[] = [];
  columns.forEach((col, i) => col.forEach((id, j) => {
    const g = groupFor(id), x = i * (NODE_W + COL_GAP), y = (j - (col.length - 1) / 2) * (NODE_H + ROW_GAP);
    nodes.push({ id, label: labelFor(id), title: labelFor(id), group: g.id, color: g.color, x, y, w: NODE_W, h: NODE_H, selected: id === from || id === to, kind: 'type' });
  }));

  const seen = new Set<string>(), edges: GraphEdge[] = [], steps: PathStep[] = [];
  for (const p of paths) for (let i = 0; i < p.length - 1; i++) {
    const a = p[i]!, b = p[i + 1]!, key = `${a}->${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const s = stepOf(model, a, b);
    steps.push(s);
    const names = [...new Set([...s.out, ...s.in].map((l) => l.label))];
    const outOnly = s.out.length > 0 && s.in.length === 0, inOnly = s.in.length > 0 && s.out.length === 0;
    edges.push({
      id: key, source: inOnly ? b : a, target: inOnly ? a : b, label: names.slice(0, 3).join(', ') + (names.length > 3 ? `, +${names.length - 3}` : ''),
      title: [s.out.length ? `${labelFor(a)} → ${labelFor(b)}: ${s.out.map((l) => l.label).join(', ')}` : '', s.in.length ? `${labelFor(b)} → ${labelFor(a)}: ${s.in.map((l) => l.label).join(', ')}` : ''].filter(Boolean).join('\n'),
      arrowEnd: true, arrowStart: !outOnly && !inOnly, dashed: [...s.out, ...s.in].every((l) => l.kind === 'ref'), loop: false,
    });
  }
  return { graph: { nodes, edges, hiddenContainers: [], empty: paths.length === 0, labelsAlways: true }, paths, steps };
}
