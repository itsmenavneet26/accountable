import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures';
import { show } from './screens';

const box = async (l: Locator) => {
  const b = await l.boundingBox();
  if (!b) throw new Error('not visible');
  return b;
};

test('the dashboard follows mockup B', async ({ page }) => {
  await show(page, '/');
  const content = await box(page.locator('.content > .grid-12'));
  const hero = await box(page.getByRole('region', { name: 'Revenue won' }));
  expect(hero.width).toBeCloseTo(content.width, 0);
  const figure = await box(page.getByTestId('revenue-won'));
  const chart = await box(page.getByRole('img', { name: /^Revenue won per month/ }));
  expect(figure.x + figure.width).toBeLessThan(hero.x + hero.width / 3 + 24);
  expect(chart.x).toBeGreaterThan(hero.x + hero.width / 3);
  expect(chart.y).toBeLessThan(figure.y);

  const funnel = await box(page.getByRole('region', { name: 'Sales funnel' }));
  const closed = await box(page.getByRole('region', { name: 'Deals closed' }));
  expect(funnel.y).toBeCloseTo(closed.y, 0);
  expect(funnel.width).toBeGreaterThan(closed.width);
  expect(funnel.y).toBeGreaterThan(hero.y + hero.height);

  const followUps = await box(page.getByRole('region', { name: 'Follow-ups' }));
  const recent = await box(page.getByRole('region', { name: 'Recent activity' }));
  expect(followUps.y).toBeCloseTo(recent.y, 0);
  expect(followUps.width).toBeCloseTo(recent.width, 0);
  expect(followUps.y).toBeGreaterThan(funnel.y + funnel.height);

  // The revenue figure is the largest text on the page.
  const largest = await page.evaluate(() => Math.max(...Array.from(document.querySelectorAll('main *'))
    .filter((e) => e.closest('[data-testid=revenue-won]') === null && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim()))
    .map((e) => parseFloat(getComputedStyle(e).fontSize))));
  const revenueSize = await page.getByTestId('revenue-won').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(revenueSize).toBeGreaterThan(largest);
});

test('the pipeline follows mockup B', async ({ page }) => {
  await show(page, '/pipeline');
  const summary = await box(page.getByRole('region', { name: 'Open pipeline' }));
  const split = await box(page.locator('.split'));
  const columns = page.locator('.board > .column');
  await expect(columns).toHaveCount(6);
  const first = await box(columns.first());
  expect(summary.y + summary.height).toBeLessThan(first.y);
  expect(split.x).toBeGreaterThan(summary.x + 200);
  const widths = await Promise.all([0, 1, 2, 3, 4, 5].map(async (i) => (await box(columns.nth(i))).width));
  const ys = await Promise.all([0, 1, 2, 3, 4, 5].map(async (i) => (await box(columns.nth(i))).y));
  expect(new Set(ys.map(Math.round)).size).toBe(1);
  for (const open of widths.slice(0, 4)) {
    expect(widths[4]).toBeLessThan(open);
    expect(widths[5]).toBeLessThan(open);
  }
  expect(await columns.locator('.column-name').allTextContents()).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']);
});

test('every page has its header with one primary action on the right', async ({ page }) => {
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/organizations/1', '/contacts/5', '/deals/27']) {
    await show(page, path);
    const header = await box(page.locator('.page-header'));
    const action = await box(page.locator('.page-header .btn-primary'));
    expect(action.x + action.width).toBeCloseTo(header.x + header.width, 0);
    const sidebar = await box(page.locator('.sidebar-wrap'));
    expect(sidebar.width).toBe(240);
  }
});
