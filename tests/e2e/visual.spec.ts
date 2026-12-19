import { expect, test, type Page } from '@playwright/test';
import { open } from './renderers';

// Visual baselines of the views, to catch any unwanted change of look (issue #33).
// Baselines are made and compared on the CI image only (fonts differ between machines), so these
// tests run in CI, or locally with VISUAL=1 when you want to look at a diff.
test.skip(!process.env.CI && !process.env.VISUAL, 'visual tests run in CI (set VISUAL=1 to run locally)');

/** Wait until the graph has stopped moving (fit-to-view animation finished). */
async function settled(page: Page) {
  const read = () => page.evaluate(() => document.querySelector('.react-flow__viewport')?.getAttribute('style') ?? '');
  let last = await read(), same = 0;
  for (let i = 0; i < 60 && same < 4; i++) {
    await page.waitForTimeout(100);
    const now = await read();
    same = now === last && now !== '' ? same + 1 : 0;
    last = now;
  }
  expect(same, 'graph never settled').toBeGreaterThanOrEqual(4);
}

const types: [string, string][] = [
  ['malware', 'Malware'],
  ['domain-name', 'Domain-Name'],
  ['report', 'Report'],
  ['narrative', 'Narrative'],
  ['cryptocurrency-wallet', 'Cryptocurrency-Wallet'],
  ['infrastructure-largest-star', 'Infrastructure'],
];

for (const [name, type] of types) {
  test(`explore: ${type}`, async ({ page }) => {
    await page.goto(`./?type=${type}&renderer=flow`);
    await page.getByRole('main', { name: 'Explorer' }).waitFor();
    await settled(page);
    await expect(page).toHaveScreenshot(`explore-${name}.png`, { maxDiffPixelRatio: 0.002 });
  });
}

test('use case: FIMI', async ({ page }) => {
  await page.goto('./?view=usecases&renderer=flow');
  await page.getByRole('region', { name: 'Checks' }).waitFor();
  await settled(page);
  await expect(page).toHaveScreenshot('usecase-fimi.png', { maxDiffPixelRatio: 0.002 });
});

// The canvas renderer under construction (issue #26): same types, own baselines.
for (const [name, type] of [['malware', 'Malware'], ['report', 'Report'], ['infrastructure-largest-star', 'Infrastructure']]) {
  test(`explore on canvas: ${type}`, async ({ page }) => {
    await open(page, 'canvas', `?type=${type}`);
    await page.waitForTimeout(300); // one more frame after the fitted view is drawn
    await expect(page).toHaveScreenshot(`canvas-${name}.png`, { maxDiffPixelRatio: 0.002 });
  });
}

test('use case on canvas: FIMI', async ({ page }) => {
  await open(page, 'canvas', '?view=usecases');
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot('canvas-usecase-fimi.png', { maxDiffPixelRatio: 0.002 });
});

test('focus mode on canvas: Malware, Tool focused', async ({ page }) => {
  await open(page, 'canvas', '?type=Malware');
  await page.getByRole('list', { name: 'Graph types' }).getByRole('button', { name: 'Tool', exact: true }).focus();
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('canvas-focus-malware-tool.png', { maxDiffPixelRatio: 0.002 });
});
