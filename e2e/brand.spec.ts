import { audit, type Mode } from './brand-checks';
import { expect, test } from './fixtures';
import { DIALOGS, SCREENS, show } from './screens';

// No transitions, so colors are read at rest.
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

// Every screen and dialog in both modes, with colors checked against that mode's tokens.
for (const mode of ['light', 'dark'] as Mode[]) {
  test.describe(mode, () => {
    test.use({ theme: mode });

    for (const screen of SCREENS) {
      test(`follows the brand: ${screen.name}`, async ({ page }) => {
        await show(page, screen.path);
        const r = await audit(page, mode);
        expect.soft(r.fonts, 'only the three brand fonts').toEqual([]);
        expect.soft(r.sizes, 'only sizes from the type scale').toEqual([]);
        expect.soft(r.colors, 'only brand token colors').toEqual([]);
        expect.soft(r.radii, 'radii of 8, 12, 16 or 999px').toEqual([]);
        expect.soft(r.uppercase, 'no all caps').toEqual([]);
        expect.soft(r.gradients, 'no gradients outside the chart fill').toEqual([]);
        expect.soft(r.panelBorders, 'no borders on panels and cards').toEqual([]);
        expect.soft(r.forbiddenText, 'no arrows, middle dots, emoji or dash labels').toEqual([]);
        expect.soft(r.moneyWithoutCurrency, 'money always has its $').toEqual([]);
        expect.soft(r.figuresNotMono, 'figures in JetBrains Mono').toEqual([]);
        expect.soft(r.primaryButtons, 'exactly one primary button, in the page header').toEqual({ count: 1, inHeader: 1 });
        expect.soft(r.panelGaps, '24px between panels').toEqual([]);
        expect.soft(r.pagePadding, '32px page padding').toBe('32px');
      });
    }

    for (const dialog of DIALOGS) {
      test(`follows the brand: ${dialog.name} dialog`, async ({ page }) => {
        await show(page, dialog.path);
        await dialog.open(page);
        const box = await page.getByRole('dialog').boundingBox();
        expect(box?.width).toBe(480);
        const r = await audit(page, mode);
        expect.soft(r.fonts).toEqual([]);
        expect.soft(r.sizes).toEqual([]);
        expect.soft(r.colors).toEqual([]);
        expect.soft(r.radii).toEqual([]);
        const dialogPrimaries = await page.getByRole('dialog').locator('.btn-primary, .btn-destructive').count();
        expect(dialogPrimaries).toBe(1);
      });
    }
  });
}
