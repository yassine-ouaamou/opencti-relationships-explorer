import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { defaultModel } from './graphModel';
import { DetailsPanel, describeLink } from './DetailsPanel';

const model = defaultModel();
const base = { model, type: 'Malware', link: '', onLink: () => {}, onSelect: () => {} };

describe('DetailsPanel', () => {
  it('shows the description under the name, and nothing when a type has none', () => {
    const { rerender } = render(<DetailsPanel {...base} />);
    expect(screen.getByTestId('type-description')).toHaveTextContent('Malicious software');
    rerender(<DetailsPanel {...base} type="Persona" />);
    expect(screen.queryByTestId('type-description')).toBeNull();
  });

  it('shows the type, its counts and its outgoing and incoming links', () => {
    render(<DetailsPanel {...base} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Malware' })).toBeInTheDocument();
    const out = screen.getByRole('region', { name: 'Outgoing' });
    expect(within(out).getByRole('button', { name: 'uses' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Incoming' })).getByRole('button', { name: 'uses' })).toBeInTheDocument();
  });

  it('lists who touches the type, observables included, with a direction', () => {
    render(<DetailsPanel {...base} />);
    const who = screen.getByRole('region', { name: 'Who touches this type' });
    expect(within(who).getByRole('button', { name: /Domain Name/ })).toBeInTheDocument();
    expect(within(who).getByRole('button', { name: /Threat Actor Group/ })).toBeInTheDocument();
    expect(within(who).queryByRole('button', { name: /Language/ })).toBeNull();
  });

  it('explains a link with its description, origin and pair count', () => {
    render(<DetailsPanel {...base} link="targets" />);
    const card = screen.getByRole('region', { name: 'Link explained' });
    expect(within(card).getByRole('heading', { name: 'targets' })).toBeInTheDocument();
    expect(within(card).getByText(/attacks it or aims at it/)).toBeInTheDocument();
    expect(within(card).getByText('STIX 2.1 + OpenCTI')).toBeInTheDocument();
    expect(within(card).getByText(/Allowed between \d+ type pairs/)).toBeInTheDocument();
  });

  it('marks nested references', () => {
    render(<DetailsPanel {...base} type="Domain-Name" link="obs_resolves-to" />);
    const card = screen.getByRole('region', { name: 'Link explained' });
    expect(within(card).getByText('nested reference')).toBeInTheDocument();
    expect(within(card).getByText(/resolving to an IP address/)).toBeInTheDocument();
  });

  it('reports clicks on link names and type chips', async () => {
    const onLink = vi.fn(), onSelect = vi.fn();
    render(<DetailsPanel {...base} onLink={onLink} onSelect={onSelect} />);
    await userEvent.click(within(screen.getByRole('region', { name: 'Outgoing' })).getByRole('button', { name: 'controls' }));
    expect(onLink).toHaveBeenCalledWith('controls');
    await userEvent.click(within(screen.getByRole('region', { name: 'Who touches this type' })).getByRole('button', { name: /Tool/ }));
    expect(onSelect).toHaveBeenCalledWith('Tool');
  });

  it('says when a link is not part of the model', () => {
    render(<DetailsPanel {...base} link="nope" />);
    expect(screen.getByText('This link is not part of the model.')).toBeInTheDocument();
  });

  it('describeLink falls back when nothing is written', () => {
    expect(describeLink('zzz', 'relationship')).toBe('No description written yet.');
  });
});
