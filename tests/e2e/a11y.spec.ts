import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Serious and critical problems fail the test. Minor ones are not blocked yet.
for (const [name, url] of [['explore', './'], ['use cases', './?view=usecases'], ['use cases on canvas', './?view=usecases&renderer=canvas'], ['explore on canvas', './?renderer=canvas'], ['explore on canvas, a container', './?type=Report&renderer=canvas']] as const) {
  test(`${name} has no serious accessibility problem`, async ({ page }) => {
    await page.goto(url);
    await page.getByRole('main', { name: 'Explorer' }).waitFor();
    const { violations } = await new AxeBuilder({ page }).analyze();
    const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
  });
}
