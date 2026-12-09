import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { DIALOGS, SCREENS, show } from './screens';

const axe = (page: import('@playwright/test').Page) => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);

// axe, including color contrast, on every screen and dialog in both modes.
for (const mode of ['light', 'dark'] as const) {
  test.describe(mode, () => {
    test.use({ theme: mode });

    for (const screen of SCREENS) {
      test(`no accessibility problems: ${screen.name}`, async ({ page }) => {
        await show(page, screen.path);
        const { violations } = await axe(page).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });
    }

    for (const dialog of DIALOGS) {
      test(`no accessibility problems: ${dialog.name} dialog`, async ({ page }) => {
        await show(page, dialog.path);
        await dialog.open(page);
        await page.getByRole('dialog').waitFor();
        await page.waitForTimeout(250);
        const { violations } = await axe(page).include('[role=dialog]').analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });
    }
  });
}

test('Tab reaches every action with a visible focus ring', async ({ page }) => {
  await show(page, '/deals');
  const seen = new Set<string>();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const s = getComputedStyle(el);
      return { name: el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || el.tagName, ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 };
    });
    expect(focused.ring, `${focused.name} shows a focus ring`).toBe(true);
    seen.add(focused.name);
  }
  for (const name of ['Dashboard', 'Pipeline', 'Add deal', 'Search deals']) expect(seen).toContain(name);
});

test('Escape closes a dialog and / focuses the search box', async ({ page }) => {
  await show(page, '/contacts');
  await page.getByRole('button', { name: 'Add contact' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox', { name: 'Search contacts' })).toBeFocused();
});
