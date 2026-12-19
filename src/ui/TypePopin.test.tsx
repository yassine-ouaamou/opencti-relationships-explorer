import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cardFacts } from './canvas/cardFacts';
import { defaultModel } from './graphModel';
import { TypePopin } from './TypePopin';
import { typeDescriptions } from '../data/typeDescriptions';

const model = defaultModel();

describe('TypePopin', () => {
  it('shows the name, the description and the link counts', () => {
    render(<TypePopin facts={cardFacts(model, 'Channel')} onClose={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Channel' })).toBeInTheDocument();
    expect(screen.getByText(typeDescriptions['Channel']!)).toBeInTheDocument();
    expect(screen.getByText(/outgoing and \d+ incoming link types/)).toBeInTheDocument();
  });
  it('shows no placeholder for a type without a description', () => {
    render(<TypePopin facts={cardFacts(model, 'Persona')} onClose={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Persona' })).toBeInTheDocument();
    expect(screen.queryByTestId('type-description')).toBeNull();
    expect(screen.queryByText(/no description|todo/i)).toBeNull();
  });
  it('closes with the button and with Escape', async () => {
    const onClose = vi.fn();
    render(<TypePopin facts={cardFacts(model, 'Channel')} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
  it('renders nothing when there is no type', () => {
    render(<TypePopin facts={undefined} onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
