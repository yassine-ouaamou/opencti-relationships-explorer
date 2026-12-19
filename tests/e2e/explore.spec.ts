import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open, pick } from './renderers';

test.describe('Explore', () => {
  {
    test('opens on Malware with its neighbors around it', async ({ page }) => {
      await open(page);
      const graph = page.getByRole('main', { name: 'Explorer' });
      await expect(graph.getByRole('button', { name: 'Malware', exact: true })).toBeVisible();
      await expect(graph.getByRole('button', { name: 'Intrusion Set', exact: true })).toHaveCount(1);
      await expect(graph.getByRole('button', { name: 'Threat Actor Group', exact: true })).toHaveCount(1);
      await expect(graph.getByRole('button', { name: 'Threat Actor Individual', exact: true })).toHaveCount(1);
    });

    test('keeps the selected type in the URL and opens it from a link', async ({ page }) => {
      await open(page, '?type=Narrative');
      await expect(page.getByRole('complementary', { name: 'Types' }).getByRole('button', { name: 'Narrative', exact: true })).toHaveAttribute('aria-current', 'true');
      await page.getByRole('complementary', { name: 'Types' }).getByRole('button', { name: 'Tool', exact: true }).click();
      await expect(page).toHaveURL(/type=Tool/);
    });

    test('selecting a neighbor in the graph opens it', async ({ page }) => {
      await open(page, '?type=Domain-Name');
      await pick(page, 'IPv4 Addr');
      await expect(page).toHaveURL(/type=IPv4-Addr/);
    });

    test('has no related-to switch, and an old generic link still opens', async ({ page }) => {
      await open(page, '?type=Language&generic=1');
      await expect(page.getByRole('switch')).toHaveCount(0);
      const graph = page.getByRole('main', { name: 'Explorer' });
      await expect(graph.getByRole('button', { name: 'Channel', exact: true })).toBeVisible();
      await expect(graph.getByRole('button', { name: 'Malware', exact: true })).toHaveCount(0);
    });

    test('a container shows what it contains, never an empty graph', async ({ page }) => {
      await open(page, '?type=Report');
      await expect(page.getByRole('main', { name: 'Explorer' }).getByRole('button', { name: 'Any type', exact: true })).toBeVisible();
    });

    test('observables are in the list and have links', async ({ page }) => {
      await open(page, '?type=Domain-Name');
      const graph = page.getByRole('main', { name: 'Explorer' });
      await expect(graph.getByRole('button', { name: 'IPv4 Addr', exact: true })).toBeVisible();
    });
  }
});

