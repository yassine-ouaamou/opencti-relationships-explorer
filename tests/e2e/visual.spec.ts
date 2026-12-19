import { expect, test } from '@playwright/test';
import { open } from './renderers';

// Visual baselines of the views, to catch any unwanted change of look (issue #33).
// Baselines are made and compared on the CI image only (fonts differ between machines), so these
// tests run in CI, or locally with VISUAL=1 when you want to look at a diff.
test.skip(!process.env.CI && !process.env.VISUAL, 'visual tests run in CI (set VISUAL=1 to run locally)');

const types: [string, string][] = [
  ['malware', 'Malware'],
  ['report', 'Report'],
  ['infrastructure-largest-star', 'Infrastructure'],
];

// One baseline per kind of picture: a star, a container, the largest star.
for (const [name, type] of types) {
  test(`explore: ${type}`, async ({ page }) => {
    await open(page, `?type=${type}`);
    await page.waitForTimeout(300); // one more frame after the fitted view is drawn
    await expect(page).toHaveScreenshot(`canvas-${name}.png`, { maxDiffPixelRatio: 0.002 });
  });
}

test('use case: FIMI', async ({ page }) => {
  await open(page, '?view=usecases');
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot('canvas-usecase-fimi.png', { maxDiffPixelRatio: 0.002 });
});

test('focus mode: Malware, Tool focused', async ({ page }) => {
  await open(page, '?type=Malware');
  await page.getByRole('list', { name: 'Graph types' }).getByRole('button', { name: 'Tool', exact: true }).focus();
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('canvas-focus-malware-tool.png', { maxDiffPixelRatio: 0.002 });
});

test('shortest path: Domain Name to Threat Actor Group', async ({ page }) => {
  await open(page, '?path=Domain-Name,Threat-Actor-Group');
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot('canvas-path-domain-name-threat-actor-group.png', { maxDiffPixelRatio: 0.002 });
});
