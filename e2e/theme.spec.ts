import { expect, open, seed, test, toast } from './fixtures';
import { SCREENS } from './screens';

// The dark mode toggle (spec R7a): switches at once, everywhere, and is remembered by the browser.

const DARK_BG = 'rgb(4, 35, 46)';
const toggle = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Dark mode' });
const mode = (page: import('@playwright/test').Page) => page.locator('html').getAttribute('data-theme');
const background = (page: import('@playwright/test').Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => getComputedStyle(el).backgroundColor);

test('light by default', async ({ page }) => {
  await open(page, '/');
  expect(await mode(page)).toBe('light');
  expect(await background(page, 'body')).toBe('rgb(240, 244, 245)');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
});

test('the toggle switches at once, without a reload', async ({ page }) => {
  await open(page, '/');
  await page.evaluate(() => ((window as unknown as { stayed: boolean }).stayed = true));
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await mode(page)).toBe('dark');
  expect(await background(page, 'body')).toBe(DARK_BG);
  expect(await background(page, '.panel')).toBe('rgb(0, 0, 0)');
  expect(await page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed)).toBe(true);
});

test('the choice is remembered after a reload', async ({ page }) => {
  await open(page, '/');
  await toggle(page).click();
  await page.reload();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await mode(page)).toBe('dark');
  expect(await background(page, 'body')).toBe(DARK_BG);

  await toggle(page).click();
  await page.reload();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await mode(page)).toBe('light');
});

test('the toggle is on every page, and dark carries across sections', async ({ page }) => {
  for (const screen of SCREENS) {
    await open(page, screen.path);
    await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Dark mode' })).toBeVisible();
  }
  await open(page, '/');
  await toggle(page).click();
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Pipeline' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeVisible();
  expect(await mode(page)).toBe('dark');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
});

test.describe('saved dark', () => {
  test.use({ theme: 'dark' });

  test('no flash of light mode: dark before the app runs', async ({ page }) => {
    // The app's code is replaced with nothing, so only the inline script in index.html can set the mode.
    // In development the stylesheets come through that code, so the test adds them itself, as the build does.
    await page.route(/\/src\/main\.tsx/, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
    expect(await mode(page)).toBe('dark');
    for (const sheet of ['tokens', 'base']) await page.addStyleTag({ url: `/src/styles/${sheet}.css` });
    expect(await background(page, 'body')).toBe(DARK_BG);
  });

  test('charts, dialogs and messages follow', async ({ page }) => {
    await open(page, '/');
    const grid = page.getByRole('img', { name: /^Revenue won per month/ }).locator('.recharts-cartesian-grid line').first();
    expect(await grid.evaluate((el) => getComputedStyle(el).stroke)).toBe('rgb(28, 60, 72)');

    await open(page, '/deals');
    await page.getByRole('button', { name: /^Edit / }).first().hover();
    const tip = page.locator('.tooltip');
    await expect(tip).toBeVisible();
    expect(await tip.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(10, 38, 49)');
    expect(await tip.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(205, 216, 219)');

    await page.getByRole('button', { name: 'Add deal' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add deal' });
    expect(await dialog.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(10, 38, 49)');
    await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Dark rollout');
    await dialog.getByLabel('Organization').selectOption({ label: 'Kestrel Software' });
    await dialog.getByLabel(/Value in dollars/).fill('1000');
    await dialog.getByLabel('Close date').fill('2027-01-15');
    await dialog.getByRole('button', { name: 'Add deal' }).click();
    await toast(page, 'Deal added');
    const message = page.locator('.toast').filter({ hasText: 'Deal added' }).first();
    expect(await message.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(10, 38, 49)');
    expect(await message.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(205, 216, 219)');
  });
});

test('a stored value that is not a mode opens light', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('accountable-theme', 'blue'));
  await open(page, '/');
  expect(await mode(page)).toBe('light');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
});

test('the toggle works from the keyboard, with Enter and Space', async ({ page }) => {
  await open(page, '/');
  let reached = false;
  for (let i = 0; i < 15 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await toggle(page).evaluate((el) => el === document.activeElement);
  }
  expect(reached, 'Tab reaches the toggle').toBe(true);
  await page.keyboard.press('Enter');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
});

test('seeding the data leaves the mode alone', async ({ page }) => {
  await open(page, '/');
  await toggle(page).click();
  seed();
  await page.reload();
  expect(await mode(page)).toBe('dark');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
});
