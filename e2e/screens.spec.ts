import path from 'node:path';
import { test } from './fixtures';
import { DIALOGS, SCREENS, show } from './screens';
import { ROOT } from './settings';

// Saves a screenshot of every screen to e2e/screens/, to compare with mockup B by eye.
for (const screen of SCREENS) {
  test(`screenshot: ${screen.name}`, async ({ page }) => {
    await show(page, screen.path);
    await page.screenshot({ path: path.join(ROOT, 'e2e', 'screens', `${screen.name}.png`), fullPage: true });
  });
}

for (const dialog of DIALOGS) {
  test(`screenshot: ${dialog.name} dialog`, async ({ page }) => {
    await show(page, dialog.path);
    await dialog.open(page);
    await page.getByRole('dialog').waitFor();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(ROOT, 'e2e', 'screens', `dialog-${dialog.name}.png`) });
  });
}
