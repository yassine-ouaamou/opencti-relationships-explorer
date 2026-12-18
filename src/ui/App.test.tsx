import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

beforeEach(() => window.history.replaceState(null, '', '/'));

describe('App', () => {
  it('renders the title and the default type', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'OpenCTI Relationship Explorer' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Malware' })).toBeInTheDocument();
  });

  it('opens the type from the link', () => {
    window.history.replaceState(null, '', '/?type=City');
    render(<App />);
    expect(screen.getByRole('heading', { level: 2, name: 'City' })).toBeInTheDocument();
  });

  it('selecting a type updates the link', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Tool' }));
    expect(window.location.search).toBe('?type=Tool');
    expect(screen.getByRole('heading', { level: 2, name: 'Tool' })).toBeInTheDocument();
  });

  it('keeps the search text and filter in the link', async () => {
    render(<App />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Search types' }), 'dom');
    expect(window.location.search).toContain('q=dom');
    await userEvent.click(screen.getByRole('button', { name: 'Observables' }));
    expect(window.location.search).toContain('filter=observables');
  });
});
