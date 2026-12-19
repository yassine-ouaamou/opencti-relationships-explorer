import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

beforeEach(() => window.history.replaceState(null, '', '/'));

describe('App', () => {
  it('renders the title and the default type', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'OpenCTI Relationship Explorer' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Explorer' })).toBeInTheDocument();
    expect(within(screen.getByRole('complementary', { name: 'Types' })).getByRole('button', { name: 'Malware' })).toHaveAttribute('aria-current', 'true');
  });

  it('opens the type from the link', () => {
    window.history.replaceState(null, '', '/?type=City');
    render(<App />);
    expect(within(screen.getByRole('complementary', { name: 'Types' })).getByRole('button', { name: 'City' })).toHaveAttribute('aria-current', 'true');
  });

  it('selecting a type updates the link', async () => {
    render(<App />);
    const side = within(screen.getByRole('complementary', { name: 'Types' }));
    await userEvent.click(side.getByRole('button', { name: 'Tool' }));
    expect(window.location.search).toBe('?type=Tool');
    expect(side.getByRole('button', { name: 'Tool' })).toHaveAttribute('aria-current', 'true');
  });

  it('keeps the search text and filter in the link', async () => {
    render(<App />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Search types' }), 'dom');
    expect(window.location.search).toContain('q=dom');
    await userEvent.click(screen.getByRole('button', { name: 'Observables' }));
    expect(window.location.search).toContain('filter=observables');
  });
});

describe('App use cases', () => {
  it('opens the use-case view from the link and lists FIMI', () => {
    window.history.replaceState(null, '', '/?view=usecases');
    render(<App />);
    expect(within(screen.getByRole('navigation', { name: 'Use cases' })).getByRole('button', { name: /FIMI/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('region', { name: 'Checks' })).toHaveTextContent(/links found/);
  });

  it('switching tab updates the link', async () => {
    window.history.replaceState(null, '', '/');
    render(<App />);
    await userEvent.click(screen.getByRole('tab', { name: 'Use cases' }));
    expect(window.location.search).toBe('?view=usecases');
  });
});

describe('App renderers', () => {
  it('draws the canvas graph by default and lets the list select a type', async () => {
    window.history.replaceState(null, '', '/');
    render(<App />);
    const main = within(screen.getByRole('main', { name: 'Explorer' }));
    expect(screen.getByTestId('canvas-graph')).toBeInTheDocument();
    expect(main.getByRole('button', { name: 'Malware' })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(main.getByRole('button', { name: 'Tool' }));
    expect(window.location.search).toBe('?type=Tool');
  });
  it('uses reactflow only when asked with renderer=flow', () => {
    window.history.replaceState(null, '', '/?renderer=flow');
    render(<App />);
    expect(screen.queryByTestId('canvas-graph')).toBeNull();
  });
});
