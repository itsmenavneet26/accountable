import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { API_PORT, DB, ROOT, TODAY } from './settings';

const env = { ...process.env, ACCOUNTABLE_DB: DB, ACCOUNTABLE_TODAY: TODAY, PYTHONPATH: path.join(ROOT, 'backend') };

/** Reset the test database to the sample data, or empty it. Your own data is never touched. */
export function seed(empty = false) {
  execFileSync('uv', ['run', 'python', '-m', 'accountable.seed', '--yes', ...(empty ? ['--empty'] : [])], {
    cwd: ROOT, env, stdio: 'pipe', shell: process.platform === 'win32',
  });
}

export const API = `http://127.0.0.1:${API_PORT}/api`;

export async function getJson<T = any>(request: APIRequestContext, path: string): Promise<T> {
  const response = await request.get(`${API}${path}`);
  expect(response.ok()).toBeTruthy();
  return response.json();
}

interface Fixtures {
  consoleErrors: string[];
  /** Set to false for a test that starts from an empty database */
  sampleData: boolean;
  /** The mode the browser has saved before the page loads. Tests start in light mode with empty local storage. */
  theme: 'light' | 'dark';
  savedTheme: void;
}

/** Every test starts on fresh sample data and fails on any browser console error. */
export const test = base.extend<Fixtures>({
  sampleData: [true, { option: true }],
  theme: ['light', { option: true }],
  savedTheme: [
    async ({ page, theme }, use) => {
      // Saved before the first load only, so a test can still toggle and reload.
      if (theme === 'dark') {
        await page.addInitScript(() => {
          if (sessionStorage.getItem('theme-saved')) return;
          sessionStorage.setItem('theme-saved', '1');
          localStorage.setItem('accountable-theme', 'dark');
        });
      }
      await use();
    },
    { auto: true },
  ],
  consoleErrors: [
    async ({ page, sampleData }, use) => {
      seed(!sampleData);
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await use(errors);
      expect(errors, 'The browser console had errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Dialogs and pages finish loading before the next step. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Loading' })).toHaveCount(0);
}

export function row(page: Page, text: string | RegExp) {
  return page.getByRole('row').filter({ hasText: text });
}

export async function toast(page: Page, text: string) {
  await expect(page.locator('.toast').filter({ hasText: text }).first()).toBeVisible();
}

/** Drag with small steps, so dnd-kit's pointer sensor picks it up. */
export async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  // After a drop, the lifted card animates onto its place; grabbing it during that would miss the card.
  await expect(page.locator('.card.lifted')).toHaveCount(0);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 20 });
  await page.waitForTimeout(150);
  await page.mouse.move(to.x, to.y + 1, { steps: 2 });
  await page.mouse.up();
}

export function centre(box: { x: number; y: number; width: number; height: number } | null) {
  if (!box) throw new Error('Element is not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
