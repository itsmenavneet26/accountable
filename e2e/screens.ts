import type { Page } from '@playwright/test';
import { expect } from './fixtures';

/** Every screen, by name, and how to reach it. Record pages use sample records that never change. */
export const SCREENS: { name: string; path: string; ready?: (page: Page) => Promise<void> }[] = [
  { name: 'dashboard', path: '/' },
  { name: 'pipeline', path: '/pipeline' },
  { name: 'organizations', path: '/organizations' },
  { name: 'contacts', path: '/contacts' },
  { name: 'deals', path: '/deals' },
  { name: 'organization', path: '/organizations/1' },
  { name: 'contact', path: '/contacts/5' },
  { name: 'deal', path: '/deals/27' },
];

export async function show(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Loading' })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
}

/** The dialogs, opened from their screens. */
export const DIALOGS: { name: string; path: string; open: (page: Page) => Promise<void> }[] = [
  { name: 'add-deal', path: '/deals', open: (p) => p.getByRole('button', { name: 'Add deal' }).click() },
  { name: 'edit-contact', path: '/contacts/5', open: (p) => p.getByRole('button', { name: 'Edit contact' }).click() },
  { name: 'delete-organization', path: '/organizations/1', open: async (p) => {
    await p.getByRole('button', { name: 'Delete organization' }).click();
    await expect(p.getByRole('dialog')).toContainText('kept without');
  } },
  { name: 'log-activity', path: '/deals/27', open: (p) => p.getByRole('button', { name: 'Log activity' }).click() },
];
