import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { schema } from '../data';
import { Sidebar, visibleTypes } from './Sidebar';

const props = { types: schema.types, selected: 'Malware', q: '', filter: 'all' as const, onSelect: () => {}, onQuery: () => {}, onFilter: () => {} };

describe('visibleTypes', () => {
  it('filters entities and observables', () => {
    expect(visibleTypes(schema.types, '', 'observables').every((t) => t.kind === 'observable')).toBe(true);
    expect(visibleTypes(schema.types, '', 'entities').every((t) => t.kind === 'entity')).toBe(true);
  });

  it('searches names and readable labels, ignoring case', () => {
    expect(visibleTypes(schema.types, 'request for info', 'all').map((t) => t.name)).toEqual(['Case-Rfi']);
    expect(visibleTypes(schema.types, 'IPV4', 'all').map((t) => t.name)).toEqual(['IPv4-Addr']);
  });
});

describe('Sidebar', () => {
  it('shows groups with their counts, without extra spaces', () => {
    render(<Sidebar {...props} />);
    const obs = screen.getByRole('region', { name: 'Observations' });
    expect(within(obs).getByText(/^OBSERVATIONS \(\d+\)$/)).toBeInTheDocument();
  });

  it('lists every type with a readable label', () => {
    render(<Sidebar {...props} />);
    expect(screen.getByRole('button', { name: 'Threat Actor Group' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Threat Actor Individual' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'City' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Request for Information' })).toBeInTheDocument();
  });

  it('marks the selected type', () => {
    render(<Sidebar {...props} />);
    expect(screen.getByRole('button', { name: 'Malware' })).toHaveAttribute('aria-current', 'true');
  });

  it('selects a type on click', async () => {
    const onSelect = vi.fn();
    render(<Sidebar {...props} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'Tool' }));
    expect(onSelect).toHaveBeenCalledWith('Tool');
  });

  it('reports typing in the search box', async () => {
    const onQuery = vi.fn();
    render(<Sidebar {...props} onQuery={onQuery} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Search types' }), 'c');
    expect(onQuery).toHaveBeenCalledWith('c');
  });

  it('says so when nothing matches', () => {
    render(<Sidebar {...props} q="zzzz" />);
    expect(screen.getByText('No type matches.')).toBeInTheDocument();
  });
});

describe('visibleTypes search', () => {
  it('finds a spaced or a dashed name', () => {
    const names = (q: string) => visibleTypes(schema.types, q, 'all').map((t) => t.name);
    expect(names('cryptocurrency wallet')).toContain('Cryptocurrency-Wallet');
    expect(names('cryptocurrency-wallet')).toContain('Cryptocurrency-Wallet');
  });
});
