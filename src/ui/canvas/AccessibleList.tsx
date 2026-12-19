import type { GraphNode } from '../graphModel';

const visuallyHidden = {
  position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0, listStyle: 'none',
} as const;

/**
 * The canvas has no elements of its own, so keyboard and screen-reader users get this mirror: one button
 * per type, in the same order, Enter does what a click on the canvas does. Visually hidden (clipped, not
 * moved off-screen) so it stays focusable.
 */
export function AccessibleList({ nodes, onSelect, onFocusNode }: { nodes: GraphNode[]; onSelect: (id: string) => void; onFocusNode?: (id: string | null) => void }) {
  return (
    <ul aria-label="Graph types" style={visuallyHidden}>
      {nodes.filter((n) => n.kind !== 'strip').map((n) => (
        <li key={n.id}>
          <button type="button" aria-current={n.selected ? 'true' : undefined} aria-disabled={n.kind === 'any' ? true : undefined} title={n.title} onFocus={() => onFocusNode?.(n.id)} onBlur={() => onFocusNode?.(null)} onClick={() => n.kind === 'type' && !n.selected && onSelect(n.id)}>
            {n.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
