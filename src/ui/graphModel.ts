// Turns a type and the model into what the graph draws: nodes, edges, labels. No React here.
import { createModel, type Model } from '../core/model';
import { radialLayout } from '../core/layout';
import { schema } from '../data';
import { GROUPS, HIDDEN_CONTAINERS, groupFor, labelFor } from '../data/display';

export const NODE_W = 164;
export const NODE_H = 36;
export const STRIP_PAD = 16;
export const ANY_ID = '__any__';
export const STRIP_ID = '__containers__';

export interface GraphNode {
  id: string;
  /** Type name, or a special id for the strip and the "Any type" node. */
  label: string;
  title: string;
  group: string;
  color: string;
  x: number;
  y: number;
  w: number;
  h: number;
  selected: boolean;
  kind: 'type' | 'strip' | 'any';
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  /** Short text drawn on the line. */
  label: string;
  /** Full text for the tooltip. */
  title: string;
  /** Arrow at the target end. */
  arrowEnd: boolean;
  /** Arrow at the source end too (links in both directions). */
  arrowStart: boolean;
  dashed: boolean;
  loop: boolean;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Containers that exist but are not drawn. */
  hiddenContainers: string[];
  /** True when the type has no link at all and is not a container: the UI explains the gap. */
  empty: boolean;
  /** Number of other types a generic link would reach (shown next to the toggle). */
  genericCount: number;
}

const shorten = (names: string[], max = 3) => (names.length > max ? `${names.slice(0, max).join(', ')}, +${names.length - max}` : names.join(', '));

export function buildGraph(type: string, opts: { generic: boolean }, model: Model = defaultModel()): Graph {
  const nb = model.neighbors(type, { includeGeneric: opts.generic });
  const info = model.type(type);
  const containerTypes = new Set(schema.containerRef.containers);
  const visibleContainers = [...containerTypes].filter((c) => !HIDDEN_CONTAINERS.includes(c) && c !== type).sort((a, b) => labelFor(a).localeCompare(labelFor(b)));
  // Containers that are neighbours by a real link stay in the star; the others go to the strip.
  const ringNeighbors = nb.filter((n) => !containerTypes.has(n.type) || model.neighbors(type).some((x) => x.type === n.type));

  const order = (id: string) => GROUPS.findIndex((g) => g.id === groupFor(id).id);
  const ringIds = ringNeighbors.map((n) => n.type).sort((a, b) => order(a) - order(b) || labelFor(a).localeCompare(labelFor(b)));
  const showAny = !!info?.container;
  const ids = showAny ? [...ringIds, ANY_ID] : ringIds;
  const pos = radialLayout(type, ids, { nodeWidth: NODE_W });

  const nodes: GraphNode[] = [];
  const typeNode = (id: string, selected: boolean): GraphNode => {
    const p = pos.get(id)!, g = groupFor(id);
    return { id, label: labelFor(id), title: id, group: g.id, color: g.color, x: p.x - NODE_W / 2, y: p.y - NODE_H / 2, w: NODE_W, h: NODE_H, selected, kind: 'type' };
  };
  nodes.push(typeNode(type, true));
  ringIds.forEach((id) => nodes.push(typeNode(id, false)));
  if (showAny) {
    const p = pos.get(ANY_ID)!;
    nodes.push({ id: ANY_ID, label: 'Any type', title: 'Any entity or observable', group: 'other', color: groupFor('Language').color, x: p.x - NODE_W / 2, y: p.y - NODE_H / 2, w: NODE_W, h: NODE_H, selected: false, kind: 'any' });
  }

  const edges: GraphEdge[] = [];
  for (const n of ringNeighbors) {
    const outNames = [...new Set(n.out.map((l) => l.label))];
    const inNames = [...new Set(n.in.map((l) => l.label))];
    const all = [...new Set([...outNames, ...inNames])];
    const nestedOnly = [...n.out, ...n.in].every((l) => l.kind === 'ref');
    edges.push({
      id: `${type}->${n.type}`,
      source: n.out.length || !n.in.length ? type : n.type,
      target: n.out.length || !n.in.length ? n.type : type,
      label: shorten(all),
      title: [outNames.length ? `${labelFor(type)} → ${labelFor(n.type)}: ${outNames.join(', ')}` : '', inNames.length ? `${labelFor(n.type)} → ${labelFor(type)}: ${inNames.join(', ')}` : ''].filter(Boolean).join('\n'),
      arrowEnd: true,
      arrowStart: n.in.length > 0 && n.out.length > 0,
      dashed: nestedOnly,
      loop: false,
    });
  }
  const self = model.selfLinks(type);
  if (self.length) {
    const names = [...new Set(self.map((l) => l.label))];
    edges.push({ id: `${type}->${type}`, source: type, target: type, label: shorten(names), title: `${labelFor(type)} → ${labelFor(type)}: ${names.join(', ')}`, arrowEnd: true, arrowStart: false, dashed: self.every((l) => l.kind === 'ref'), loop: true });
  }

  if (showAny) {
    edges.push({ id: `${type}->any`, source: type, target: ANY_ID, label: 'contains (objects)', title: `${labelFor(type)} can contain any entity or observable through the objects reference`, arrowEnd: true, arrowStart: false, dashed: true, loop: false });
  } else if (visibleContainers.length) {
    // The strip of containers sits below the star, joined by one dashed edge.
    const rows = pos.size ? [...pos.values()] : [];
    const bottom = Math.max(...rows.map((p) => p.y)) + NODE_H / 2;
    const stripW = visibleContainers.length * NODE_W + (visibleContainers.length - 1) * 12 + 2 * STRIP_PAD;
    const sx = -stripW / 2, sy = bottom + 90;
    nodes.push({ id: STRIP_ID, label: 'Containers', title: 'Containers', group: 'containers', color: groupFor('Report').color, x: sx, y: sy, w: stripW, h: NODE_H + 2 * STRIP_PAD, selected: false, kind: 'strip' });
    visibleContainers.forEach((c, i) => {
      const g = groupFor(c);
      nodes.push({ id: c, label: labelFor(c), title: c, group: g.id, color: g.color, x: sx + STRIP_PAD + i * (NODE_W + 12), y: sy + STRIP_PAD, w: NODE_W, h: NODE_H, selected: false, kind: 'type' });
    });
    edges.push({ id: `containers->${type}`, source: STRIP_ID, target: type, label: 'contains (objects)', title: 'Containers can hold this type through the objects reference', arrowEnd: true, arrowStart: false, dashed: true, loop: false });
  }

  const direct = new Set(model.neighbors(type).map((n) => n.type));
  const genericCount = schema.types.filter((t) => t.name !== type && !direct.has(t.name)).length;
  const empty = ringNeighbors.length === 0 && self.length === 0 && !showAny;
  return { nodes, edges, empty, hiddenContainers: HIDDEN_CONTAINERS.filter((c) => c !== type), genericCount };
}

let cached: Model | undefined;
export function defaultModel(): Model {
  return (cached ??= createModel(schema));
}
