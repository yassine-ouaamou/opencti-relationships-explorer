import { expect, test } from '@playwright/test';

test.describe('Explore', () => {
  test('opens on Malware with its neighbors around it', async ({ page }) => {
    await page.goto('./');
    const graph = page.getByRole('main', { name: 'Explorer' });
    await expect(graph.getByRole('button', { name: 'Nope', exact: true })).toBeVisible({ timeout: 2000 });
    await expect(graph.getByRole('button', { name: 'Intrusion Set', exact: true })).toHaveCount(1);
    await expect(graph.getByRole('button', { name: 'Threat Actor Group', exact: true })).toHaveCount(1);
    await expect(graph.getByRole('button', { name: 'Threat Actor Individual', exact: true })).toHaveCount(1);
  });

  test('keeps the selected type in the URL and opens it from a link', async ({ page }) => {
    await page.goto('./?type=Narrative');
    await expect(page.getByRole('complementary', { name: 'Types' }).getByRole('button', { name: 'Narrative', exact: true })).toHaveAttribute('aria-current', 'true');
    await page.getByRole('complementary', { name: 'Types' }).getByRole('button', { name: 'Tool', exact: true }).click();
    await expect(page).toHaveURL(/type=Tool/);
  });

  test('clicking a neighbor in the graph selects it', async ({ page }) => {
    await page.goto('./?type=Domain-Name');
    await page.getByRole('main', { name: 'Explorer' }).getByRole('button', { name: 'IPv4 Addr', exact: true }).click();
    await expect(page).toHaveURL(/type=IPv4-Addr/);
  });

  test('has no related-to switch, and an old generic link still opens', async ({ page }) => {
    await page.goto('./?type=Language&generic=1');
    await expect(page.getByRole('switch')).toHaveCount(0);
    const graph = page.getByRole('main', { name: 'Explorer' });
    await expect(graph.getByRole('button', { name: 'Channel', exact: true })).toBeVisible();
    await expect(graph.getByRole('button', { name: 'Malware', exact: true })).toHaveCount(0);
  });

  test('a container shows what it contains, never an empty graph', async ({ page }) => {
    await page.goto('./?type=Report');
    await expect(page.getByRole('main', { name: 'Explorer' }).getByRole('button', { name: 'Any type', exact: true })).toBeVisible();
  });

  test('observables are in the list and have links', async ({ page }) => {
    await page.goto('./?type=Domain-Name');
    const graph = page.getByRole('main', { name: 'Explorer' });
    await expect(graph.getByRole('button', { name: 'IPv4 Addr', exact: true })).toBeVisible();
  });
});

test.describe('Details panel', () => {
  test('explains a link and updates the URL', async ({ page }) => {
    await page.goto('./');
    const panel = page.getByRole('complementary', { name: 'Details' });
    await panel.getByRole('region', { name: 'Outgoing' }).getByRole('button', { name: 'controls', exact: true }).click();
    await expect(page).toHaveURL(/link=controls/);
    await expect(panel.getByRole('region', { name: 'Link explained' })).toContainText('The source has control over the target.');
  });

  test('lists who touches the type and opens one', async ({ page }) => {
    await page.goto('./?type=Domain-Name');
    const who = page.getByRole('region', { name: 'Who touches this type' });
    await who.getByRole('button', { name: /IPv4 Addr/ }).click();
    await expect(page).toHaveURL(/type=IPv4-Addr/);
  });
});

test.describe('Use cases', () => {
  test('FIMI view shows separate sub-types in group boxes and all links found', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('tab', { name: 'Use cases' }).click();
    await expect(page).toHaveURL(/view=usecases/);
    const main = page.getByRole('main', { name: 'Explorer' });
    for (const n of ['Threat Actor Group', 'Threat Actor Individual', 'Channel', 'Narrative', 'Country', 'City']) {
      await expect(main.getByRole('button', { name: n, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('region', { name: 'Checks' })).toContainText('links found');
  });
});