test.describe('Explore canvas', () => {
  test('clicking a node on the canvas selects it, clicking the background does nothing', async ({ page }) => {
    await open(page, '?type=Malware');
    const box = (await page.getByTestId('canvas-graph').boundingBox())!;
    const positions = JSON.parse((await page.getByTestId('canvas-graph').getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    await page.mouse.click(box.x + 8, box.y + box.height - 8);
    await expect(page).toHaveURL(/type=Malware/);
    const p = positions['Intrusion-Set']!;
    await page.mouse.click(box.x + p.x, box.y + p.y);
    await expect(page).toHaveURL(/type=Intrusion-Set/);
  });

  test('the centre node is marked current and Center keeps working', async ({ page }) => {
    await open(page, '?type=Tool');
    await expect(page.getByRole('main', { name: 'Explorer' }).getByRole('button', { name: 'Tool', exact: true })).toHaveAttribute('aria-current', 'true');
    await page.getByRole('button', { name: 'Center on Tool' }).click();
    await expect(page.getByTestId('canvas-graph')).toHaveAttribute('data-ready', 'true');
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
    await open(page, '?view=usecases');
    const main = page.getByRole('main', { name: 'Explorer' });
    for (const n of ['Threat Actor Group', 'Threat Actor Individual', 'Channel', 'Narrative', 'Country', 'City']) {
      await expect(main.getByRole('button', { name: n, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('region', { name: 'Checks' })).toContainText('links found');
  });
});

test.describe('Focus mode (canvas)', () => {
  test('keyboard focus on a type focuses it, and every type stays reachable', async ({ page }) => {
    await open(page, '?type=Malware');
    const graph = page.getByTestId('canvas-graph');
    const list = page.getByRole('list', { name: 'Graph types' });
    await list.getByRole('button', { name: 'Tool', exact: true }).focus();
    await expect(graph).toHaveAttribute('data-focus', 'Tool');
    await page.keyboard.press('Tab');
    await expect(graph).not.toHaveAttribute('data-focus', 'Tool');
    await expect(list.getByRole('button')).not.toHaveCount(0);
  });

  test('hovering a node focuses it and leaving clears it', async ({ page }) => {
    await open(page, '?type=Malware');
    const graph = page.getByTestId('canvas-graph');
    const pos = JSON.parse((await graph.getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    const box = (await graph.boundingBox())!;
    await page.mouse.move(box.x + pos.Tool!.x, box.y + pos.Tool!.y);
    await expect(graph).toHaveAttribute('data-focus', 'Tool');
    await page.mouse.move(box.x + 5, box.y + box.height - 5);
    await expect(graph).toHaveAttribute('data-focus', '');
  });

  test('a click pins focus in a use case and Escape clears it', async ({ page }) => {
    await open(page, '?view=usecases');
    const graph = page.getByTestId('canvas-graph');
    const pos = JSON.parse((await graph.getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    const box = (await graph.boundingBox())!;
    await page.mouse.move(box.x + pos.Channel!.x, box.y + pos.Channel!.y); // the canvas picks what is under the pointer on move
    await expect(graph).toHaveAttribute('data-focus', 'Channel'); // hover is picked up
    await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(250);
    await expect(page.getByRole('dialog', { name: 'Channel', exact: true })).toBeVisible(); // the click also opens the type popin
    await page.keyboard.press('Escape'); // closes the popin, the focus stays pinned
    await expect(page.getByRole('dialog', { name: 'Channel', exact: true })).toHaveCount(0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); // the popin hands the keyboard focus back to the list
    await page.mouse.move(box.x + 5, box.y + box.height - 5);
    await expect(graph).toHaveAttribute('data-focus', 'Channel');
    await page.keyboard.press('Escape');
    await expect(graph).toHaveAttribute('data-focus', '');
  });
});

test.describe('Dragging (canvas)', () => {
  test('dragging an outermost type moves that type only, never the view', async ({ page }) => {
    await open(page, '?type=Malware');
    const graph = page.getByTestId('canvas-graph');
    const read = async () => JSON.parse((await graph.getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    const box = (await graph.boundingBox())!;
    const before = await read();
    let first = true;
    // The outermost types: right-most, left-most and bottom-most of the star (the last is in the Containers strip).
    const ids = Object.keys(before).filter((i) => i !== '__containers__');
    const by = (f: (p: { x: number; y: number }) => number) => ids.reduce((a, b) => (f(before[b]!) > f(before[a]!) ? b : a));
    for (const [id, dx, dy] of [[by((p) => p.x), -40, 30], [by((p) => -p.x), 40, 0], [by((p) => p.y), 40, 30]] as [string, number, number][]) {
      if (!first) await open(page, '?type=Malware'); // a fresh graph for each drag
      first = false;
      const s = (await read())[id]!;
      await page.mouse.move(box.x + s.x, box.y + s.y);
      await expect(graph).toHaveAttribute('data-focus', id);
      await page.mouse.down(); await page.mouse.move(box.x + s.x + dx, box.y + s.y + dy, { steps: 6 }); await page.mouse.up();
      await page.waitForTimeout(450); // the engine stops after a drag; it used to refit the view then
      const after = await read();
      expect(Math.abs(after[id]!.x - s.x - dx) + Math.abs(after[id]!.y - s.y - dy), id).toBeLessThan(4);
      expect(after['Malware']!.x, id).toBe(before['Malware']!.x);
      expect(after['Malware']!.y, id).toBe(before['Malware']!.y);
    }
  });


  test('a link follows a node that is dragged', async ({ page }) => {
    await open(page, '?type=Malware');
    const graph = page.getByTestId('canvas-graph');
    const pos = JSON.parse((await graph.getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    const box = (await graph.boundingBox())!;
    const a = pos.Malware!, t = pos.Tool!;
    const mid = { x: (a.x + t.x) / 2, y: (a.y + t.y) / 2 };
    // Is something other than the background drawn at the middle of the Malware to Tool line?
    const painted = (p: { x: number; y: number }) => page.evaluate(({ x, y }) => {
      const c = document.querySelector('[data-testid="canvas-graph"] canvas') as HTMLCanvasElement;
      const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
      const ctx = o.getContext('2d')!; ctx.drawImage(c, 0, 0);
      const k = c.width / c.clientWidth;
      const d = ctx.getImageData(Math.round(x * k) - 1, Math.round(y * k) - 1, 3, 3).data;
      for (let i = 0; i < d.length; i += 4) if (d[i]! > 60 || d[i + 1]! > 60 || d[i + 2]! > 80) return true;
      return false;
    }, p);
    expect(await painted(mid)).toBe(true);
    await page.mouse.move(box.x + t.x, box.y + t.y);
    await expect(graph).toHaveAttribute('data-focus', 'Tool');
    await page.mouse.down();
    await page.mouse.move(box.x + t.x + 120, box.y + t.y + 160, { steps: 8 });
    await page.mouse.up();
    await page.mouse.move(box.x + 5, box.y + box.height - 5);
    await page.waitForTimeout(300);
    expect(await painted(mid)).toBe(false);
  });
});

test.describe('Dragging does not select (canvas)', () => {
  test('releasing a dragged type does not open its graph', async ({ page }) => {
    await open(page, '?type=Malware');
    const graph = page.getByTestId('canvas-graph');
    const pos = JSON.parse((await graph.getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    const box = (await graph.boundingBox())!;
    const t = pos.Tool!;
    for (const [dx, dy] of [[120, 160], [6, 4], [-40, 10]] as const) {
      await page.mouse.move(box.x + t.x, box.y + t.y);
      await expect(graph).toHaveAttribute('data-focus', 'Tool');
      await page.mouse.down();
      await page.mouse.move(box.x + t.x + dx, box.y + t.y + dy, { steps: 5 });
      await page.mouse.up();
      await page.waitForTimeout(300);
      await expect(page).toHaveURL(/type=Malware/);
      await page.mouse.move(box.x + t.x, box.y + t.y); // back to the start spot for the next round
      await page.mouse.move(box.x + 5, box.y + box.height - 5);
      await page.reload();
      await expect(graph).toHaveAttribute('data-ready', 'true');
    }
  });
});

test.describe('Hover card', () => {
  async function hover(page: import('@playwright/test').Page, id: string) {
    const graph = page.getByTestId('canvas-graph');
    const pos = JSON.parse((await graph.getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    const box = (await graph.boundingBox())!;
    await page.mouse.move(box.x + pos[id]!.x, box.y + pos[id]!.y);
  }

  test('hovering a type shows its card, and Open makes it the centre', async ({ page }) => {
    await open(page, '?type=Malware');
    await hover(page, 'Tool');
    const card = page.getByRole('dialog', { name: 'Tool details' });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Entity · Arsenal');
    await expect(card).toContainText('link types');
    await card.getByRole('button', { name: 'Open' }).click();
    await expect(page).toHaveURL(/type=Tool/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('Explain a link opens it in the details panel', async ({ page }) => {
    await open(page, '?type=Malware');
    await hover(page, 'Tool');
    const card = page.getByRole('dialog', { name: 'Tool details' });
    await card.getByRole('button', { name: /^Explain / }).first().click();
    await expect(page).toHaveURL(/type=Tool&link=/);
  });

  test('moving away or Escape closes the card; keyboard focus shows it', async ({ page }) => {
    await open(page, '?type=Malware');
    await hover(page, 'Tool');
    await expect(page.getByRole('dialog', { name: 'Tool details' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const box = (await page.getByTestId('canvas-graph').boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + box.height - 5);
    await page.getByRole('list', { name: 'Graph types' }).getByRole('button', { name: 'Vulnerability', exact: true }).focus();
    await expect(page.getByRole('dialog', { name: 'Vulnerability details' })).toBeVisible();
  });

  test('the card has no serious accessibility problem', async ({ page }) => {
    await open(page, '?type=Malware');
    await hover(page, 'Tool');
    await expect(page.getByRole('dialog', { name: 'Tool details' })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});

test.describe('Legend groups', () => {
  test('a chip hides a group, the URL keeps it across a reload, and it can be shown again', async ({ page }) => {
    await open(page, '?type=Malware');
    const list = page.getByRole('list', { name: 'Graph types' });
    const chips = page.getByRole('list', { name: 'Groups' });
    await expect(list.getByRole('button', { name: 'Intrusion Set', exact: true })).toHaveCount(1);
    await chips.getByRole('button', { name: /^Threats \(\d+\)$/ }).click();
    await expect(list.getByRole('button', { name: 'Intrusion Set', exact: true })).toHaveCount(0);
    await expect(list.getByRole('button', { name: 'Malware', exact: true })).toHaveCount(1); // the centre stays
    await expect(page).toHaveURL(/hide=threats/);
    await page.reload();
    await expect(page.getByTestId('canvas-graph')).toHaveAttribute('data-ready', 'true');
    await expect(list.getByRole('button', { name: 'Intrusion Set', exact: true })).toHaveCount(0);
    await expect(chips.getByRole('button', { name: /^Threats/ })).toHaveAttribute('aria-pressed', 'false');
    await chips.getByRole('button', { name: /^Threats/ }).click();
    await expect(list.getByRole('button', { name: 'Intrusion Set', exact: true })).toHaveCount(1);
    await expect(page).not.toHaveURL(/hide=/);
  });

  test('the legend has no serious accessibility problem with a group hidden', async ({ page }) => {
    await open(page, '?type=Malware&hide=arsenal');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});

test.describe('Search in graph', () => {
  test('/ focuses the box, matches stay, Enter frames them, Escape clears', async ({ page }) => {
    await open(page, '?type=Malware');
    const graph = page.getByTestId('canvas-graph');
    await page.keyboard.press('/');
    const box = page.getByRole('textbox', { name: 'Search in graph' });
    await expect(box).toBeFocused();
    await box.fill('threat actor');
    await expect(page.getByRole('status').filter({ hasText: 'found' })).toHaveText('2 found');
    await expect(graph).toHaveAttribute('data-highlight', /Threat-Actor-Group/);
    const before = await graph.getAttribute('data-positions');
    await box.press('Enter');
    await expect.poll(async () => graph.getAttribute('data-positions')).not.toBe(before);
    await box.press('Escape');
    await expect(box).toHaveValue('');
    await expect(graph).toHaveAttribute('data-highlight', '');
  });

  test('dashes and spaces are the same, and no match says so without changing the graph', async ({ page }) => {
    await open(page, '?type=Malware');
    const graph = page.getByTestId('canvas-graph');
    const box = page.getByRole('textbox', { name: 'Search in graph' });
    await box.fill('intrusion-set');
    await expect(graph).toHaveAttribute('data-highlight', 'Intrusion-Set');
    await box.fill('zzzz');
    await expect(page.getByRole('status')).toHaveText('No type matches "zzzz"');
    await expect(graph).toHaveAttribute('data-highlight', '');
    await expect(page.getByRole('list', { name: 'Graph types' }).getByRole('button')).not.toHaveCount(0);
  });

  test('the search box has no serious accessibility problem', async ({ page }) => {
    await open(page, '?type=Malware');
    await page.getByRole('textbox', { name: 'Search in graph' }).fill('tool');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});

test.describe('Graph controls', () => {
  type P = import('@playwright/test').Page;
  const positions = async (page: P) => page.getByTestId('canvas-graph').getAttribute('data-positions');
  /** Wait until an animated zoom has stopped, then return where the nodes are. */
  const settled = async (page: P) => {
    let last = await positions(page);
    for (let i = 0; i < 30; i++) { await page.waitForTimeout(150); const now = await positions(page); if (now === last) return now!; last = now; }
    return last!;
  };
  /** The same picture, give or take a pixel of rounding. */
  const near = (a: string, b: string) => {
    const x = JSON.parse(a) as Record<string, { x: number; y: number }>, y = JSON.parse(b) as Record<string, { x: number; y: number }>;
    return Object.keys(x).every((k) => Math.abs(x[k]!.x - y[k]!.x) <= 2 && Math.abs(x[k]!.y - y[k]!.y) <= 2);
  };

  test('zoom in and out change the view, Fit and the F key bring it back', async ({ page }) => {
    await open(page, '?type=Malware');
    const fitted = await settled(page);
    const controls = page.getByRole('toolbar', { name: 'Graph controls' });
    await controls.getByRole('button', { name: 'Zoom in' }).click();
    expect(near(await settled(page), fitted)).toBe(false);
    await controls.getByRole('button', { name: 'Fit to view' }).click();
    expect(near(await settled(page), fitted)).toBe(true);
    await controls.getByRole('button', { name: 'Zoom out' }).click();
    expect(near(await settled(page), fitted)).toBe(false);
    await page.keyboard.press('f');
    expect(near(await settled(page), fitted)).toBe(true);
  });

  test('Fit to selection frames the search results', async ({ page }) => {
    await open(page, '?type=Malware');
    const fitted = await positions(page);
    await page.getByRole('textbox', { name: 'Search in graph' }).fill('threat actor');
    await page.getByRole('toolbar', { name: 'Graph controls' }).getByRole('button', { name: 'Fit to selection' }).click();
    await expect.poll(() => positions(page)).not.toBe(fitted);
  });

  test('shortcuts are ignored while typing in the search box', async ({ page }) => {
    await open(page, '?type=Malware');
    await page.getByRole('toolbar', { name: 'Graph controls' }).getByRole('button', { name: 'Zoom in' }).click();
    const zoomed = await settled(page);
    const box = page.getByRole('textbox', { name: 'Search in graph' });
    await box.focus();
    await page.keyboard.type('f?');
    await expect(box).toHaveValue('f?');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await settled(page)).toBe(zoomed);
  });

  test('? opens the shortcut list and Escape closes it', async ({ page }) => {
    await open(page, '?type=Malware');
    await page.keyboard.press('?');
    const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(sheet).toBeVisible();
    for (const t of ['Fit the whole graph', 'Search in the graph', 'Show this list', 'Clear focus']) await expect(sheet).toContainText(t);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
  });

  test('full screen enters and Escape leaves', async ({ page }) => {
    await open(page, '?type=Malware');
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
    await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible();
    await page.getByRole('button', { name: 'Exit full screen' }).click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  });

  test('controls work in the use-case view and pass axe', async ({ page }) => {
    await open(page, '?view=usecases');
    await expect(page.getByRole('toolbar', { name: 'Graph controls' }).getByRole('button')).toHaveCount(6);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});

test.describe('Shortest path', () => {
  type P = import('@playwright/test').Page;
  const at = async (page: P, id: string) => {
    const graph = page.getByTestId('canvas-graph');
    const pos = JSON.parse((await graph.getAttribute('data-positions'))!) as Record<string, { x: number; y: number }>;
    const box = (await graph.boundingBox())!;
    return { x: box.x + pos[id]!.x, y: box.y + pos[id]!.y };
  };

  test('a path link opens the path view with the steps explained, and Clear path goes back', async ({ page }) => {
    await open(page, '?path=Domain-Name,Threat-Actor-Group');
    const panel = page.getByRole('complementary', { name: 'Path' });
    await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Domain Name to Threat Actor Group');
    await expect(panel).toContainText('shortest');
    await expect(panel.getByRole('list', { name: 'Paths' }).getByRole('listitem').first()).toContainText('Domain Name →');
    await expect(panel.getByRole('heading', { name: 'Links on the path' })).toBeVisible();
    const list = page.getByRole('list', { name: 'Graph types' });
    await expect(list.getByRole('button', { name: 'Domain Name', exact: true })).toHaveCount(1);
    await expect(list.getByRole('button', { name: 'Threat Actor Group', exact: true })).toHaveCount(1);
    await panel.getByRole('button', { name: 'Clear path' }).click();
    await expect(page).not.toHaveURL(/path=/);
    await expect(page.getByRole('complementary', { name: 'Path' })).toHaveCount(0);
  });

  test('the hover card starts a path from the centre, and Escape leaves it', async ({ page }) => {
    await open(page, '?type=Domain-Name');
    const p = await at(page, 'Malware');
    await page.mouse.move(p.x, p.y);
    await page.getByRole('dialog', { name: 'Malware details' }).getByRole('button', { name: 'Path from Domain Name' }).click();
    await expect(page).toHaveURL(/path=Domain-Name,Malware/);
    await expect(page.getByRole('complementary', { name: 'Path' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).not.toHaveURL(/path=/);
  });

  test('shift+click on a type starts a path from the centre', async ({ page }) => {
    await open(page, '?type=Domain-Name');
    const p = await at(page, 'Malware');
    await page.mouse.move(p.x, p.y);
    await expect(page.getByTestId('canvas-graph')).toHaveAttribute('data-focus', 'Malware');
    await page.keyboard.down('Shift');
    await page.mouse.down(); await page.mouse.up();
    await page.keyboard.up('Shift');
    await expect(page).toHaveURL(/path=Domain-Name,Malware/);
  });

  test('path view has no serious accessibility problem', async ({ page }) => {
    await open(page, '?path=Domain-Name,Threat-Actor-Group');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});

test.describe('Type descriptions', () => {
  const serious = async (page: import('@playwright/test').Page) => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id);
  };

  test('Explore shows the description of the selected type under its name', async ({ page }) => {
    await open(page, '?type=Malware');
    await expect(page.getByRole('complementary', { name: 'Details' }).getByTestId('type-description')).toContainText('Malicious software');
    await pick(page, 'Tool');
    await expect(page.getByRole('complementary', { name: 'Details' }).getByTestId('type-description')).toContainText('Legitimate software');
    expect(await serious(page)).toEqual([]);
  });

  test('Use cases: Enter on a type opens a popin with its description, Escape and the close button close it', async ({ page }) => {
    await open(page, '?view=usecases');
    await pick(page, 'Channel');
    const popin = page.getByRole('dialog', { name: 'Channel', exact: true });
    await expect(popin.getByTestId('type-description')).toContainText('distribute content');
    expect(await serious(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(popin).toHaveCount(0);
    await pick(page, 'Narrative');
    const narrative = page.getByRole('dialog', { name: 'Narrative', exact: true });
    await narrative.getByRole('button', { name: 'Close' }).click();
    await expect(narrative).toHaveCount(0);
  });
});
