import { describe, expect, it } from 'vitest';
import type { GraphEdge } from '../graphModel';
import { focusSet } from './focus';

const e = (id: string, source: string, target: string) => ({ id, source, target }) as GraphEdge;
const graph = { edges: [e('1', 'A', 'B'), e('2', 'C', 'A'), e('3', 'B', 'C'), e('4', 'D', 'D'), e('5', 'A', 'A')] };

describe('focusSet', () => {
  it('holds the node, its neighbours in both directions, and only their links to the node', () => {
    const f = focusSet(graph, 'A');
    expect([...f.nodes].sort()).toEqual(['A', 'B', 'C']);
    expect([...f.edges].sort()).toEqual(['1', '2', '5']);
  });
  it('does not include links between two neighbours', () => expect(focusSet(graph, 'A').edges.has('3')).toBe(false));
  it('keeps a node with no links on its own', () => expect([...focusSet(graph, 'Z').nodes]).toEqual(['Z']));
  it('handles self links', () => expect([...focusSet(graph, 'D').nodes]).toEqual(['D']));
});
