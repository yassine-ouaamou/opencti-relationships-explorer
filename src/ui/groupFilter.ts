// Legend counters and the group filter for the Explore graph. Pure: works on a `Graph`, no React.
import { GROUPS, type GroupId } from '../data/display';
import { STRIP_ID, type Graph } from './graphModel';

export interface GroupCount { id: GroupId; label: string; color: string; count: number; hidden: boolean }

/** One entry per group that has types in this graph, in the fixed group order. The centre type and "Any type" are not counted. */
export function groupCounts(graph: Graph, hidden: readonly string[]): GroupCount[] {
  const counts = new Map<string, number>();
  for (const n of graph.nodes) if (n.kind === 'type' && !n.selected) counts.set(n.group, (counts.get(n.group) ?? 0) + 1);
  return GROUPS.filter((g) => counts.has(g.id)).map((g) => ({ id: g.id, label: g.label, color: g.color, count: counts.get(g.id)!, hidden: hidden.includes(g.id) }));
}

/** The graph without the types of the hidden groups, and without the links that touched them. The centre is never hidden. */
export function hideGroups(graph: Graph, hidden: readonly string[]): Graph {
  if (!hidden.length) return graph;
  const gone = new Set(graph.nodes.filter((n) => n.kind === 'type' && !n.selected && hidden.includes(n.group)).map((n) => n.id));
  // The Containers strip goes with the containers.
  if (hidden.includes('containers')) gone.add(STRIP_ID);
  return { ...graph, nodes: graph.nodes.filter((n) => !gone.has(n.id)), edges: graph.edges.filter((e) => !gone.has(e.source) && !gone.has(e.target)) };
}

/** Group ids that exist, in the fixed order, without repeats. Used to read the URL. */
export function cleanHidden(ids: readonly string[]): GroupId[] {
  return GROUPS.map((g) => g.id).filter((id) => ids.includes(id));
}

/** Switch one group on or off. */
export function toggleHidden(hidden: readonly string[], id: string): GroupId[] {
  return cleanHidden(hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id]);
}
