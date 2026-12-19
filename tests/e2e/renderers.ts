import { expect, type Page } from '@playwright/test';

/** Open a page of the app and wait until the canvas shows the fitted view. `query` is a query string such as `?type=Report`. */
export async function open(page: Page, query = '') {
  await page.goto(`./${query}`);
  await expect(page.getByTestId('canvas-graph')).toHaveAttribute('data-ready', 'true');
}

/** Select a type in the graph. The canvas has no elements of its own, so this uses the keyboard path through the hidden list. */
export async function pick(page: Page, name: string) {
  await page.getByRole('main', { name: 'Explorer' }).getByRole('button', { name, exact: true }).focus();
  await page.keyboard.press('Enter');
}
