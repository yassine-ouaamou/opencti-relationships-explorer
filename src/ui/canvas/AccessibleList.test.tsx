import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { buildGraph } from '../graphModel';
import { AccessibleList } from './AccessibleList';

describe('AccessibleList', () => {
  const graph = buildGraph('Report');
  it('has one button per drawn type, and none for the frame', () => {
    render(<AccessibleList nodes={graph.nodes} onSelect={() => {}} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(graph.nodes.filter((n) => n.kind !== 'strip').length);
    expect(screen.getByRole('button', { name: 'Any type' })).toHaveAttribute('aria-disabled', 'true');
  });
  it('marks the centre type as current', () => {
    render(<AccessibleList nodes={graph.nodes} onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: 'Report' })).toHaveAttribute('aria-current', 'true');
  });
  it('selects another type with the keyboard, not the current one or the any node', async () => {
    const onSelect = vi.fn();
    render(<AccessibleList nodes={graph.nodes} onSelect={onSelect} />);
    const other = graph.nodes.find((n) => n.kind === 'type' && !n.selected)!;
    screen.getByRole('button', { name: other.label }).focus();
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(other.id);
    onSelect.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Report' }));
    await userEvent.click(screen.getByRole('button', { name: 'Any type' }));
    expect(onSelect).not.toHaveBeenCalled();
  });
});
