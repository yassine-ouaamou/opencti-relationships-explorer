// Turns a hand-written use case into what the graph draws: group boxes with their types inside, and the links.
import { createModel, type Model } from '../core/model';
import { resolveUseCase, type UseCaseDef, type Resolved } from '../core/usecase';
import { slotLayout } from '../core/slots';
import { schema } from '../data';
import { GROUPS, groupFor, labelFor } from '../data/display';
import { NODE_H, NODE_W, type Graph, type GraphEdge, type GraphNode } from './graphModel';

export const boxId = (group: string) => `box:${group}`;
const pretty = (e: string) => (e.startsWith('@') ? GROUPS.find((g) => g.id === e.slice(1))?.label ?? e : e.startsWith('set:') ? e.slice(4) : labelFor(e));
const endpoint = (e: string) => (e.startsWith('@') ? boxId(e.slice(1)) : e);

export interface UseCaseGraph { graph: Graph; resolved: Resolved }

export function buildUseCaseGraph(def: UseCaseDef, model: Model = createModel(schema)): UseCaseGraph {
  const groupOf = (t: string) => groupFor(t).id;
  const resolved = resolveUseCase(def, model, groupOf, labelFor);

  const byGroup = new Map<string, UseCaseDef['nodes']>();
  for (const n of def.nodes) byGroup.set(groupOf(n.type), [...(byGroup.get(groupOf(n.type)) ?? []), n]);
  const slotted = [...byGroup.entries()].filter(([g]) => GROUPS.find((x) => x.id === g)?.slot);
  const layout = slotLayout(
    slotted.map(([g, items]) => ({ id: g, col: GROUPS.find((x) => x.id === g)!.slot!.col, row: GROUPS.find((x) => x.id === g)!.slot!.row, items: items.map((i) => ({ id: i.type, c: i.c, r: i.r })) })),
    { nodeW: NODE_W, nodeH: NODE_H, hGap: 90, vGap: 46, pad: 26, colGap: 110, rowGap: 70, margin: 30 },
  );

  const nodes: GraphNode[] = [];
  for (const b of layout.boxes) {
    const g = GROUPS.find((x) => x.id === b.id)!;
    nodes.push({ id: boxId(b.id), label: g.label, title: g.label, group: g.id, color: g.color, x: b.x, y: b.y, w: b.w, h: b.h, selected: false, kind: 'strip' });
  }
  for (const n of def.nodes) {
    const p = layout.items.get(n.type);
    if (!p) continue;
    const g = groupFor(n.type);
    nodes.push({ id: n.type, label: labelFor(n.type), title: labelFor(n.type), group: g.id, color: g.color, x: p.x, y: p.y, w: NODE_W, h: NODE_H, selected: false, kind: 'type' });
  }

  const edges: GraphEdge[] = resolved.edges.map((e, i) => ({
    id: `uc-${i}`,
    source: endpoint(e.from),
    target: endpoint(e.to),
    label: e.found ? e.rels.join(', ') : `${e.rels.join(', ')} ?`,
    title: e.found ? `${pretty(e.from)} ${e.rels.join(' / ')} ${pretty(e.to)}` : `To check: ${pretty(e.from)} ${e.rels.join(' / ')} ${pretty(e.to)} is not in the OpenCTI schema`,
    arrowEnd: true,
    arrowStart: false,
    dashed: !e.found,
    loop: e.from === e.to,
  }));
  return { graph: { nodes, edges, hiddenContainers: [], empty: false, labelsAlways: true }, resolved };
}
