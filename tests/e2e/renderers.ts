import { expect, type Page } from '@playwright/test';

// The Explore graph has two renderers while the canvas one is being built (issue #26): the same flows must pass on both.
export const RENDERERS = ['flow', 'canvas'] as const;
export type Renderer = (typeof RENDERERS)[number];

/** Open a page of the app with the chosen renderer. `path` is a query string such as `?type=Report`. */
export async function open(page: Page, renderer: Renderer, query = '') {
  const params = new URLSearchParams(query.replace(/^\?/, ''));
  if (renderer === 'canvas') params.set('renderer', 'canvas');
  const s = params.toString();
  await page.goto(`./${s ? `?${s}` : ''}`);
  if (renderer === 'canvas') await expect(page.getByTestId('canvas-graph')).toHaveAttribute('data-ready', 'true');
}

/** Select a type in the graph. Reactflow: click its button. Canvas: the keyboard path through the hidden list. */
export async function pick(page: Page, renderer: Renderer, name: string) {
  const button = page.getByRole('main', { name: 'Explorer' }).getByRole('button', { name, exact: true });
  if (renderer === 'flow') return button.click();
  await button.focus();
  await page.keyboard.press('Enter');
}
