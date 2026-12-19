// Search inside the drawn graph. Same matching as the type list in the sidebar: case and dashes do not matter.
import type { Graph } from './graphModel';

const norm = (s: string) => s.trim().toLowerCase().replaceAll('-', ' ').replace(/\s+/g, ' ');

/** Ids of the type nodes whose name contains the query. An empty query matches nothing (the graph is left alone). */
export function matchNodes(graph: Pick<Graph, 'nodes'>, query: string): string[] {
  const q = norm(query);
  if (!q) return [];
  return graph.nodes.filter((n) => (n.kind === 'type' || n.kind === 'any') && (norm(n.label).includes(q) || norm(n.id).includes(q))).map((n) => n.id);
}
