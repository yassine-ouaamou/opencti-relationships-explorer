import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CardFacts } from './cardFacts';
import { HoverCard } from './HoverCard';

const facts: CardFacts = { id: 'Malware', name: 'Malware', group: 'Arsenal', kind: 'Entity', outCount: 15, inCount: 15, topLinks: [{ name: 'uses', label: 'uses' }, { name: 'targets', label: 'targets' }] };
const base = { facts, x: 10, y: 10, linkFor: (id: string) => `https://x/?type=${id}`, onClose: () => undefined, onEnter: () => undefined, onLeave: () => undefined };

describe('HoverCard', () => {
  it('shows the key facts', () => {
    render(<HoverCard {...base} onOpen={() => undefined} onExplain={() => undefined} />);
    const card = screen.getByRole('dialog', { name: 'Malware details' });
    expect(card).toHaveTextContent('Entity · Arsenal');
    expect(card).toHaveTextContent('15 outgoing and 15 incoming link types');
    expect(card).toHaveTextContent('uses');
  });
  it('Open and Explain call back with the type and link', async () => {
    const onOpen = vi.fn(), onExplain = vi.fn();
    render(<HoverCard {...base} onOpen={onOpen} onExplain={onExplain} />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.click(screen.getByRole('button', { name: 'Explain targets' }));
    expect(onOpen).toHaveBeenCalledWith('Malware');
    expect(onExplain).toHaveBeenCalledWith('Malware', 'targets');
  });
  it('copies the link to the view and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<HoverCard {...base} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(writeText).toHaveBeenCalledWith('https://x/?type=Malware');
    expect(await screen.findByRole('status')).toHaveTextContent('Copied');
  });
  it('has no Open or Explain without handlers (use-case view)', () => {
    render(<HoverCard {...base} />);
    expect(screen.queryByRole('button', { name: 'Open' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Explain/ })).toBeNull();
  });
  it('closes on Escape', async () => {
    const onClose = vi.fn();
    render(<HoverCard {...base} onClose={onClose} onOpen={() => undefined} />);
    screen.getByRole('button', { name: 'Open' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
