// Focus mode: which nodes and links stay at full strength around one node. Pure.
import type { Graph } from '../graphModel';

export const FADED_ALPHA = 0.2;

export interface FocusSet { nodes: Set<string>; edges: Set<string> }

/** The node, its direct neighbours, and the links between the node and them. */
export function focusSet(graph: Pick<Graph, 'edges'>, id: string): FocusSet {
  const nodes = new Set([id]), edges = new Set<string>();
  for (const e of graph.edges) {
    if (e.source !== id && e.target !== id) continue;
    edges.add(e.id); nodes.add(e.source); nodes.add(e.target);
  }
  return { nodes, edges };
}
