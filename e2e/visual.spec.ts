import fs from 'node:fs';
import type { Page } from '@playwright/test';
import { centre, expect, test } from './fixtures';
import { DIALOGS, SCREENS, show } from './screens';

// Compares every screen with its approved baseline. Baselines are made with `npm run test:update-screenshots`
// once a person has approved the screens, and are kept per operating system, because fonts render differently.
// A system with no baselines yet skips these tests and says so.

// CI runners render fonts a little differently from the machine the baselines were approved on, so CI skips
// the comparison unless ACCOUNTABLE_VISUAL=1; everything else still runs there.
test.skip(Boolean(process.env.CI) && process.env.ACCOUNTABLE_VISUAL !== '1', 'Screenshots are compared on the machine where the baselines were approved.');

async function matches(page: Page, name: string, options: { fullPage?: boolean } = {}) {
  const file = test.info().snapshotPath(`${name}.png`);
  // Only `npm run test:update-screenshots` (--update-snapshots, which means "changed") may make a baseline; a plain
  // run would otherwise write an unapproved one for a missing name.
  const updating = ['all', 'changed'].includes(test.info().config.updateSnapshots);
  test.skip(!updating && !fs.existsSync(file), `No approved baseline for ${name} on ${process.platform}. Run npm run test:update-screenshots after approving the screens.`);
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: options.fullPage ?? true, mask: [page.getByLabel('When')] });
}

// Every comparison runs in light mode, then again in dark mode with the -dark baselines.
for (const mode of ['light', 'dark'] as const) {
  const suffix = mode === 'dark' ? '-dark' : '';
  test.describe(mode, () => {
    test.use({ theme: mode });

    for (const screen of SCREENS) {
      test(`looks as approved: ${screen.name}`, async ({ page }) => {
        await show(page, screen.path);
        await matches(page, `${screen.name}${suffix}`);
      });
    }

    for (const dialog of DIALOGS) {
      test(`looks as approved: ${dialog.name} dialog`, async ({ page }) => {
        await show(page, dialog.path);
        await dialog.open(page);
        await page.getByRole('dialog').waitFor();
        await page.waitForTimeout(250);
        await matches(page, `dialog-${dialog.name}${suffix}`, { fullPage: false });
      });
    }

    test.describe('empty', () => {
      test.use({ sampleData: false });
      test('looks as approved: empty dashboard', async ({ page }) => {
        await show(page, '/');
        await matches(page, `empty-dashboard${suffix}`);
      });
    });

    test('looks as approved: pipeline mid-drag', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 1200 });
      await show(page, '/pipeline');
      const from = centre(await page.locator('[data-deal-id]').filter({ hasText: 'Claims workflow' }).boundingBox());
      const to = centre(await page.locator('[data-deal-id]').filter({ hasText: 'LMS migration' }).boundingBox());
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 10, from.y + 10, { steps: 5 });
      await page.mouse.move(to.x, to.y, { steps: 15 });
      await page.waitForTimeout(300);
      await matches(page, `pipeline-dragging${suffix}`, { fullPage: false });
      await page.keyboard.press('Escape');
      await page.mouse.up();
    });
  });
}
