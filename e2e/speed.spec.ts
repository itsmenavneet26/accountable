import { centre, expect, test } from './fixtures';

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

test('each page shows its content within 1 second', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const pages = [['Organizations', 'table'], ['Contacts', 'table'], ['Deals', 'table'], ['Pipeline', '.board .card'], ['Dashboard', '.recharts-area-curve']];
  for (const [link, content] of pages) {
    const times: number[] = [];
    for (let i = 0; i < 3; i++) {
      await page.getByRole('navigation').getByRole('link', { name: 'Accountable' }).click();
      await page.waitForLoadState('networkidle');
      const start = Date.now();
      await page.getByRole('navigation').getByRole('link', { name: link, exact: true }).click();
      await page.locator(content).first().waitFor();
      times.push(Date.now() - start);
    }
    expect(median(times), `${link} opens in under a second`).toBeLessThan(1000);
  }
});

test('a dropped card updates the totals within 100 ms, before the server replies', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto('/pipeline');
  await page.locator('.card').first().waitFor();
  // Hold the server's reply back, to prove the totals don't wait for it.
  await page.route('**/api/deals/*/move', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.evaluate(() => {
    const total = document.querySelector('[data-testid=board-expected]')!;
    const w = window as any;
    new MutationObserver(() => { w.changedAt ??= performance.now(); }).observe(total, { childList: true, subtree: true, characterData: true });
    window.addEventListener('pointerup', () => { w.droppedAt = performance.now(); }, { capture: true });
  });
  const from = centre(await page.locator('[data-deal-id]').filter({ hasText: 'Fleet analytics pilot' }).boundingBox());
  const to = centre(await page.locator('[data-deal-id]').filter({ hasText: 'Data platform retainer' }).boundingBox());
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 20 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => (window as any).changedAt)).toBeTruthy();
  const elapsed = await page.evaluate(() => (window as any).changedAt - (window as any).droppedAt);
  expect(elapsed).toBeLessThan(100);
  await page.waitForResponse('**/api/deals/*/move');
});

test('searching the deals filters within 100 ms of typing', async ({ page }) => {
  await page.goto('/deals');
  await page.locator('tbody tr').first().waitFor();
  const times: number[] = [];
  for (const text of ['claims', 'portal', 'retainer']) {
    await page.getByRole('searchbox').fill('');
    await page.locator('tbody tr').nth(20).waitFor();
    const elapsed = await page.evaluate(async (query) => {
      const input = document.querySelector('input[type=search]') as HTMLInputElement;
      const body = document.querySelector('tbody')!;
      const before = body.children.length;
      return new Promise<number>((resolve) => {
        const start = performance.now();
        new MutationObserver((_, observer) => {
          if (body.children.length !== before) { observer.disconnect(); resolve(performance.now() - start); }
        }).observe(body, { childList: true });
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(input, query);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }, text);
    times.push(elapsed);
  }
  expect(median(times)).toBeLessThan(100);
});
