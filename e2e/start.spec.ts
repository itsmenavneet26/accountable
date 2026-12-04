import { expect, open, test } from './fixtures';

test('the app opens on the dashboard with sample data on every screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await expect(page.getByTestId('revenue-won')).toHaveText('$708,000');
  const nav = page.getByRole('navigation', { name: 'Sections' });
  for (const name of ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline']) {
    await expect(nav.getByRole('link', { name })).toBeVisible();
  }
  await nav.getByRole('link', { name: 'Organizations' }).click();
  await expect(page.getByRole('table', { name: 'Organizations' }).getByRole('row')).toHaveCount(13);
  await nav.getByRole('link', { name: 'Contacts' }).click();
  await expect(page.getByRole('table', { name: 'Contacts' }).getByRole('row')).toHaveCount(41);
  await nav.getByRole('link', { name: 'Deals' }).click();
  await expect(page.getByRole('table', { name: 'Deals' }).getByRole('row')).toHaveCount(36);
  await nav.getByRole('link', { name: 'Pipeline' }).click();
  await expect(page.locator('[data-deal-id]')).toHaveCount(35);
  await open(page, '/');
});
